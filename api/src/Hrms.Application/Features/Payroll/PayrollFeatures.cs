using Dapper;
using Hrms.Application.Abstractions.CQRS;
using Hrms.Application.Abstractions.Data;
using Hrms.Application.Common;
using Hrms.Application.Features.Workspace;
using Hrms.Domain.Entities;
using Hrms.Domain.Enums;
using Microsoft.EntityFrameworkCore;

namespace Hrms.Application.Features.Payroll;

public sealed record RunMonthlyPayrollCommand(
    int Year,
    int Month,
    bool MarkDisbursed = true) : ICommand<int>;

public sealed class RunMonthlyPayrollCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<RunMonthlyPayrollCommand, int>
{
    public async Task<int> HandleAsync(RunMonthlyPayrollCommand command, CancellationToken cancellationToken = default)
    {
        if (command.Month < 1 || command.Month > 12)
        {
            throw new BusinessRuleException("Month must be between 1 and 12.");
        }

        if (command.Year < 2000 || command.Year > 2100)
        {
            throw new BusinessRuleException("Year must be between 2000 and 2100.");
        }

        var existingEmployeeIds = await db.PayrollRecords
            .Where(p => p.Year == command.Year && p.Month == command.Month)
            .Select(p => p.EmployeeId)
            .ToListAsync(cancellationToken);

        var existingSet = existingEmployeeIds.ToHashSet();

        var activeEmployees = await db.Employees
            .Include(e => e.Department)
            .Where(e => e.IsActive)
            .ToListAsync(cancellationToken);

        var payDate = new DateOnly(command.Year, command.Month, DateTime.DaysInMonth(command.Year, command.Month));
        var policy = await db.OrganizationPolicies.FirstOrDefaultAsync(cancellationToken);
        var createdCount = 0;
        var monthStart = new DateOnly(command.Year, command.Month, 1);
        var monthEnd = new DateOnly(command.Year, command.Month, DateTime.DaysInMonth(command.Year, command.Month));
        var createdRecords = new List<(PayrollRecord Record, List<ExpenseClaim> Claims)>();

        foreach (var emp in activeEmployees)
        {
            if (existingSet.Contains(emp.Id)) continue;

            var baseMonthly = decimal.Round(emp.BaseSalary / 12m, 2);
            var overtimeHours = await db.AttendanceLogs
                .Where(a => a.EmployeeId == emp.Id && a.WorkDate >= monthStart && a.WorkDate <= monthEnd)
                .SumAsync(a => a.OvertimeHours, cancellationToken);
            var hourlyRate = emp.BaseSalary / 2080m;
            var overtimePay = decimal.Round(overtimeHours * hourlyRate * 1.5m, 2);

            var approvedClaims = await db.ExpenseClaims
                .Where(c => c.EmployeeId == emp.Id
                    && c.Status == ExpenseStatus.Approved
                    && c.ReimbursedPayrollRecordId == null)
                .ToListAsync(cancellationToken);
            var reimbursementPay = decimal.Round(approvedClaims.Sum(c => c.Amount), 2);

            var gross = baseMonthly + overtimePay;
            var tenureYears = Math.Max(0, command.Year - emp.HireDate.Year);
            var rates = await HrmsPolicyRulesService.EvaluatePayrollRatesAsync(
                policy?.RulesWorkflowJson,
                new PayrollRuleInput(
                    emp.BaseSalary,
                    gross,
                    emp.Department?.Code ?? "GEN",
                    emp.Location,
                    tenureYears));

            var tax = decimal.Round(gross * (rates.IncomeTaxRatePercent / 100m), 2);
            var verifiedTaxPlan = await db.TaxDeclarations.FirstOrDefaultAsync(
                t => t.EmployeeId == emp.Id && t.FiscalYear == command.Year && t.Status == "Verified",
                cancellationToken);
            if (verifiedTaxPlan is not null && verifiedTaxPlan.TaxRegime.Contains("Old", StringComparison.OrdinalIgnoreCase))
            {
                var monthlyTaxShield = decimal.Round((verifiedTaxPlan.TotalDeclaredExemption / 12m) * (rates.IncomeTaxRatePercent / 100m), 2);
                tax = Math.Max(0m, tax - monthlyTaxShield);
            }

            var activeLoans = await db.SalaryLoans
                .Where(l => l.EmployeeId == emp.Id && l.Status == "Active" && l.RemainingBalance > 0m)
                .ToListAsync(cancellationToken);
            var loanDeduction = 0m;
            foreach (var loan in activeLoans)
            {
                var installment = Math.Min(loan.RemainingBalance, loan.MonthlyEmi);
                loanDeduction += installment;
                loan.RemainingBalance -= installment;
                loan.PaidInstallments += 1;
                if (loan.RemainingBalance <= 0m)
                {
                    loan.RemainingBalance = 0m;
                    loan.Status = "Completed";
                }
                loan.UpdatedAtUtc = DateTime.UtcNow;
            }

            var benefits = decimal.Round(gross * (rates.BenefitRatePercent / 100m), 2);
            var allowanceShifts = await db.WorkShiftAssignments
                .Where(s => s.EmployeeId == emp.Id && s.ShiftDate >= monthStart && s.ShiftDate <= monthEnd)
                .Select(s => s.ShiftType)
                .ToListAsync(cancellationToken);
            var shiftAllowances = allowanceShifts.Sum(st =>
                string.Equals(st, "Night", StringComparison.OrdinalIgnoreCase) ? 45m
                : string.Equals(st, "OnCall", StringComparison.OrdinalIgnoreCase) ? 35m
                : 0m);
            var net = Math.Max(0m, gross + shiftAllowances - tax - benefits - loanDeduction + reimbursementPay);

            var record = new PayrollRecord
            {
                EmployeeId = emp.Id,
                Year = command.Year,
                Month = command.Month,
                GrossPay = gross,
                OvertimePay = overtimePay,
                ReimbursementPay = reimbursementPay,
                AllowancesPay = shiftAllowances,
                TaxDeduction = tax,
                BenefitDeduction = benefits,
                LoanDeduction = loanDeduction,
                NetPay = net,
                IsDisbursed = command.MarkDisbursed,
                PayDate = payDate,
            };
            db.PayrollRecords.Add(record);
            createdRecords.Add((record, approvedClaims));
            createdCount++;
        }

        if (createdCount > 0)
        {
            foreach (var (record, claims) in createdRecords)
            {
                foreach (var claim in claims)
                {
                    claim.Status = ExpenseStatus.Reimbursed;
                    claim.ReimbursedPayrollRecordId = record.Id;
                    claim.UpdatedAtUtc = DateTime.UtcNow;
                }
            }

            await db.SaveChangesAsync(cancellationToken);
        }

        return createdCount;
    }
}

public sealed record DisbursePayrollRecordCommand(Guid PayrollRecordId) : ICommand<bool>;

public sealed class DisbursePayrollRecordCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<DisbursePayrollRecordCommand, bool>
{
    public async Task<bool> HandleAsync(DisbursePayrollRecordCommand command, CancellationToken cancellationToken = default)
    {
        var record = await db.PayrollRecords.FirstOrDefaultAsync(p => p.Id == command.PayrollRecordId, cancellationToken)
            ?? throw new NotFoundException($"Payroll record '{command.PayrollRecordId}' was not found.");

        record.IsDisbursed = true;
        record.UpdatedAtUtc = DateTime.UtcNow;

        await db.SaveChangesAsync(cancellationToken);
        return true;
    }
}

public sealed class PayrollRecordDto
{
    public Guid Id { get; init; }
    public Guid EmployeeId { get; init; }
    public string EmployeeCode { get; init; } = string.Empty;
    public string EmployeeName { get; init; } = string.Empty;
    public string DepartmentName { get; init; } = string.Empty;
    public int Year { get; init; }
    public int Month { get; init; }
    public decimal GrossPay { get; init; }
    public decimal OvertimePay { get; init; }
    public decimal ReimbursementPay { get; init; }
    public decimal AllowancesPay { get; init; }
    public decimal TaxDeduction { get; init; }
    public decimal BenefitDeduction { get; init; }
    public decimal LoanDeduction { get; init; }
    public decimal NetPay { get; init; }
    public bool IsDisbursed { get; init; }
    public DateTime PayDate { get; init; }
}

public sealed record GetPayrollRecordsQuery(
    int? Year = null,
    int? Month = null,
    Guid? EmployeeId = null) : IQuery<IReadOnlyList<PayrollRecordDto>>;

public sealed class GetPayrollRecordsQueryHandler(IDbConnectionFactory connectionFactory)
    : IQueryHandler<GetPayrollRecordsQuery, IReadOnlyList<PayrollRecordDto>>
{
    public async Task<IReadOnlyList<PayrollRecordDto>> HandleAsync(GetPayrollRecordsQuery query, CancellationToken cancellationToken = default)
    {
        const string sql = """
            SELECT
                p.Id,
                p.EmployeeId,
                e.EmployeeCode,
                e.FullName AS EmployeeName,
                d.Name AS DepartmentName,
                p.Year,
                p.Month,
                p.GrossPay,
                p.OvertimePay,
                p.ReimbursementPay,
                p.AllowancesPay,
                p.TaxDeduction,
                p.BenefitDeduction,
                p.LoanDeduction,
                p.NetPay,
                p.IsDisbursed,
                p.PayDate
            FROM PayrollRecords p
            INNER JOIN Employees e ON e.Id = p.EmployeeId
            INNER JOIN Departments d ON d.Id = e.DepartmentId
            WHERE (@Year IS NULL OR p.Year = @Year)
              AND (@Month IS NULL OR p.Month = @Month)
              AND (@EmployeeId IS NULL OR p.EmployeeId = @EmployeeId)
            ORDER BY p.Year DESC, p.Month DESC, e.EmployeeCode;
            """;

        using var conn = connectionFactory.CreateConnection();
        var rows = await conn.QueryAsync<PayrollRecordDto>(new CommandDefinition(
            sql,
            new { query.Year, query.Month, query.EmployeeId },
            cancellationToken: cancellationToken));

        return rows.AsList();
    }
}

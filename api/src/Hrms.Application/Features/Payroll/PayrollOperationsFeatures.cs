using Dapper;
using Hrms.Application.Abstractions.CQRS;
using Hrms.Application.Abstractions.Data;
using Hrms.Application.Common;
using Hrms.Domain.Entities;
using Hrms.Domain.Enums;
using Microsoft.EntityFrameworkCore;

namespace Hrms.Application.Features.Payroll;

public sealed class TaxDeclarationDto
{
    public Guid Id { get; init; }
    public Guid EmployeeId { get; init; }
    public string EmployeeCode { get; init; } = string.Empty;
    public string EmployeeName { get; init; } = string.Empty;
    public string DepartmentName { get; init; } = string.Empty;
    public int FiscalYear { get; init; }
    public string TaxRegime { get; init; } = string.Empty;
    public decimal Section80CAmount { get; init; }
    public decimal HraRentAnnual { get; init; }
    public decimal MedicalInsuranceAmount { get; init; }
    public decimal NpsAndOtherAmount { get; init; }
    public decimal TotalDeclaredExemption { get; init; }
    public string ProofReference { get; init; } = string.Empty;
    public string Status { get; init; } = string.Empty;
    public string ReviewerNotes { get; init; } = string.Empty;
    public DateTime CreatedAtUtc { get; init; }
}

public sealed class SalaryLoanDto
{
    public Guid Id { get; init; }
    public Guid EmployeeId { get; init; }
    public string EmployeeCode { get; init; } = string.Empty;
    public string EmployeeName { get; init; } = string.Empty;
    public string DepartmentName { get; init; } = string.Empty;
    public string LoanType { get; init; } = string.Empty;
    public decimal PrincipalAmount { get; init; }
    public int TenureMonths { get; init; }
    public decimal MonthlyEmi { get; init; }
    public decimal RemainingBalance { get; init; }
    public int PaidInstallments { get; init; }
    public string Reason { get; init; } = string.Empty;
    public string Status { get; init; } = string.Empty;
    public DateTime? DisbursedDate { get; init; }
    public string ReviewerNotes { get; init; } = string.Empty;
    public DateTime CreatedAtUtc { get; init; }
}

public sealed class FinalSettlementDto
{
    public Guid Id { get; init; }
    public Guid EmployeeId { get; init; }
    public string EmployeeCode { get; init; } = string.Empty;
    public string EmployeeName { get; init; } = string.Empty;
    public string DepartmentName { get; init; } = string.Empty;
    public DateTime LastWorkingDate { get; init; }
    public string Reason { get; init; } = string.Empty;
    public decimal ProRatedSalary { get; init; }
    public int EncashedLeaveDays { get; init; }
    public decimal LeaveEncashmentAmount { get; init; }
    public decimal BonusOrGratuity { get; init; }
    public decimal PendingLoanRecovery { get; init; }
    public decimal NoticePeriodRecovery { get; init; }
    public decimal NetSettlementAmount { get; init; }
    public string Status { get; init; } = string.Empty;
    public string Notes { get; init; } = string.Empty;
    public DateTime CreatedAtUtc { get; init; }
}

public sealed record GetTaxDeclarationsQuery(Guid? EmployeeId = null) : IQuery<IReadOnlyList<TaxDeclarationDto>>;

public sealed class GetTaxDeclarationsQueryHandler(IDbConnectionFactory connectionFactory)
    : IQueryHandler<GetTaxDeclarationsQuery, IReadOnlyList<TaxDeclarationDto>>
{
    public async Task<IReadOnlyList<TaxDeclarationDto>> HandleAsync(GetTaxDeclarationsQuery query, CancellationToken ct = default)
    {
        using var conn = connectionFactory.CreateConnection();
        const string sql = """
            SELECT
                t.Id, t.EmployeeId, e.EmployeeCode, e.FullName AS EmployeeName, d.Name AS DepartmentName,
                t.FiscalYear, t.TaxRegime, t.Section80CAmount, t.HraRentAnnual, t.MedicalInsuranceAmount,
                t.NpsAndOtherAmount, t.TotalDeclaredExemption, t.ProofReference, t.Status, t.ReviewerNotes, t.CreatedAtUtc
            FROM TaxDeclarations t
            INNER JOIN Employees e ON e.Id = t.EmployeeId
            INNER JOIN Departments d ON d.Id = e.DepartmentId
            WHERE (@EmployeeId IS NULL OR t.EmployeeId = @EmployeeId)
            ORDER BY t.FiscalYear DESC, t.CreatedAtUtc DESC;
            """;
        var rows = await conn.QueryAsync<TaxDeclarationDto>(new CommandDefinition(sql, new { query.EmployeeId }, cancellationToken: ct));
        return rows.ToList();
    }
}

public sealed record SubmitTaxDeclarationCommand(
    Guid EmployeeId,
    int FiscalYear,
    string TaxRegime,
    decimal Section80CAmount,
    decimal HraRentAnnual,
    decimal MedicalInsuranceAmount,
    decimal NpsAndOtherAmount,
    string? ProofReference
) : ICommand<Guid>;

public sealed class SubmitTaxDeclarationCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<SubmitTaxDeclarationCommand, Guid>
{
    public async Task<Guid> HandleAsync(SubmitTaxDeclarationCommand cmd, CancellationToken ct = default)
    {
        if (cmd.Section80CAmount < 0m || cmd.HraRentAnnual < 0m || cmd.MedicalInsuranceAmount < 0m || cmd.NpsAndOtherAmount < 0m)
        {
            throw new BusinessRuleException("Tax exemption components cannot be negative.");
        }

        var empExists = await db.Employees.AnyAsync(e => e.Id == cmd.EmployeeId && e.IsActive, ct);
        if (!empExists) throw new NotFoundException($"Employee '{cmd.EmployeeId}' was not found.");

        var total = cmd.Section80CAmount + cmd.HraRentAnnual + cmd.MedicalInsuranceAmount + cmd.NpsAndOtherAmount;
        var existing = await db.TaxDeclarations.FirstOrDefaultAsync(
            t => t.EmployeeId == cmd.EmployeeId && t.FiscalYear == cmd.FiscalYear, ct);

        if (existing is null)
        {
            existing = new TaxDeclaration
            {
                EmployeeId = cmd.EmployeeId,
                FiscalYear = cmd.FiscalYear,
                TaxRegime = string.IsNullOrWhiteSpace(cmd.TaxRegime) ? "Old Regime (Exemptions)" : cmd.TaxRegime.Trim(),
                Section80CAmount = cmd.Section80CAmount,
                HraRentAnnual = cmd.HraRentAnnual,
                MedicalInsuranceAmount = cmd.MedicalInsuranceAmount,
                NpsAndOtherAmount = cmd.NpsAndOtherAmount,
                TotalDeclaredExemption = total,
                ProofReference = (cmd.ProofReference ?? string.Empty).Trim(),
                Status = "Submitted",
            };
            db.TaxDeclarations.Add(existing);
        }
        else
        {
            existing.TaxRegime = string.IsNullOrWhiteSpace(cmd.TaxRegime) ? existing.TaxRegime : cmd.TaxRegime.Trim();
            existing.Section80CAmount = cmd.Section80CAmount;
            existing.HraRentAnnual = cmd.HraRentAnnual;
            existing.MedicalInsuranceAmount = cmd.MedicalInsuranceAmount;
            existing.NpsAndOtherAmount = cmd.NpsAndOtherAmount;
            existing.TotalDeclaredExemption = total;
            existing.ProofReference = (cmd.ProofReference ?? string.Empty).Trim();
            existing.Status = "Submitted";
            existing.UpdatedAtUtc = DateTime.UtcNow;
        }

        await db.SaveChangesAsync(ct);
        return existing.Id;
    }
}

public sealed record VerifyTaxDeclarationCommand(Guid DeclarationId, bool Approve, string? ReviewerNotes) : ICommand<string>;

public sealed class VerifyTaxDeclarationCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<VerifyTaxDeclarationCommand, string>
{
    public async Task<string> HandleAsync(VerifyTaxDeclarationCommand cmd, CancellationToken ct = default)
    {
        var row = await db.TaxDeclarations.FirstOrDefaultAsync(t => t.Id == cmd.DeclarationId, ct)
            ?? throw new NotFoundException($"Tax declaration '{cmd.DeclarationId}' was not found.");
        row.Status = cmd.Approve ? "Verified" : "Rejected";
        row.ReviewerNotes = (cmd.ReviewerNotes ?? (cmd.Approve ? "Proofs verified for payroll tax relief" : "Proofs incomplete")).Trim();
        row.ReviewedAtUtc = DateTime.UtcNow;
        row.UpdatedAtUtc = DateTime.UtcNow;
        await db.SaveChangesAsync(ct);
        return row.Status;
    }
}

public sealed record GetSalaryLoansQuery(Guid? EmployeeId = null) : IQuery<IReadOnlyList<SalaryLoanDto>>;

public sealed class GetSalaryLoansQueryHandler(IDbConnectionFactory connectionFactory)
    : IQueryHandler<GetSalaryLoansQuery, IReadOnlyList<SalaryLoanDto>>
{
    public async Task<IReadOnlyList<SalaryLoanDto>> HandleAsync(GetSalaryLoansQuery query, CancellationToken ct = default)
    {
        using var conn = connectionFactory.CreateConnection();
        const string sql = """
            SELECT
                l.Id, l.EmployeeId, e.EmployeeCode, e.FullName AS EmployeeName, d.Name AS DepartmentName,
                l.LoanType, l.PrincipalAmount, l.TenureMonths, l.MonthlyEmi, l.RemainingBalance,
                l.PaidInstallments, l.Reason, l.Status, l.DisbursedDate, l.ReviewerNotes, l.CreatedAtUtc
            FROM SalaryLoans l
            INNER JOIN Employees e ON e.Id = l.EmployeeId
            INNER JOIN Departments d ON d.Id = e.DepartmentId
            WHERE (@EmployeeId IS NULL OR l.EmployeeId = @EmployeeId)
            ORDER BY l.CreatedAtUtc DESC;
            """;
        var rows = await conn.QueryAsync<SalaryLoanDto>(new CommandDefinition(sql, new { query.EmployeeId }, cancellationToken: ct));
        return rows.ToList();
    }
}

public sealed record RequestSalaryLoanCommand(
    Guid EmployeeId,
    string LoanType,
    decimal PrincipalAmount,
    int TenureMonths,
    string Reason
) : ICommand<Guid>;

public sealed class RequestSalaryLoanCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<RequestSalaryLoanCommand, Guid>
{
    public async Task<Guid> HandleAsync(RequestSalaryLoanCommand cmd, CancellationToken ct = default)
    {
        if (cmd.PrincipalAmount <= 0m || cmd.PrincipalAmount > 50000m)
        {
            throw new BusinessRuleException("Loan principal must be between $1 and $50,000.");
        }
        if (cmd.TenureMonths is < 1 or > 36)
        {
            throw new BusinessRuleException("Loan tenure must be between 1 and 36 monthly installments.");
        }
        if (string.IsNullOrWhiteSpace(cmd.Reason))
        {
            throw new BusinessRuleException("Provide a reason for the loan or salary advance.");
        }

        var emp = await db.Employees.FirstOrDefaultAsync(e => e.Id == cmd.EmployeeId && e.IsActive, ct)
            ?? throw new NotFoundException($"Employee '{cmd.EmployeeId}' was not found.");

        var emi = decimal.Round(cmd.PrincipalAmount / cmd.TenureMonths, 2);
        var loan = new SalaryLoan
        {
            EmployeeId = emp.Id,
            LoanType = string.IsNullOrWhiteSpace(cmd.LoanType) ? "Salary Advance" : cmd.LoanType.Trim(),
            PrincipalAmount = cmd.PrincipalAmount,
            TenureMonths = cmd.TenureMonths,
            MonthlyEmi = emi,
            RemainingBalance = cmd.PrincipalAmount,
            PaidInstallments = 0,
            Reason = cmd.Reason.Trim(),
            Status = "Pending",
        };
        db.SalaryLoans.Add(loan);
        await db.SaveChangesAsync(ct);
        return loan.Id;
    }
}

public sealed record DecideSalaryLoanCommand(Guid LoanId, bool Approve, string? ReviewerNotes) : ICommand<string>;

public sealed class DecideSalaryLoanCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<DecideSalaryLoanCommand, string>
{
    public async Task<string> HandleAsync(DecideSalaryLoanCommand cmd, CancellationToken ct = default)
    {
        var loan = await db.SalaryLoans.FirstOrDefaultAsync(l => l.Id == cmd.LoanId, ct)
            ?? throw new NotFoundException($"Salary loan '{cmd.LoanId}' was not found.");
        if (loan.Status != "Pending")
        {
            throw new BusinessRuleException("Only pending loan requests can be approved or declined.");
        }
        loan.Status = cmd.Approve ? "Active" : "Rejected";
        loan.DisbursedDate = cmd.Approve ? DateOnly.FromDateTime(DateTime.UtcNow) : null;
        loan.ReviewerNotes = (cmd.ReviewerNotes ?? (cmd.Approve ? "Active EMI recovery scheduled in payroll" : "Declined")).Trim();
        loan.UpdatedAtUtc = DateTime.UtcNow;
        await db.SaveChangesAsync(ct);
        return loan.Status;
    }
}

public sealed record GetFinalSettlementsQuery : IQuery<IReadOnlyList<FinalSettlementDto>>;

public sealed class GetFinalSettlementsQueryHandler(IDbConnectionFactory connectionFactory)
    : IQueryHandler<GetFinalSettlementsQuery, IReadOnlyList<FinalSettlementDto>>
{
    public async Task<IReadOnlyList<FinalSettlementDto>> HandleAsync(GetFinalSettlementsQuery query, CancellationToken ct = default)
    {
        using var conn = connectionFactory.CreateConnection();
        const string sql = """
            SELECT
                f.Id, f.EmployeeId, e.EmployeeCode, e.FullName AS EmployeeName, d.Name AS DepartmentName,
                f.LastWorkingDate, f.Reason, f.ProRatedSalary, f.EncashedLeaveDays, f.LeaveEncashmentAmount,
                f.BonusOrGratuity, f.PendingLoanRecovery, f.NoticePeriodRecovery, f.NetSettlementAmount,
                f.Status, f.Notes, f.CreatedAtUtc
            FROM FinalSettlements f
            INNER JOIN Employees e ON e.Id = f.EmployeeId
            INNER JOIN Departments d ON d.Id = e.DepartmentId
            ORDER BY f.CreatedAtUtc DESC;
            """;
        var rows = await conn.QueryAsync<FinalSettlementDto>(new CommandDefinition(sql, cancellationToken: ct));
        return rows.ToList();
    }
}

public sealed record GenerateFinalSettlementCommand(
    Guid EmployeeId,
    DateOnly LastWorkingDate,
    string Reason,
    decimal BonusOrGratuity,
    decimal NoticePeriodRecovery,
    string? Notes
) : ICommand<Guid>;

public sealed class GenerateFinalSettlementCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<GenerateFinalSettlementCommand, Guid>
{
    public async Task<Guid> HandleAsync(GenerateFinalSettlementCommand cmd, CancellationToken ct = default)
    {
        var emp = await db.Employees.FirstOrDefaultAsync(e => e.Id == cmd.EmployeeId, ct)
            ?? throw new NotFoundException($"Employee '{cmd.EmployeeId}' was not found.");

        var monthlySalary = emp.BaseSalary / 12m;
        var daysInMonth = DateTime.DaysInMonth(cmd.LastWorkingDate.Year, cmd.LastWorkingDate.Month);
        var proRated = decimal.Round(monthlySalary * cmd.LastWorkingDate.Day / daysInMonth, 2);

        var dailySalary = emp.BaseSalary / 260m;
        var encashedDays = Math.Max(0, emp.AnnualLeaveBalance);
        var leaveEncashment = decimal.Round(dailySalary * encashedDays, 2);

        var activeLoansBalance = await db.SalaryLoans
            .Where(l => l.EmployeeId == emp.Id && l.Status == "Active")
            .SumAsync(l => l.RemainingBalance, ct);

        var approvedUnpaidExpenses = await db.ExpenseClaims
            .Where(c => c.EmployeeId == emp.Id && c.Status == ExpenseStatus.Approved && c.ReimbursedPayrollRecordId == null)
            .SumAsync(c => c.Amount, ct);

        var bonusTotal = cmd.BonusOrGratuity + approvedUnpaidExpenses;
        var net = decimal.Round(
            proRated + leaveEncashment + bonusTotal - activeLoansBalance - cmd.NoticePeriodRecovery,
            2);

        var fnf = new FinalSettlement
        {
            EmployeeId = emp.Id,
            LastWorkingDate = cmd.LastWorkingDate,
            Reason = string.IsNullOrWhiteSpace(cmd.Reason) ? "Resignation / Separation" : cmd.Reason.Trim(),
            ProRatedSalary = proRated,
            EncashedLeaveDays = encashedDays,
            LeaveEncashmentAmount = leaveEncashment,
            BonusOrGratuity = bonusTotal,
            PendingLoanRecovery = activeLoansBalance,
            NoticePeriodRecovery = cmd.NoticePeriodRecovery,
            NetSettlementAmount = net,
            Status = "Calculated",
            Notes = (cmd.Notes ?? string.Empty).Trim(),
        };

        db.FinalSettlements.Add(fnf);
        await db.SaveChangesAsync(ct);
        return fnf.Id;
    }
}

public sealed record UpdateFinalSettlementStatusCommand(Guid SettlementId, string Status) : ICommand<string>;

public sealed class UpdateFinalSettlementStatusCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<UpdateFinalSettlementStatusCommand, string>
{
    public async Task<string> HandleAsync(UpdateFinalSettlementStatusCommand cmd, CancellationToken ct = default)
    {
        if (cmd.Status is not ("Approved" or "Settled"))
        {
            throw new BusinessRuleException("FnF status must be Approved or Settled.");
        }

        var fnf = await db.FinalSettlements.FirstOrDefaultAsync(f => f.Id == cmd.SettlementId, ct)
            ?? throw new NotFoundException($"Final settlement '{cmd.SettlementId}' was not found.");

        fnf.Status = cmd.Status;
        if (cmd.Status == "Settled")
        {
            fnf.SettledAtUtc = DateTime.UtcNow;
            var activeLoans = await db.SalaryLoans
                .Where(l => l.EmployeeId == fnf.EmployeeId && l.Status == "Active")
                .ToListAsync(ct);
            foreach (var loan in activeLoans)
            {
                loan.RemainingBalance = 0m;
                loan.Status = "Completed";
                loan.ReviewerNotes = "Settled via Full & Final exit settlement";
                loan.UpdatedAtUtc = DateTime.UtcNow;
            }
        }
        fnf.UpdatedAtUtc = DateTime.UtcNow;
        await db.SaveChangesAsync(ct);
        return fnf.Status;
    }
}

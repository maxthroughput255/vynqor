using System.Text;
using Hrms.Api.Security;
using Hrms.Application.Abstractions.CQRS;
using Hrms.Application.Common;
using Hrms.Application.Features.Notifications;
using Hrms.Application.Features.Payroll;
using Microsoft.AspNetCore.Mvc;

namespace Hrms.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[RequirePermission]
public sealed class PayrollController(ISender sender) : ControllerBase
{
    [HttpGet]
    [ProducesResponseType(typeof(IReadOnlyList<PayrollRecordDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetAll(
        [FromQuery] int? year,
        [FromQuery] int? month,
        [FromQuery] Guid? employeeId,
        CancellationToken ct)
    {
        var currentUser = await RequirePermissionAttribute.ResolveAuthenticatedUserAsync(HttpContext);
        var canViewAllPayroll = currentUser.Permissions.Contains("payroll.view", StringComparer.OrdinalIgnoreCase)
            || currentUser.Permissions.Contains("payroll.run", StringComparer.OrdinalIgnoreCase);

        if (!canViewAllPayroll)
        {
            if (!currentUser.EmployeeId.HasValue)
            {
                throw new ForbiddenException("Your role does not have access to workspace payroll records.");
            }
            if (employeeId.HasValue && employeeId.Value != currentUser.EmployeeId.Value)
            {
                throw new ForbiddenException("You can only view your own payslip records.");
            }
            employeeId = currentUser.EmployeeId.Value;
        }

        var records = await sender.QueryAsync(new GetPayrollRecordsQuery(year, month, employeeId), ct);
        return Ok(records);
    }

    [HttpGet("export")]
    [RequirePermission("payroll.view", "payroll.run")]
    public async Task<IActionResult> ExportBankCsv(
        [FromQuery] int? year,
        [FromQuery] int? month,
        CancellationToken ct)
    {
        var records = await sender.QueryAsync(new GetPayrollRecordsQuery(year, month, null), ct);
        var sb = new StringBuilder();
        sb.AppendLine("EmployeeCode,EmployeeName,Department,Year,Month,GrossPay,OvertimePay,ReimbursementPay,TaxDeduction,BenefitDeduction,NetPay,Status,PayDate");

        static string Csv(string? val) => $"\"{(val ?? string.Empty).Replace("\"", "\"\"")}\"";

        foreach (var r in records)
        {
            sb.AppendLine(string.Join(",",
                Csv(r.EmployeeCode),
                Csv(r.EmployeeName),
                Csv(r.DepartmentName),
                r.Year,
                r.Month,
                r.GrossPay.ToString("F2"),
                r.OvertimePay.ToString("F2"),
                r.ReimbursementPay.ToString("F2"),
                r.TaxDeduction.ToString("F2"),
                r.BenefitDeduction.ToString("F2"),
                r.NetPay.ToString("F2"),
                Csv(r.IsDisbursed ? "Disbursed" : "Processing"),
                Csv(r.PayDate.ToString("yyyy-MM-dd"))));
        }

        var periodLabel = year.HasValue && month.HasValue ? $"{year.Value}-{month.Value:D2}" : "all";
        return File(Encoding.UTF8.GetBytes(sb.ToString()), "text/csv; charset=utf-8", $"payroll-register-{periodLabel}.csv");
    }

    [HttpPost("run")]
    [RequirePermission("payroll.run")]
    [ProducesResponseType(typeof(object), StatusCodes.Status200OK)]
    public async Task<IActionResult> RunMonthlyPayroll([FromBody] RunMonthlyPayrollCommand command, CancellationToken ct)
    {
        var generated = await sender.SendAsync(command, ct);
        await this.RecordAuditAsync(
            sender,
            "Payroll",
            "PayrollBatchGenerated",
            "PayrollRun",
            $"{command.Year}-{command.Month:D2}",
            $"{command.Year}-{command.Month:D2}",
            $"Generated {generated} payroll record(s) for {command.Year}-{command.Month:D2} (markDisbursed={command.MarkDisbursed}).",
            "Warning",
            ct: ct);
        if (generated > 0)
        {
            var currentUser = await RequirePermissionAttribute.ResolveAuthenticatedUserAsync(HttpContext);
            await sender.SendAsync(
                new EmitWorkflowNotificationCommand(
                    $"Payroll Batch Ready ({command.Year}-{command.Month:D2})",
                    $"{generated} monthly payroll record(s) were processed for {command.Year}-{command.Month:D2}.",
                    "Payroll",
                    "Info",
                    "payroll",
                    $"{command.Year}-{command.Month:D2}",
                    TargetPermissions: ["payroll.view", "payroll.run"],
                    ExcludeUserId: currentUser.Id),
                ct);
        }
        return Ok(new { generated });
    }

    [HttpPost("{id:guid}/disburse")]
    [RequirePermission("payroll.run")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> Disburse(Guid id, CancellationToken ct)
    {
        await sender.SendAsync(new DisbursePayrollRecordCommand(id), ct);
        await this.RecordAuditAsync(
            sender,
            "Payroll",
            "PayrollDisbursed",
            "PayrollRecord",
            id.ToString(),
            null,
            $"Disbursed payroll record '{id}'.",
            "Info",
            ct: ct);
        return NoContent();
    }

    [HttpGet("tax-declarations")]
    [ProducesResponseType(typeof(IReadOnlyList<TaxDeclarationDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetTaxDeclarations([FromQuery] Guid? employeeId, CancellationToken ct)
    {
        var currentUser = await RequirePermissionAttribute.ResolveAuthenticatedUserAsync(HttpContext);
        var canViewAll = currentUser.Permissions.Contains("payroll.view", StringComparer.OrdinalIgnoreCase)
            || currentUser.Permissions.Contains("payroll.run", StringComparer.OrdinalIgnoreCase);
        if (!canViewAll) employeeId = currentUser.EmployeeId;
        var rows = await sender.QueryAsync(new GetTaxDeclarationsQuery(employeeId), ct);
        return Ok(rows);
    }

    [HttpPost("tax-declarations")]
    [ProducesResponseType(typeof(object), StatusCodes.Status201Created)]
    public async Task<IActionResult> SubmitTaxDeclaration([FromBody] SubmitTaxDeclarationRequest body, CancellationToken ct)
    {
        var currentUser = await RequirePermissionAttribute.ResolveAuthenticatedUserAsync(HttpContext);
        var canManageAll = currentUser.Permissions.Contains("payroll.run", StringComparer.OrdinalIgnoreCase)
            || currentUser.Permissions.Contains("employees.manage", StringComparer.OrdinalIgnoreCase);
        var empId = body.EmployeeId ?? currentUser.EmployeeId
            ?? throw new BusinessRuleException("Select an employee profile for this tax declaration.");
        if (!canManageAll && currentUser.EmployeeId != empId)
        {
            throw new ForbiddenException("You can only submit tax declarations for yourself.");
        }
        var id = await sender.SendAsync(
            new SubmitTaxDeclarationCommand(
                empId,
                body.FiscalYear,
                body.TaxRegime,
                body.Section80CAmount,
                body.HraRentAnnual,
                body.MedicalInsuranceAmount,
                body.NpsAndOtherAmount,
                body.ProofReference),
            ct);
        return Ok(new { id });
    }

    [HttpPatch("tax-declarations/{id:guid}/verify")]
    [RequirePermission("payroll.run", "employees.manage")]
    [ProducesResponseType(typeof(object), StatusCodes.Status200OK)]
    public async Task<IActionResult> VerifyTaxDeclaration(Guid id, [FromBody] DecidePayrollItemRequest body, CancellationToken ct)
    {
        var status = await sender.SendAsync(new VerifyTaxDeclarationCommand(id, body.Approve, body.ReviewerNotes), ct);
        return Ok(new { id, status });
    }

    [HttpGet("loans")]
    [ProducesResponseType(typeof(IReadOnlyList<SalaryLoanDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetSalaryLoans([FromQuery] Guid? employeeId, CancellationToken ct)
    {
        var currentUser = await RequirePermissionAttribute.ResolveAuthenticatedUserAsync(HttpContext);
        var canViewAll = currentUser.Permissions.Contains("payroll.view", StringComparer.OrdinalIgnoreCase)
            || currentUser.Permissions.Contains("payroll.run", StringComparer.OrdinalIgnoreCase);
        if (!canViewAll) employeeId = currentUser.EmployeeId;
        var rows = await sender.QueryAsync(new GetSalaryLoansQuery(employeeId), ct);
        return Ok(rows);
    }

    [HttpPost("loans")]
    [ProducesResponseType(typeof(object), StatusCodes.Status201Created)]
    public async Task<IActionResult> RequestSalaryLoan([FromBody] RequestSalaryLoanBody body, CancellationToken ct)
    {
        var currentUser = await RequirePermissionAttribute.ResolveAuthenticatedUserAsync(HttpContext);
        var canManageAll = currentUser.Permissions.Contains("payroll.run", StringComparer.OrdinalIgnoreCase)
            || currentUser.Permissions.Contains("employees.manage", StringComparer.OrdinalIgnoreCase);
        var empId = body.EmployeeId ?? currentUser.EmployeeId
            ?? throw new BusinessRuleException("Select an employee profile for this salary loan.");
        if (!canManageAll && currentUser.EmployeeId != empId)
        {
            throw new ForbiddenException("You can only submit loan requests for yourself.");
        }
        var id = await sender.SendAsync(
            new RequestSalaryLoanCommand(empId, body.LoanType, body.PrincipalAmount, body.TenureMonths, body.Reason),
            ct);
        return Ok(new { id });
    }

    [HttpPatch("loans/{id:guid}/decision")]
    [RequirePermission("payroll.run", "employees.manage")]
    [ProducesResponseType(typeof(object), StatusCodes.Status200OK)]
    public async Task<IActionResult> DecideSalaryLoan(Guid id, [FromBody] DecidePayrollItemRequest body, CancellationToken ct)
    {
        var status = await sender.SendAsync(new DecideSalaryLoanCommand(id, body.Approve, body.ReviewerNotes), ct);
        return Ok(new { id, status });
    }

    [HttpGet("fnf")]
    [RequirePermission("payroll.view", "payroll.run", "employees.manage")]
    [ProducesResponseType(typeof(IReadOnlyList<FinalSettlementDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetFinalSettlements(CancellationToken ct)
    {
        var rows = await sender.QueryAsync(new GetFinalSettlementsQuery(), ct);
        return Ok(rows);
    }

    [HttpPost("fnf")]
    [RequirePermission("payroll.run", "employees.manage")]
    [ProducesResponseType(typeof(object), StatusCodes.Status201Created)]
    public async Task<IActionResult> GenerateFinalSettlement([FromBody] GenerateFnfBody body, CancellationToken ct)
    {
        var id = await sender.SendAsync(
            new GenerateFinalSettlementCommand(
                body.EmployeeId,
                body.LastWorkingDate,
                body.Reason,
                body.BonusOrGratuity,
                body.NoticePeriodRecovery,
                body.Notes),
            ct);
        return Ok(new { id });
    }

    [HttpPatch("fnf/{id:guid}/status")]
    [RequirePermission("payroll.run", "employees.manage")]
    [ProducesResponseType(typeof(object), StatusCodes.Status200OK)]
    public async Task<IActionResult> UpdateFnfStatus(Guid id, [FromBody] UpdateFnfStatusBody body, CancellationToken ct)
    {
        var status = await sender.SendAsync(new UpdateFinalSettlementStatusCommand(id, body.Status), ct);
        return Ok(new { id, status });
    }
}

public sealed record SubmitTaxDeclarationRequest(
    Guid? EmployeeId,
    int FiscalYear,
    string TaxRegime,
    decimal Section80CAmount,
    decimal HraRentAnnual,
    decimal MedicalInsuranceAmount,
    decimal NpsAndOtherAmount,
    string? ProofReference);

public sealed record RequestSalaryLoanBody(
    Guid? EmployeeId,
    string LoanType,
    decimal PrincipalAmount,
    int TenureMonths,
    string Reason);

public sealed record DecidePayrollItemRequest(bool Approve, string? ReviewerNotes = null);

public sealed record GenerateFnfBody(
    Guid EmployeeId,
    DateOnly LastWorkingDate,
    string Reason,
    decimal BonusOrGratuity,
    decimal NoticePeriodRecovery,
    string? Notes);

public sealed record UpdateFnfStatusBody(string Status);

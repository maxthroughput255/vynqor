using Dapper;
using Hrms.Application.Abstractions.CQRS;
using Hrms.Application.Abstractions.Data;
using Hrms.Application.Common;
using Hrms.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace Hrms.Application.Features.Workspace;

public sealed class PayrollPeriodDto
{
    public int Year { get; init; }
    public int Month { get; init; }
}

public sealed class WorkspaceContextDto
{
    public Guid PolicyId { get; init; }
    public string OrganizationName { get; init; } = "Vynqor";
    public string FiscalYearLabel { get; init; } = "FY 2026";
    public int AnnualLeaveQuota { get; init; } = 20;
    public int SickLeaveQuota { get; init; } = 10;
    public decimal IncomeTaxRatePercent { get; init; } = 18m;
    public decimal BenefitRatePercent { get; init; } = 6m;
    public string RulesWorkflowJson { get; init; } = string.Empty;
    public Guid? OperatorEmployeeId { get; init; }
    public string OperatorName { get; init; } = string.Empty;
    public string OperatorRole { get; init; } = string.Empty;
    public string? OperatorEmail { get; init; }
    public IReadOnlyList<PayrollPeriodDto> AvailablePayrollPeriods { get; init; } = [];
    public IReadOnlyList<RuleEvaluationTraceDto> ActiveRulesPreview { get; init; } = [];
    public IReadOnlyList<WorkflowVariableSchemaDto> WorkflowSchemas { get; init; } = [];
}

public sealed record GetWorkspaceContextQuery : IQuery<WorkspaceContextDto>;

public sealed class GetWorkspaceContextQueryHandler(IDbConnectionFactory connectionFactory)
    : IQueryHandler<GetWorkspaceContextQuery, WorkspaceContextDto>
{
    public async Task<WorkspaceContextDto> HandleAsync(GetWorkspaceContextQuery query, CancellationToken cancellationToken = default)
    {
        const string sql = """
            SELECT
                p.Id AS PolicyId,
                p.OrganizationName,
                p.FiscalYearLabel,
                p.AnnualLeaveQuota,
                p.SickLeaveQuota,
                p.IncomeTaxRatePercent,
                p.BenefitRatePercent,
                p.RulesWorkflowJson,
                p.PrimaryOperatorEmployeeId AS OperatorEmployeeId,
                COALESCE(e.FullName, '') AS OperatorName,
                COALESCE(e.Role, '') AS OperatorRole,
                e.Email AS OperatorEmail
            FROM OrganizationPolicies p
            LEFT JOIN Employees e ON e.Id = p.PrimaryOperatorEmployeeId;

            SELECT DISTINCT Year, Month
            FROM PayrollRecords
            ORDER BY Year DESC, Month DESC;
            """;

        using var conn = connectionFactory.CreateConnection();
        using var multi = await conn.QueryMultipleAsync(
            new CommandDefinition(sql, cancellationToken: cancellationToken));

        var policy = (await multi.ReadAsync<WorkspaceContextDto>()).FirstOrDefault() ?? new WorkspaceContextDto();
        var periods = (await multi.ReadAsync<PayrollPeriodDto>()).AsList();

        var workflowJson = string.IsNullOrWhiteSpace(policy.RulesWorkflowJson)
            ? HrmsPolicyRulesService.DefaultWorkflowJson
            : policy.RulesWorkflowJson;

        var preview = await HrmsPolicyRulesService.SimulateAllAsync(
            workflowJson,
            new PayrollRuleInput(120000m, 10000m, "ENG", "Remote", 1),
            new LeaveRuleInput("Engineer", "ENG", 1, true, "Annual", 3));

        return new WorkspaceContextDto
        {
            PolicyId = policy.PolicyId,
            OrganizationName = policy.OrganizationName,
            FiscalYearLabel = policy.FiscalYearLabel,
            AnnualLeaveQuota = policy.AnnualLeaveQuota,
            SickLeaveQuota = policy.SickLeaveQuota,
            IncomeTaxRatePercent = policy.IncomeTaxRatePercent,
            BenefitRatePercent = policy.BenefitRatePercent,
            RulesWorkflowJson = workflowJson,
            OperatorEmployeeId = policy.OperatorEmployeeId,
            OperatorName = policy.OperatorName,
            OperatorRole = policy.OperatorRole,
            OperatorEmail = policy.OperatorEmail,
            AvailablePayrollPeriods = periods,
            ActiveRulesPreview = preview,
            WorkflowSchemas = HrmsPolicyRulesService.WorkflowSchemas,
        };
    }
}

public sealed record UpdateOrganizationPolicyCommand(
    string OrganizationName,
    string FiscalYearLabel,
    int AnnualLeaveQuota,
    int SickLeaveQuota,
    decimal IncomeTaxRatePercent,
    decimal BenefitRatePercent,
    Guid? PrimaryOperatorEmployeeId,
    string? RulesWorkflowJson = null) : ICommand<bool>;

public sealed class UpdateOrganizationPolicyCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<UpdateOrganizationPolicyCommand, bool>
{
    public async Task<bool> HandleAsync(UpdateOrganizationPolicyCommand command, CancellationToken cancellationToken = default)
    {
        if (command.AnnualLeaveQuota < 0 || command.SickLeaveQuota < 0)
        {
            throw new BusinessRuleException("Leave quotas cannot be negative.");
        }

        if (command.IncomeTaxRatePercent < 0 || command.IncomeTaxRatePercent > 60 ||
            command.BenefitRatePercent < 0 || command.BenefitRatePercent > 40)
        {
            throw new BusinessRuleException("Tax and benefit deduction rates must stay within valid policy limits.");
        }

        if (command.PrimaryOperatorEmployeeId.HasValue &&
            !await db.Employees.AnyAsync(e => e.Id == command.PrimaryOperatorEmployeeId.Value && e.IsActive, cancellationToken))
        {
            throw new NotFoundException($"Active employee '{command.PrimaryOperatorEmployeeId}' was not found.");
        }

        var policy = await db.OrganizationPolicies.FirstOrDefaultAsync(cancellationToken);
        if (policy is null)
        {
            policy = new OrganizationPolicy();
            db.OrganizationPolicies.Add(policy);
        }

        string effectiveWorkflowJson;
        if (!string.IsNullOrWhiteSpace(command.RulesWorkflowJson))
        {
            await HrmsPolicyRulesService.ValidateWorkflowsAsync(command.RulesWorkflowJson);
            effectiveWorkflowJson = HrmsPolicyRulesService.NormalizeAndValidateWorkflowJson(command.RulesWorkflowJson);
        }
        else if (!string.IsNullOrWhiteSpace(policy.RulesWorkflowJson))
        {
            effectiveWorkflowJson = policy.RulesWorkflowJson;
        }
        else
        {
            effectiveWorkflowJson = HrmsPolicyRulesService.DefaultWorkflowJson;
        }

        var evaluatedRates = await HrmsPolicyRulesService.EvaluatePayrollRatesAsync(
            effectiveWorkflowJson,
            new PayrollRuleInput(120000m, 10000m, "ENG", "Remote", 1));
        var evaluatedLeave = await HrmsPolicyRulesService.EvaluateLeaveEntitlementsAsync(
            effectiveWorkflowJson,
            new LeaveRuleInput("Engineer", "ENG", 1, true, "Annual", 3));

        policy.OrganizationName = command.OrganizationName.Trim();
        policy.FiscalYearLabel = command.FiscalYearLabel.Trim();
        policy.RulesWorkflowJson = effectiveWorkflowJson;
        policy.AnnualLeaveQuota = !string.IsNullOrWhiteSpace(command.RulesWorkflowJson)
            ? evaluatedLeave.AnnualLeaveQuota
            : command.AnnualLeaveQuota;
        policy.SickLeaveQuota = !string.IsNullOrWhiteSpace(command.RulesWorkflowJson)
            ? evaluatedLeave.SickLeaveQuota
            : command.SickLeaveQuota;
        policy.IncomeTaxRatePercent = !string.IsNullOrWhiteSpace(command.RulesWorkflowJson)
            ? evaluatedRates.IncomeTaxRatePercent
            : command.IncomeTaxRatePercent;
        policy.BenefitRatePercent = !string.IsNullOrWhiteSpace(command.RulesWorkflowJson)
            ? evaluatedRates.BenefitRatePercent
            : command.BenefitRatePercent;
        policy.PrimaryOperatorEmployeeId = command.PrimaryOperatorEmployeeId;
        policy.UpdatedAtUtc = DateTime.UtcNow;

        await db.SaveChangesAsync(cancellationToken);
        return true;
    }
}

public sealed record EvaluateWorkspaceRulesQuery(
    decimal BaseSalary,
    string DepartmentCode,
    string Location,
    int TenureYears,
    string LeaveType,
    int RequestedDays,
    string? RulesWorkflowJson = null,
    string Role = "Engineer",
    bool Approve = true,
    bool HasDecisionNote = true) : IQuery<IReadOnlyList<RuleEvaluationTraceDto>>;

public sealed class EvaluateWorkspaceRulesQueryHandler(IHrmsWriteDbContext db)
    : IQueryHandler<EvaluateWorkspaceRulesQuery, IReadOnlyList<RuleEvaluationTraceDto>>
{
    public async Task<IReadOnlyList<RuleEvaluationTraceDto>> HandleAsync(EvaluateWorkspaceRulesQuery query, CancellationToken cancellationToken = default)
    {
        var workflowJson = query.RulesWorkflowJson;
        if (string.IsNullOrWhiteSpace(workflowJson))
        {
            workflowJson = (await db.OrganizationPolicies.FirstOrDefaultAsync(cancellationToken))?.RulesWorkflowJson
                ?? HrmsPolicyRulesService.DefaultWorkflowJson;
        }

        await HrmsPolicyRulesService.ValidateWorkflowsAsync(workflowJson);

        var dept = string.IsNullOrWhiteSpace(query.DepartmentCode) ? "ENG" : query.DepartmentCode.Trim();
        var location = string.IsNullOrWhiteSpace(query.Location) ? "Remote" : query.Location.Trim();
        var leaveType = string.IsNullOrWhiteSpace(query.LeaveType) ? "Annual" : query.LeaveType.Trim();
        var role = string.IsNullOrWhiteSpace(query.Role) ? "Engineer" : query.Role.Trim();
        var monthlyGross = decimal.Round(Math.Max(0m, query.BaseSalary) / 12m, 2);

        return await HrmsPolicyRulesService.SimulateAllAsync(
            workflowJson,
            new PayrollRuleInput(query.BaseSalary, monthlyGross, dept, location, query.TenureYears),
            new LeaveRuleInput(role, dept, query.TenureYears, true, leaveType, query.RequestedDays),
            new EmployeeLifecycleInput(query.BaseSalary, role, dept, location, query.TenureYears, "Onboarding", true),
            new LeaveApprovalInput(leaveType, query.RequestedDays, 20, 10, dept, role, query.Approve, "HR Reviewer", query.HasDecisionNote));
    }
}

public sealed record ValidateWorkspaceRulesQuery(string RulesWorkflowJson)
    : IQuery<IReadOnlyList<RuleValidationResultDto>>;

public sealed class ValidateWorkspaceRulesQueryHandler
    : IQueryHandler<ValidateWorkspaceRulesQuery, IReadOnlyList<RuleValidationResultDto>>
{
    public async Task<IReadOnlyList<RuleValidationResultDto>> HandleAsync(
        ValidateWorkspaceRulesQuery query,
        CancellationToken cancellationToken = default)
    {
        return await HrmsPolicyRulesService.ValidateDetailedAsync(query.RulesWorkflowJson);
    }
}

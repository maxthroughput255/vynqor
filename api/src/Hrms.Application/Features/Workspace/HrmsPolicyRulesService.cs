using System.Text.Json;
using System.Text.Json.Serialization;
using Hrms.Application.Common;
using RulesEngine.Models;

namespace Hrms.Application.Features.Workspace;

public sealed record PayrollRuleInput(
    decimal BaseSalary,
    decimal MonthlyGross,
    string DepartmentCode,
    string Location,
    int TenureYears);

public sealed record LeaveRuleInput(
    string Role,
    string DepartmentCode,
    int TenureYears,
    bool IsActive,
    string LeaveType,
    int RequestedDays);

public sealed record EmployeeLifecycleInput(
    decimal BaseSalary,
    string Role,
    string DepartmentCode,
    string Location,
    int TenureYears,
    string AttendanceStatus,
    bool IsActive);

public sealed record LeaveApprovalInput(
    string LeaveType,
    int RequestedDays,
    int AnnualLeaveBalance,
    int SickLeaveBalance,
    string DepartmentCode,
    string Role,
    bool Approve,
    string ReviewerName,
    bool HasDecisionNote);

public sealed record PolicyGuardOutcome(
    bool Allowed,
    string? ErrorMessage);

public sealed record PayrollRatesResult(
    decimal IncomeTaxRatePercent,
    decimal BenefitRatePercent);

public sealed record LeaveEntitlementResult(
    int AnnualLeaveQuota,
    int SickLeaveQuota,
    bool RequestAllowed,
    string? ValidationError);

public sealed class RuleVariableDto
{
    public string Name { get; init; } = string.Empty;
    public string Type { get; init; } = string.Empty;
    public string Description { get; init; } = string.Empty;
    public string Example { get; init; } = string.Empty;
}

public sealed class WorkflowVariableSchemaDto
{
    public string WorkflowName { get; init; } = string.Empty;
    public string DisplayTitle { get; init; } = string.Empty;
    public string HookedAction { get; init; } = string.Empty;
    public string Description { get; init; } = string.Empty;
    public IReadOnlyList<RuleVariableDto> Variables { get; init; } = [];
}

public sealed class RuleValidationResultDto
{
    public string WorkflowName { get; init; } = string.Empty;
    public string RuleName { get; init; } = string.Empty;
    public bool IsValid { get; init; }
    public bool ConditionMatched { get; init; }
    public string? SampleOutput { get; init; }
    public string? ErrorMessage { get; init; }
}

public sealed class RuleEvaluationTraceDto
{
    public string WorkflowName { get; init; } = string.Empty;
    public string RuleName { get; init; } = string.Empty;
    public string Expression { get; init; } = string.Empty;
    public string? OutputExpression { get; init; }
    public bool IsSuccess { get; init; }
    public string? Output { get; init; }
    public string? Message { get; init; }
}

public static class HrmsPolicyRulesService
{
    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNameCaseInsensitive = true,
        WriteIndented = true,
        DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull,
    };

    public static readonly IReadOnlyList<WorkflowVariableSchemaDto> WorkflowSchemas =
    [
        new WorkflowVariableSchemaDto
        {
            WorkflowName = "PayrollDeductions",
            DisplayTitle = "Payroll Deductions & Run Checks",
            HookedAction = "Run Monthly Payroll",
            Description = "Evaluated for each active employee when running monthly payroll and computing tax/benefit rates.",
            Variables =
            [
                new RuleVariableDto
                {
                    Name = nameof(PayrollRuleInput.MonthlyGross),
                    Type = "number",
                    Description = "Monthly gross pay (Annual Base Salary / 12).",
                    Example = "MonthlyGross >= 15000",
                },
                new RuleVariableDto
                {
                    Name = nameof(PayrollRuleInput.BaseSalary),
                    Type = "number",
                    Description = "Employee annual base salary in USD.",
                    Example = "BaseSalary >= 120000",
                },
                new RuleVariableDto
                {
                    Name = nameof(PayrollRuleInput.DepartmentCode),
                    Type = "string",
                    Description = "Short department code (e.g. \"ENG\", \"FIN\", \"HR\").",
                    Example = "DepartmentCode == \"ENG\"",
                },
                new RuleVariableDto
                {
                    Name = nameof(PayrollRuleInput.Location),
                    Type = "string",
                    Description = "Employee office hub or remote work location.",
                    Example = "Location == \"Remote\"",
                },
                new RuleVariableDto
                {
                    Name = nameof(PayrollRuleInput.TenureYears),
                    Type = "number",
                    Description = "Completed full years since employee hire date.",
                    Example = "TenureYears >= 3",
                },
            ],
        },
        new WorkflowVariableSchemaDto
        {
            WorkflowName = "LeaveEntitlements",
            DisplayTitle = "Leave Entitlements & Submission Guard",
            HookedAction = "Submit Leave Request",
            Description = "Evaluated when calculating employee leave quotas and validating submitted leave requests.",
            Variables =
            [
                new RuleVariableDto
                {
                    Name = nameof(LeaveRuleInput.IsActive),
                    Type = "boolean",
                    Description = "Whether the employee currently has active status (true or false).",
                    Example = "IsActive == true",
                },
                new RuleVariableDto
                {
                    Name = nameof(LeaveRuleInput.TenureYears),
                    Type = "number",
                    Description = "Completed full years since employee hire date.",
                    Example = "TenureYears >= 3 ? 25 : 20",
                },
                new RuleVariableDto
                {
                    Name = nameof(LeaveRuleInput.RequestedDays),
                    Type = "number",
                    Description = "Number of days requested in a single leave application.",
                    Example = "RequestedDays <= 15",
                },
                new RuleVariableDto
                {
                    Name = nameof(LeaveRuleInput.LeaveType),
                    Type = "string",
                    Description = "Leave category (\"Annual\", \"Sick\", \"Remote\", \"Parental\", \"Unpaid\").",
                    Example = "LeaveType == \"Annual\"",
                },
                new RuleVariableDto
                {
                    Name = nameof(LeaveRuleInput.DepartmentCode),
                    Type = "string",
                    Description = "Short department code (e.g. \"ENG\", \"DES\", \"HR\").",
                    Example = "DepartmentCode == \"ENG\"",
                },
                new RuleVariableDto
                {
                    Name = nameof(LeaveRuleInput.Role),
                    Type = "string",
                    Description = "Employee job title or position name.",
                    Example = "Role.Contains(\"Lead\")",
                },
            ],
        },
        new WorkflowVariableSchemaDto
        {
            WorkflowName = "EmployeeOnboarding",
            DisplayTitle = "Employee Onboarding & Profile Rules",
            HookedAction = "Onboard / Edit Employee",
            Description = "Evaluated whenever an employee is onboarded or updated in the directory.",
            Variables =
            [
                new RuleVariableDto
                {
                    Name = nameof(EmployeeLifecycleInput.BaseSalary),
                    Type = "number",
                    Description = "Employee annual base salary in USD.",
                    Example = "BaseSalary >= 30000",
                },
                new RuleVariableDto
                {
                    Name = nameof(EmployeeLifecycleInput.Role),
                    Type = "string",
                    Description = "Assigned job title or role.",
                    Example = "Role.Contains(\"Engineer\")",
                },
                new RuleVariableDto
                {
                    Name = nameof(EmployeeLifecycleInput.DepartmentCode),
                    Type = "string",
                    Description = "Target department short code (e.g. \"ENG\", \"HR\").",
                    Example = "DepartmentCode != \"FIN\" || BaseSalary >= 60000",
                },
                new RuleVariableDto
                {
                    Name = nameof(EmployeeLifecycleInput.Location),
                    Type = "string",
                    Description = "Work hub or remote location string.",
                    Example = "Location != \"\"",
                },
                new RuleVariableDto
                {
                    Name = nameof(EmployeeLifecycleInput.TenureYears),
                    Type = "number",
                    Description = "Years of tenure calculated from hire date.",
                    Example = "TenureYears >= 0",
                },
                new RuleVariableDto
                {
                    Name = nameof(EmployeeLifecycleInput.AttendanceStatus),
                    Type = "string",
                    Description = "Initial or current status (\"Onboarding\", \"Present\", \"Remote\", \"HalfDay\", \"OnLeave\").",
                    Example = "AttendanceStatus != \"OnLeave\"",
                },
                new RuleVariableDto
                {
                    Name = nameof(EmployeeLifecycleInput.IsActive),
                    Type = "boolean",
                    Description = "Whether the employee record is active.",
                    Example = "IsActive == true",
                },
            ],
        },
        new WorkflowVariableSchemaDto
        {
            WorkflowName = "LeaveApproval",
            DisplayTitle = "Leave Approval Policy",
            HookedAction = "Approve / Decline Leave",
            Description = "Evaluated when a manager or HR reviewer approves or declines a pending leave request.",
            Variables =
            [
                new RuleVariableDto
                {
                    Name = nameof(LeaveApprovalInput.Approve),
                    Type = "boolean",
                    Description = "True when approving the request; false when declining.",
                    Example = "Approve == false || RequestedDays <= 10",
                },
                new RuleVariableDto
                {
                    Name = nameof(LeaveApprovalInput.RequestedDays),
                    Type = "number",
                    Description = "Total days requested on the leave application.",
                    Example = "RequestedDays <= 5 || HasDecisionNote == true",
                },
                new RuleVariableDto
                {
                    Name = nameof(LeaveApprovalInput.LeaveType),
                    Type = "string",
                    Description = "Leave type being reviewed (\"Annual\", \"Sick\", \"Remote\", \"Parental\", \"Unpaid\").",
                    Example = "LeaveType != \"Unpaid\" || HasDecisionNote == true",
                },
                new RuleVariableDto
                {
                    Name = nameof(LeaveApprovalInput.AnnualLeaveBalance),
                    Type = "number",
                    Description = "Employee's remaining annual leave days.",
                    Example = "AnnualLeaveBalance >= 0",
                },
                new RuleVariableDto
                {
                    Name = nameof(LeaveApprovalInput.SickLeaveBalance),
                    Type = "number",
                    Description = "Employee's remaining sick leave days.",
                    Example = "SickLeaveBalance >= 0",
                },
                new RuleVariableDto
                {
                    Name = nameof(LeaveApprovalInput.DepartmentCode),
                    Type = "string",
                    Description = "Employee department code.",
                    Example = "DepartmentCode == \"ENG\"",
                },
                new RuleVariableDto
                {
                    Name = nameof(LeaveApprovalInput.ReviewerName),
                    Type = "string",
                    Description = "Display name of the signed-in reviewer making the decision.",
                    Example = "ReviewerName != \"\"",
                },
                new RuleVariableDto
                {
                    Name = nameof(LeaveApprovalInput.HasDecisionNote),
                    Type = "boolean",
                    Description = "True when the reviewer provided a decision explanation note.",
                    Example = "HasDecisionNote == true",
                },
            ],
        },
    ];

    public static readonly string DefaultWorkflowJson = """
        [
          {
            "WorkflowName": "PayrollDeductions",
            "Rules": [
              {
                "RuleName": "IncomeTaxRate",
                "SuccessEvent": "Tiered income tax rate evaluated",
                "ErrorMessage": "Monthly gross pay must be greater than zero.",
                "RuleExpressionType": "LambdaExpression",
                "Expression": "MonthlyGross > 0",
                "Actions": {
                  "OnSuccess": {
                    "Name": "OutputExpression",
                    "Context": {
                      "Expression": "MonthlyGross >= 15000 ? 22 : (MonthlyGross >= 9000 ? 18 : 14)"
                    }
                  }
                }
              },
              {
                "RuleName": "BenefitDeductionRate",
                "SuccessEvent": "Standard benefits and PF contribution applied",
                "ErrorMessage": "Monthly gross pay must be greater than zero.",
                "RuleExpressionType": "LambdaExpression",
                "Expression": "MonthlyGross > 0",
                "Actions": {
                  "OnSuccess": {
                    "Name": "OutputExpression",
                    "Context": {
                      "Expression": "6"
                    }
                  }
                }
              }
            ]
          },
          {
            "WorkflowName": "LeaveEntitlements",
            "Rules": [
              {
                "RuleName": "AnnualLeaveQuota",
                "SuccessEvent": "Annual leave entitlement determined",
                "ErrorMessage": "Employee must be active to accrue annual leave.",
                "RuleExpressionType": "LambdaExpression",
                "Expression": "IsActive == true",
                "Actions": {
                  "OnSuccess": {
                    "Name": "OutputExpression",
                    "Context": {
                      "Expression": "TenureYears >= 3 ? 25 : 20"
                    }
                  }
                }
              },
              {
                "RuleName": "SickLeaveQuota",
                "SuccessEvent": "Sick leave entitlement determined",
                "ErrorMessage": "Employee must be active to accrue sick leave.",
                "RuleExpressionType": "LambdaExpression",
                "Expression": "IsActive == true",
                "Actions": {
                  "OnSuccess": {
                    "Name": "OutputExpression",
                    "Context": {
                      "Expression": "10"
                    }
                  }
                }
              },
              {
                "RuleName": "MaxConsecutiveLeaveDays",
                "SuccessEvent": "Requested leave duration is within policy limit",
                "ErrorMessage": "Single leave requests cannot exceed 15 days without executive approval.",
                "RuleExpressionType": "LambdaExpression",
                "Expression": "RequestedDays <= 15"
              }
            ]
          },
          {
            "WorkflowName": "EmployeeOnboarding",
            "Rules": [
              {
                "RuleName": "MinimumCompensationFloor",
                "SuccessEvent": "Compensation meets baseline organization policy",
                "ErrorMessage": "Annual base salary must be at least $20,000.",
                "RuleExpressionType": "LambdaExpression",
                "Expression": "BaseSalary >= 20000"
              }
            ]
          },
          {
            "WorkflowName": "LeaveApproval",
            "Rules": [
              {
                "RuleName": "LongLeaveDecisionNote",
                "SuccessEvent": "Approval meets documentation requirements",
                "ErrorMessage": "Approving a leave request longer than 5 days requires a decision note.",
                "RuleExpressionType": "LambdaExpression",
                "Expression": "Approve == false || RequestedDays <= 5 || HasDecisionNote == true"
              }
            ]
          }
        ]
        """;

    public static Workflow[] ParseWorkflowsOrDefault(string? workflowJson)
    {
        var source = string.IsNullOrWhiteSpace(workflowJson) ? DefaultWorkflowJson : workflowJson;
        Workflow[]? workflows;
        try
        {
            workflows = JsonSerializer.Deserialize<Workflow[]>(source, JsonOptions);
        }
        catch (JsonException ex)
        {
            throw new BusinessRuleException($"Invalid policy rule JSON: {ex.Message}");
        }

        if (workflows is null || workflows.Length == 0)
        {
            throw new BusinessRuleException("Policy rules workflow JSON must define at least one workflow.");
        }

        return workflows;
    }

    public static string NormalizeAndValidateWorkflowJson(string? workflowJson)
    {
        var workflows = ParseWorkflowsOrDefault(workflowJson);
        return JsonSerializer.Serialize(workflows, JsonOptions);
    }

    public static async Task ValidateWorkflowsAsync(string workflowJson)
    {
        var workflows = ParseWorkflowsOrDefault(workflowJson);
        var engine = new global::RulesEngine.RulesEngine(workflows);

        if (workflows.Any(w => w.WorkflowName == "PayrollDeductions"))
        {
            var samplePayroll = new PayrollRuleInput(120000m, 10000m, "ENG", "Remote", 1);
            var payrollResults = await engine.ExecuteAllRulesAsync("PayrollDeductions", samplePayroll);
            EnsureNoCompilerErrors(payrollResults);
        }

        if (workflows.Any(w => w.WorkflowName == "LeaveEntitlements"))
        {
            var sampleLeave = new LeaveRuleInput("Engineer", "ENG", 1, true, "Annual", 3);
            var leaveResults = await engine.ExecuteAllRulesAsync("LeaveEntitlements", sampleLeave);
            EnsureNoCompilerErrors(leaveResults);
        }

        if (workflows.Any(w => w.WorkflowName == "EmployeeOnboarding"))
        {
            var sampleEmp = new EmployeeLifecycleInput(120000m, "Engineer", "ENG", "Remote", 1, "Onboarding", true);
            var empResults = await engine.ExecuteAllRulesAsync("EmployeeOnboarding", sampleEmp);
            EnsureNoCompilerErrors(empResults);
        }

        if (workflows.Any(w => w.WorkflowName == "LeaveApproval"))
        {
            var sampleApproval = new LeaveApprovalInput("Annual", 3, 20, 10, "ENG", "Engineer", true, "Maya Patel", true);
            var approvalResults = await engine.ExecuteAllRulesAsync("LeaveApproval", sampleApproval);
            EnsureNoCompilerErrors(approvalResults);
        }
    }

    public static async Task<PayrollRatesResult> EvaluatePayrollRatesAsync(string? workflowJson, PayrollRuleInput input)
    {
        var workflows = ParseWorkflowsOrDefault(workflowJson);
        if (!workflows.Any(w => w.WorkflowName == "PayrollDeductions"))
        {
            return new PayrollRatesResult(18m, 6m);
        }

        var engine = new global::RulesEngine.RulesEngine(workflows);
        var results = await engine.ExecuteAllRulesAsync("PayrollDeductions", input);

        EnsureAllGuardRulesPassed(results);

        var taxRate = ExtractDecimalOutput(results, "IncomeTaxRate", 18m);
        var benefitRate = ExtractDecimalOutput(results, "BenefitDeductionRate", 6m);
        return new PayrollRatesResult(decimal.Round(taxRate, 2), decimal.Round(benefitRate, 2));
    }

    public static async Task<LeaveEntitlementResult> EvaluateLeaveEntitlementsAsync(string? workflowJson, LeaveRuleInput input)
    {
        var workflows = ParseWorkflowsOrDefault(workflowJson);
        if (!workflows.Any(w => w.WorkflowName == "LeaveEntitlements"))
        {
            return new LeaveEntitlementResult(20, 10, true, null);
        }

        var engine = new global::RulesEngine.RulesEngine(workflows);
        var results = await engine.ExecuteAllRulesAsync("LeaveEntitlements", input);

        var annualQuota = (int)Math.Round(ExtractDecimalOutput(results, "AnnualLeaveQuota", 20m));
        var sickQuota = (int)Math.Round(ExtractDecimalOutput(results, "SickLeaveQuota", 10m));

        var failedGuard = results.FirstOrDefault(r =>
            r.Rule.Enabled &&
            r.Rule.Actions?.OnSuccess is null &&
            !r.IsSuccess);

        var allowed = failedGuard is null;
        var error = failedGuard is null
            ? null
            : (failedGuard.Rule.ErrorMessage ?? failedGuard.ExceptionMessage ?? "Leave request violates organization policy.");

        return new LeaveEntitlementResult(Math.Max(0, annualQuota), Math.Max(0, sickQuota), allowed, error);
    }

    public static async Task<PolicyGuardOutcome> EvaluateEmployeePolicyAsync(string? workflowJson, EmployeeLifecycleInput input)
    {
        var workflows = ParseWorkflowsOrDefault(workflowJson);
        if (!workflows.Any(w => w.WorkflowName == "EmployeeOnboarding"))
        {
            return new PolicyGuardOutcome(true, null);
        }

        var engine = new global::RulesEngine.RulesEngine(workflows);
        var results = await engine.ExecuteAllRulesAsync("EmployeeOnboarding", input);
        var failed = results.FirstOrDefault(r => r.Rule.Enabled && r.Rule.Actions?.OnSuccess is null && !r.IsSuccess);
        return failed is null
            ? new PolicyGuardOutcome(true, null)
            : new PolicyGuardOutcome(false, failed.Rule.ErrorMessage ?? failed.ExceptionMessage ?? "Employee violates onboarding policy.");
    }

    public static async Task<PolicyGuardOutcome> EvaluateLeaveApprovalPolicyAsync(string? workflowJson, LeaveApprovalInput input)
    {
        var workflows = ParseWorkflowsOrDefault(workflowJson);
        if (!workflows.Any(w => w.WorkflowName == "LeaveApproval"))
        {
            return new PolicyGuardOutcome(true, null);
        }

        var engine = new global::RulesEngine.RulesEngine(workflows);
        var results = await engine.ExecuteAllRulesAsync("LeaveApproval", input);
        var failed = results.FirstOrDefault(r => r.Rule.Enabled && r.Rule.Actions?.OnSuccess is null && !r.IsSuccess);
        return failed is null
            ? new PolicyGuardOutcome(true, null)
            : new PolicyGuardOutcome(false, failed.Rule.ErrorMessage ?? failed.ExceptionMessage ?? "Leave decision violates approval policy.");
    }

    public static async Task<IReadOnlyList<RuleValidationResultDto>> ValidateDetailedAsync(string? workflowJson)
    {
        var workflows = ParseWorkflowsOrDefault(workflowJson);
        var results = new List<RuleValidationResultDto>();

        var samplePayroll = new PayrollRuleInput(120000m, 10000m, "ENG", "Remote", 2);
        var sampleLeave = new LeaveRuleInput("Engineer", "ENG", 2, true, "Annual", 3);
        var sampleEmp = new EmployeeLifecycleInput(120000m, "Engineer", "ENG", "Remote", 2, "Onboarding", true);
        var sampleApproval = new LeaveApprovalInput("Annual", 3, 20, 10, "ENG", "Engineer", true, "Maya Patel", true);

        foreach (var wf in workflows)
        {
            global::RulesEngine.RulesEngine? singleEngine = null;
            try
            {
                singleEngine = new global::RulesEngine.RulesEngine([wf]);
            }
            catch (Exception ex)
            {
                foreach (var rule in wf.Rules ?? [])
                {
                    results.Add(new RuleValidationResultDto
                    {
                        WorkflowName = wf.WorkflowName,
                        RuleName = rule.RuleName,
                        IsValid = false,
                        ConditionMatched = false,
                        ErrorMessage = ex.Message,
                    });
                }
                continue;
            }

            object sampleInput = wf.WorkflowName switch
            {
                "PayrollDeductions" => samplePayroll,
                "LeaveEntitlements" => sampleLeave,
                "EmployeeOnboarding" => sampleEmp,
                "LeaveApproval" => sampleApproval,
                _ => samplePayroll,
            };

            List<RuleResultTree> evalResults;
            try
            {
                evalResults = await singleEngine.ExecuteAllRulesAsync(wf.WorkflowName, sampleInput);
            }
            catch (Exception ex)
            {
                foreach (var rule in wf.Rules ?? [])
                {
                    results.Add(new RuleValidationResultDto
                    {
                        WorkflowName = wf.WorkflowName,
                        RuleName = rule.RuleName,
                        IsValid = false,
                        ConditionMatched = false,
                        ErrorMessage = ex.Message,
                    });
                }
                continue;
            }

            foreach (var r in evalResults)
            {
                var err = !string.IsNullOrWhiteSpace(r.ExceptionMessage)
                    ? r.ExceptionMessage
                    : r.ActionResult?.Exception?.Message;

                results.Add(new RuleValidationResultDto
                {
                    WorkflowName = wf.WorkflowName,
                    RuleName = r.Rule.RuleName,
                    IsValid = string.IsNullOrWhiteSpace(err),
                    ConditionMatched = r.IsSuccess,
                    SampleOutput = r.ActionResult?.Output?.ToString(),
                    ErrorMessage = err,
                });
            }
        }

        return results;
    }

    public static async Task<IReadOnlyList<RuleEvaluationTraceDto>> SimulateAllAsync(
        string? workflowJson,
        PayrollRuleInput payrollInput,
        LeaveRuleInput leaveInput,
        EmployeeLifecycleInput? employeeInput = null,
        LeaveApprovalInput? approvalInput = null)
    {
        var workflows = ParseWorkflowsOrDefault(workflowJson);
        var engine = new global::RulesEngine.RulesEngine(workflows);
        var traces = new List<RuleEvaluationTraceDto>();

        if (workflows.Any(w => w.WorkflowName == "PayrollDeductions"))
        {
            var results = await engine.ExecuteAllRulesAsync("PayrollDeductions", payrollInput);
            traces.AddRange(ToTraceDtos("PayrollDeductions", results));
        }

        if (workflows.Any(w => w.WorkflowName == "LeaveEntitlements"))
        {
            var results = await engine.ExecuteAllRulesAsync("LeaveEntitlements", leaveInput);
            traces.AddRange(ToTraceDtos("LeaveEntitlements", results));
        }

        if (workflows.Any(w => w.WorkflowName == "EmployeeOnboarding"))
        {
            var input = employeeInput ?? new EmployeeLifecycleInput(
                payrollInput.BaseSalary,
                leaveInput.Role,
                payrollInput.DepartmentCode,
                payrollInput.Location,
                payrollInput.TenureYears,
                "Onboarding",
                true);
            var results = await engine.ExecuteAllRulesAsync("EmployeeOnboarding", input);
            traces.AddRange(ToTraceDtos("EmployeeOnboarding", results));
        }

        if (workflows.Any(w => w.WorkflowName == "LeaveApproval"))
        {
            var input = approvalInput ?? new LeaveApprovalInput(
                leaveInput.LeaveType,
                leaveInput.RequestedDays,
                20,
                10,
                leaveInput.DepartmentCode,
                leaveInput.Role,
                true,
                "HR Reviewer",
                true);
            var results = await engine.ExecuteAllRulesAsync("LeaveApproval", input);
            traces.AddRange(ToTraceDtos("LeaveApproval", results));
        }

        return traces;
    }

    private static void EnsureAllGuardRulesPassed(IEnumerable<RuleResultTree> results)
    {
        var failed = results.FirstOrDefault(r =>
            r.Rule.Enabled &&
            r.Rule.Actions?.OnSuccess is null &&
            !r.IsSuccess);

        if (failed is not null)
        {
            throw new BusinessRuleException(
                failed.Rule.ErrorMessage ?? failed.ExceptionMessage ?? $"Rule '{failed.Rule.RuleName}' blocked this operation.");
        }
    }

    private static IEnumerable<RuleEvaluationTraceDto> ToTraceDtos(string workflowName, IEnumerable<RuleResultTree> results)
    {
        foreach (var r in results)
        {
            string? outputExpr = null;
            if (r.Rule.Actions?.OnSuccess?.Context is { } ctx &&
                ctx.TryGetValue("Expression", out var exprObj))
            {
                outputExpr = exprObj?.ToString();
            }

            yield return new RuleEvaluationTraceDto
            {
                WorkflowName = workflowName,
                RuleName = r.Rule.RuleName,
                Expression = r.Rule.Expression,
                OutputExpression = outputExpr,
                IsSuccess = r.IsSuccess,
                Output = r.ActionResult?.Output?.ToString(),
                Message = r.IsSuccess
                    ? r.Rule.SuccessEvent
                    : (r.ExceptionMessage ?? r.Rule.ErrorMessage),
            };
        }
    }

    private static decimal ExtractDecimalOutput(IEnumerable<RuleResultTree> results, string ruleName, decimal fallback)
    {
        var match = results.FirstOrDefault(r => r.Rule.RuleName == ruleName);
        if (match is null || !match.Rule.Enabled || !match.IsSuccess || match.ActionResult?.Output is null)
        {
            return fallback;
        }

        try
        {
            return Convert.ToDecimal(match.ActionResult.Output);
        }
        catch
        {
            return fallback;
        }
    }

    private static void EnsureNoCompilerErrors(IEnumerable<RuleResultTree> results)
    {
        foreach (var r in results)
        {
            if (!string.IsNullOrWhiteSpace(r.ExceptionMessage))
            {
                throw new BusinessRuleException($"Rule '{r.Rule.RuleName}' failed to compile or execute: {r.ExceptionMessage}");
            }
            if (r.ActionResult?.Exception is { } actionEx)
            {
                throw new BusinessRuleException($"Rule '{r.Rule.RuleName}' output expression failed: {actionEx.Message}");
            }
        }
    }
}

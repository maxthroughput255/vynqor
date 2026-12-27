using Hrms.Api.Security;
using Hrms.Application.Abstractions.CQRS;
using Hrms.Application.Features.Workspace;
using Microsoft.AspNetCore.Mvc;

namespace Hrms.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[RequirePermission]
public sealed class WorkspaceController(ISender sender) : ControllerBase
{
    [HttpGet("context")]
    [ProducesResponseType(typeof(WorkspaceContextDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetContext(CancellationToken ct)
    {
        var context = await sender.QueryAsync(new GetWorkspaceContextQuery(), ct);
        return Ok(context);
    }

    [HttpPut("policy")]
    [RequirePermission("policy.manage")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> UpdatePolicy([FromBody] UpdateOrganizationPolicyCommand command, CancellationToken ct)
    {
        var before = await sender.QueryAsync(new GetWorkspaceContextQuery(), ct);
        await sender.SendAsync(command, ct);
        await this.RecordAuditAsync(
            sender,
            "Policy",
            "WorkspacePolicyUpdated",
            "OrganizationPolicy",
            before.OrganizationName,
            command.OrganizationName,
            $"Updated workspace policy rules and settings for '{command.OrganizationName}' ({command.FiscalYearLabel}).",
            "Critical",
            new { before.OrganizationName, before.FiscalYearLabel, before.RulesWorkflowJson },
            new { command.OrganizationName, command.FiscalYearLabel, command.RulesWorkflowJson },
            ct);
        return NoContent();
    }

    [HttpPost("policy/evaluate")]
    [RequirePermission("policy.manage")]
    [ProducesResponseType(typeof(IReadOnlyList<RuleEvaluationTraceDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> EvaluatePolicy([FromBody] EvaluateWorkspaceRulesQuery query, CancellationToken ct)
    {
        var results = await sender.QueryAsync(query, ct);
        return Ok(results);
    }

    [HttpPost("policy/validate")]
    [RequirePermission("policy.manage")]
    [ProducesResponseType(typeof(IReadOnlyList<RuleValidationResultDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> ValidatePolicy([FromBody] ValidateWorkspaceRulesQuery query, CancellationToken ct)
    {
        var results = await sender.QueryAsync(query, ct);
        return Ok(results);
    }
}

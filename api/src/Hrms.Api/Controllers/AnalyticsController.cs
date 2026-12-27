using Hrms.Api.Security;
using Hrms.Application.Abstractions.CQRS;
using Hrms.Application.Features.Analytics;
using Microsoft.AspNetCore.Mvc;

namespace Hrms.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[RequirePermission]
public sealed class AnalyticsController(ISender sender) : ControllerBase
{
    [HttpGet("dashboard")]
    [ProducesResponseType(typeof(HrmsDashboardSummaryDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetDashboardSummary(CancellationToken ct)
    {
        var summary = await sender.QueryAsync(new GetDashboardSummaryQuery(), ct);
        return Ok(summary);
    }

    [HttpGet("executive")]
    [RequirePermission("employees.view", "employees.manage", "payroll.view", "payroll.run")]
    [ProducesResponseType(typeof(ExecutiveAnalyticsDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetExecutiveAnalytics(CancellationToken ct)
    {
        var analytics = await sender.QueryAsync(new GetExecutiveAnalyticsQuery(), ct);
        return Ok(analytics);
    }

    [HttpGet("global-footprint")]
    [ProducesResponseType(typeof(GlobalWorkforceFootprintDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetGlobalFootprint(CancellationToken ct)
    {
        var footprint = await sender.QueryAsync(new GetGlobalFootprintQuery(), ct);
        return Ok(footprint);
    }

    [HttpPost("offboarding-impact")]
    [RequirePermission("employees.manage")]
    [ProducesResponseType(typeof(IReadOnlyList<OffboardingImpactItemDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetOffboardingImpact([FromBody] OffboardingImpactRequest body, CancellationToken ct)
    {
        var rows = await sender.QueryAsync(new GetOffboardingImpactQuery(body.EmployeeIds), ct);
        return Ok(rows);
    }

    [HttpGet("flight-risk")]
    [RequirePermission("employees.view", "employees.manage", "performance.manage", "team.manage")]
    [ProducesResponseType(typeof(FlightRiskReportDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetFlightRisk([FromQuery] string? departmentName, CancellationToken ct)
        => Ok(await sender.QueryAsync(new GetFlightRiskReportQuery(departmentName), ct));

    [HttpPost("flight-risk/interventions")]
    [RequirePermission("employees.manage", "performance.manage", "team.manage")]
    [ProducesResponseType(typeof(object), StatusCodes.Status201Created)]
    public async Task<IActionResult> CreateIntervention([FromBody] CreateInterventionRequest body, CancellationToken ct)
    {
        var currentUser = await RequirePermissionAttribute.ResolveAuthenticatedUserAsync(HttpContext);
        var id = await sender.SendAsync(
            new CreateAttritionInterventionCommand(
                body.EmployeeId,
                body.RiskScoreAtCreation,
                body.RiskTierAtCreation,
                body.ActionType,
                currentUser.DisplayName,
                body.TargetDate,
                body.Notes),
            ct);
        return CreatedAtAction(nameof(GetFlightRisk), new { id }, new { id });
    }

    [HttpPatch("flight-risk/interventions/{id:guid}")]
    [RequirePermission("employees.manage", "performance.manage", "team.manage")]
    [ProducesResponseType(typeof(object), StatusCodes.Status200OK)]
    public async Task<IActionResult> UpdateIntervention(Guid id, [FromBody] UpdateInterventionRequest body, CancellationToken ct)
    {
        var status = await sender.SendAsync(new UpdateAttritionInterventionStatusCommand(id, body.Status, body.Notes), ct);
        return Ok(new { id, status });
    }
}

public sealed record OffboardingImpactRequest(IReadOnlyList<Guid> EmployeeIds);

public sealed record CreateInterventionRequest(
    Guid EmployeeId,
    int RiskScoreAtCreation,
    string RiskTierAtCreation,
    string ActionType,
    DateOnly TargetDate,
    string Notes);

public sealed record UpdateInterventionRequest(string Status, string? Notes = null);

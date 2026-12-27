using Hrms.Api.Security;
using Hrms.Application.Abstractions.CQRS;
using Hrms.Application.Common;
using Hrms.Application.Features.Employees.Queries;
using Hrms.Application.Features.Travel;
using Microsoft.AspNetCore.Mvc;

namespace Hrms.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[RequirePermission]
public sealed class TravelController(ISender sender) : ControllerBase
{
    [HttpGet]
    [ProducesResponseType(typeof(IReadOnlyList<TravelRequestDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetAll(
        [FromQuery] Guid? employeeId = null,
        [FromQuery] string? status = null,
        [FromQuery] string? search = null,
        CancellationToken ct = default)
    {
        var currentUser = await RequirePermissionAttribute.ResolveAuthenticatedUserAsync(HttpContext);
        var canApproveAll = currentUser.Permissions.Contains("expenses.approve", StringComparer.OrdinalIgnoreCase)
            || currentUser.Permissions.Contains("payroll.run", StringComparer.OrdinalIgnoreCase)
            || currentUser.Permissions.Contains("employees.manage", StringComparer.OrdinalIgnoreCase);

        IReadOnlyList<Guid>? scopedIds = null;
        if (!canApproveAll)
        {
            if (!currentUser.EmployeeId.HasValue)
            {
                return Ok(Array.Empty<TravelRequestDto>());
            }

            if (currentUser.Permissions.Contains("team.manage", StringComparer.OrdinalIgnoreCase))
            {
                var teamIds = await sender.QueryAsync(new GetSubordinateEmployeeIdsQuery(currentUser.EmployeeId.Value), ct);
                var allowed = new List<Guid>(teamIds.Count + 1) { currentUser.EmployeeId.Value };
                allowed.AddRange(teamIds);
                scopedIds = allowed;
            }
            else
            {
                employeeId = currentUser.EmployeeId.Value;
            }
        }

        var rows = await sender.QueryAsync(
            new GetTravelRequestsQuery(employeeId, status, search, scopedIds),
            ct);
        return Ok(rows);
    }

    [HttpGet("rates")]
    [ProducesResponseType(typeof(IReadOnlyList<TravelCurrencyRateDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetRates(CancellationToken ct)
    {
        var rows = await sender.QueryAsync(new GetTravelCurrencyRatesQuery(), ct);
        return Ok(rows);
    }

    [HttpPost]
    [RequirePermission("expenses.submit", "expenses.approve", "team.manage")]
    [ProducesResponseType(typeof(object), StatusCodes.Status201Created)]
    public async Task<IActionResult> Submit([FromBody] SubmitTravelRequestDto body, CancellationToken ct)
    {
        var currentUser = await RequirePermissionAttribute.ResolveAuthenticatedUserAsync(HttpContext);
        var canSubmitForOthers = currentUser.Permissions.Contains("expenses.approve", StringComparer.OrdinalIgnoreCase)
            || currentUser.Permissions.Contains("employees.manage", StringComparer.OrdinalIgnoreCase);

        var targetEmployeeId = body.EmployeeId ?? currentUser.EmployeeId
            ?? throw new BusinessRuleException("Select an employee profile for this travel request.");

        if (!canSubmitForOthers && currentUser.EmployeeId != targetEmployeeId)
        {
            throw new ForbiddenException("You can only submit travel requests for your own employee record.");
        }

        var id = await sender.SendAsync(
            new SubmitTravelRequestCommand(
                targetEmployeeId,
                body.TripTitle,
                body.Destination,
                body.StartDate,
                body.EndDate,
                body.Currency,
                body.CustomDailyPerDiemLocal,
                body.AdvanceRequestedLocal,
                body.ProjectCode,
                body.Notes),
            ct);

        return CreatedAtAction(nameof(GetAll), new { id }, new { id });
    }

    [HttpPatch("{id:guid}/decision")]
    [RequirePermission("expenses.approve", "payroll.run", "employees.manage", "team.manage")]
    [ProducesResponseType(typeof(object), StatusCodes.Status200OK)]
    public async Task<IActionResult> Decide(Guid id, [FromBody] DecideTravelRequestDto body, CancellationToken ct)
    {
        var status = await sender.SendAsync(
            new DecideTravelRequestCommand(id, body.Status, body.ReviewerNotes),
            ct);
        return Ok(new { id, status });
    }
}

public sealed record SubmitTravelRequestDto(
    Guid? EmployeeId,
    string TripTitle,
    string Destination,
    DateOnly StartDate,
    DateOnly EndDate,
    string Currency,
    decimal? CustomDailyPerDiemLocal,
    decimal AdvanceRequestedLocal,
    string? ProjectCode,
    string? Notes);

public sealed record DecideTravelRequestDto(string Status, string? ReviewerNotes);

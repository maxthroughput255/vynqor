using Hrms.Api.Security;
using Hrms.Application.Abstractions.CQRS;
using Hrms.Application.Common;
using Hrms.Application.Features.Scheduling;
using Microsoft.AspNetCore.Mvc;

namespace Hrms.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[RequirePermission]
public sealed class ShiftsController(ISender sender) : ControllerBase
{
    [HttpGet]
    [ProducesResponseType(typeof(IReadOnlyList<ShiftAssignmentDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetShifts([FromQuery] Guid? employeeId = null, CancellationToken ct = default)
    {
        var currentUser = await RequirePermissionAttribute.ResolveAuthenticatedUserAsync(HttpContext);
        var canManageAll = currentUser.Permissions.Contains("shifts.manage", StringComparer.OrdinalIgnoreCase)
            || currentUser.Permissions.Contains("employees.manage", StringComparer.OrdinalIgnoreCase)
            || currentUser.Permissions.Contains("team.manage", StringComparer.OrdinalIgnoreCase);

        if (!canManageAll)
        {
            if (!currentUser.EmployeeId.HasValue) return Ok(Array.Empty<ShiftAssignmentDto>());
            employeeId = currentUser.EmployeeId.Value;
        }

        var rows = await sender.QueryAsync(new GetShiftsQuery(employeeId), ct);
        return Ok(rows);
    }

    [HttpPost]
    [RequirePermission("shifts.manage", "employees.manage", "team.manage")]
    [ProducesResponseType(typeof(object), StatusCodes.Status201Created)]
    public async Task<IActionResult> CreateShift([FromBody] CreateShiftRequest body, CancellationToken ct)
    {
        var id = await sender.SendAsync(
            new CreateShiftAssignmentCommand(
                body.EmployeeId,
                body.ShiftDate,
                body.ShiftType,
                body.StartTime,
                body.EndTime,
                body.WorkLocation,
                body.Notes),
            ct);
        return CreatedAtAction(nameof(GetShifts), new { id }, new { id });
    }

    [HttpGet("swaps")]
    [ProducesResponseType(typeof(IReadOnlyList<ShiftSwapRequestDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetSwaps(CancellationToken ct = default)
    {
        var currentUser = await RequirePermissionAttribute.ResolveAuthenticatedUserAsync(HttpContext);
        var canManageAll = currentUser.Permissions.Contains("shifts.manage", StringComparer.OrdinalIgnoreCase)
            || currentUser.Permissions.Contains("employees.manage", StringComparer.OrdinalIgnoreCase)
            || currentUser.Permissions.Contains("team.manage", StringComparer.OrdinalIgnoreCase);

        Guid? filterEmp = canManageAll ? null : currentUser.EmployeeId;
        if (!canManageAll && !filterEmp.HasValue) return Ok(Array.Empty<ShiftSwapRequestDto>());

        var rows = await sender.QueryAsync(new GetShiftSwapsQuery(filterEmp), ct);
        return Ok(rows);
    }

    [HttpPost("swaps")]
    [ProducesResponseType(typeof(object), StatusCodes.Status201Created)]
    public async Task<IActionResult> RequestSwap([FromBody] RequestShiftSwapBody body, CancellationToken ct)
    {
        var currentUser = await RequirePermissionAttribute.ResolveAuthenticatedUserAsync(HttpContext);
        var requesterId = currentUser.EmployeeId
            ?? throw new BusinessRuleException("Link an employee profile to request shift swaps.");

        var id = await sender.SendAsync(
            new RequestShiftSwapCommand(body.ShiftAssignmentId, requesterId, body.TargetEmployeeId, body.Reason),
            ct);
        return CreatedAtAction(nameof(GetSwaps), new { id }, new { id });
    }

    [HttpPost("swaps/{id:guid}/decide")]
    [RequirePermission("shifts.manage", "employees.manage", "team.manage")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> DecideSwap(Guid id, [FromBody] DecideShiftSwapBody body, CancellationToken ct)
    {
        await sender.SendAsync(new DecideShiftSwapCommand(id, body.Approve, body.DecisionNote), ct);
        return NoContent();
    }
}

public sealed record CreateShiftRequest(
    Guid EmployeeId,
    DateOnly ShiftDate,
    string ShiftType,
    string StartTime,
    string EndTime,
    string WorkLocation,
    string? Notes);

public sealed record RequestShiftSwapBody(Guid ShiftAssignmentId, Guid TargetEmployeeId, string Reason);

public sealed record DecideShiftSwapBody(bool Approve, string? DecisionNote);

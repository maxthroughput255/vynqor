using Hrms.Api.Security;
using Hrms.Application.Abstractions.CQRS;
using Hrms.Application.Common;
using Hrms.Application.Features.Employees.Queries;
using Hrms.Application.Features.LeaveRequests;
using Hrms.Application.Features.Notifications;
using Hrms.Domain.Enums;
using Microsoft.AspNetCore.Mvc;

namespace Hrms.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[RequirePermission]
public sealed class LeaveRequestsController(ISender sender) : ControllerBase
{
    [HttpGet]
    [ProducesResponseType(typeof(IReadOnlyList<LeaveRequestDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetAll(
        [FromQuery] LeaveStatus? status,
        [FromQuery] Guid? employeeId,
        CancellationToken ct)
    {
        var currentUser = await RequirePermissionAttribute.ResolveAuthenticatedUserAsync(HttpContext);
        var canReviewAll = currentUser.Permissions.Contains("leaves.approve", StringComparer.OrdinalIgnoreCase)
            || currentUser.Permissions.Contains("employees.manage", StringComparer.OrdinalIgnoreCase);

        IReadOnlyList<Guid>? scopedIds = null;
        if (!canReviewAll)
        {
            if (!currentUser.EmployeeId.HasValue)
            {
                return Ok(Array.Empty<LeaveRequestDto>());
            }

            var canManageTeam = currentUser.Permissions.Contains("team.manage", StringComparer.OrdinalIgnoreCase);
            var delegators = await sender.QueryAsync(
                new GetActiveDelegatorsForDelegateQuery(currentUser.EmployeeId.Value, DateOnly.FromDateTime(DateTime.UtcNow)),
                ct);
            if (canManageTeam || delegators.Count > 0)
            {
                var allowed = new HashSet<Guid> { currentUser.EmployeeId.Value };
                if (canManageTeam)
                {
                    var teamIds = await sender.QueryAsync(new GetSubordinateEmployeeIdsQuery(currentUser.EmployeeId.Value), ct);
                    foreach (var tid in teamIds) allowed.Add(tid);
                }
                foreach (var delegatorId in delegators)
                {
                    var delegatedTeam = await sender.QueryAsync(new GetSubordinateEmployeeIdsQuery(delegatorId), ct);
                    foreach (var tid in delegatedTeam) allowed.Add(tid);
                }
                scopedIds = allowed.ToList();
            }
            else
            {
                employeeId = currentUser.EmployeeId.Value;
            }
        }

        var list = await sender.QueryAsync(new GetLeaveRequestsQuery(status, employeeId, scopedIds), ct);
        return Ok(list);
    }

    [HttpPost]
    [RequirePermission("leaves.submit", "leaves.approve", "team.manage")]
    [ProducesResponseType(typeof(object), StatusCodes.Status201Created)]
    public async Task<IActionResult> Submit([FromBody] SubmitLeaveRequestCommand command, CancellationToken ct)
    {
        var currentUser = await RequirePermissionAttribute.ResolveAuthenticatedUserAsync(HttpContext);
        var canSubmitForOthers = currentUser.Permissions.Contains("leaves.approve", StringComparer.OrdinalIgnoreCase)
            || currentUser.Permissions.Contains("employees.manage", StringComparer.OrdinalIgnoreCase);

        if (!canSubmitForOthers && currentUser.EmployeeId != command.EmployeeId)
        {
            throw new ForbiddenException("You can only submit leave requests for your own employee record.");
        }

        var id = await sender.SendAsync(command, ct);
        await this.RecordAuditAsync(
            sender,
            "Leave",
            "LeaveRequested",
            "LeaveRequest",
            id.ToString(),
            $"{command.LeaveType} ({command.StartDate:yyyy-MM-dd} to {command.EndDate:yyyy-MM-dd})",
            $"Leave request submitted ({command.LeaveType}: {command.StartDate:yyyy-MM-dd} – {command.EndDate:yyyy-MM-dd}).",
            ct: ct);
        await sender.SendAsync(
            new EmitWorkflowNotificationCommand(
                "Leave Request Awaiting Approval",
                $"{currentUser.DisplayName} submitted a {command.LeaveType} request ({command.StartDate:yyyy-MM-dd} to {command.EndDate:yyyy-MM-dd}).",
                "Leave",
                "Info",
                "leaves",
                id.ToString(),
                TargetEmployeeIds: null,
                TargetPermissions: ["leaves.approve"],
                ManagerOfEmployeeIds: [command.EmployeeId],
                ExcludeUserId: currentUser.Id),
            ct);
        return CreatedAtAction(nameof(GetAll), new { id }, new { id });
    }

    [HttpPost("{id:guid}/decision")]
    [RequirePermission("leaves.approve", "team.manage")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> Decide(Guid id, [FromBody] DecideLeaveBody body, CancellationToken ct)
    {
        var currentUser = await RequirePermissionAttribute.ResolveAuthenticatedUserAsync(HttpContext);
        var canApproveAll = currentUser.Permissions.Contains("leaves.approve", StringComparer.OrdinalIgnoreCase)
            || currentUser.Permissions.Contains("employees.manage", StringComparer.OrdinalIgnoreCase);

        if (!canApproveAll)
        {
            var ownerEmployeeId = await sender.QueryAsync(new GetLeaveRequestOwnerQuery(id), ct)
                ?? throw new NotFoundException($"Leave request '{id}' was not found.");

            if (!currentUser.EmployeeId.HasValue)
            {
                throw new ForbiddenException("Your manager account is not linked to an employee profile.");
            }

            var allowedOwners = new HashSet<Guid>(
                await sender.QueryAsync(new GetSubordinateEmployeeIdsQuery(currentUser.EmployeeId.Value), ct));
            var delegators = await sender.QueryAsync(
                new GetActiveDelegatorsForDelegateQuery(currentUser.EmployeeId.Value, DateOnly.FromDateTime(DateTime.UtcNow)),
                ct);
            foreach (var delegatorId in delegators)
            {
                var delegatedTeam = await sender.QueryAsync(new GetSubordinateEmployeeIdsQuery(delegatorId), ct);
                foreach (var tid in delegatedTeam) allowedOwners.Add(tid);
            }
            if (!allowedOwners.Contains(ownerEmployeeId))
            {
                throw new ForbiddenException("Department managers can only approve leave requests for employees in their reporting chain or active delegated teams.");
            }
        }

        await sender.SendAsync(
            new DecideLeaveRequestCommand(id, body.Approve, body.ReviewerName, body.DecisionNote),
            ct);
        await this.RecordAuditAsync(
            sender,
            "Leave",
            body.Approve ? "LeaveApproved" : "LeaveDeclined",
            "LeaveRequest",
            id.ToString(),
            null,
            $"{(body.Approve ? "Approved" : "Declined")} leave request '{id}'.",
            body.Approve ? "Info" : "Warning",
            ct: ct);

        var targetEmployeeId = await sender.QueryAsync(new GetLeaveRequestOwnerQuery(id), ct);
        if (targetEmployeeId.HasValue)
        {
            await sender.SendAsync(
                new EmitWorkflowNotificationCommand(
                    body.Approve ? "Leave Request Approved" : "Leave Request Declined",
                    body.Approve
                        ? $"Your leave request was approved by {body.ReviewerName}."
                        : $"Your leave request was declined by {body.ReviewerName}.",
                    "Leave",
                    body.Approve ? "Info" : "Warning",
                    "my-workspace",
                    id.ToString(),
                    TargetEmployeeIds: [targetEmployeeId.Value],
                    ExcludeUserId: currentUser.Id),
                ct);
        }
        return NoContent();
    }

    [HttpGet("delegations")]
    [ProducesResponseType(typeof(IReadOnlyList<ApprovalDelegationDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetDelegations([FromQuery] Guid? employeeId, CancellationToken ct)
    {
        var currentUser = await RequirePermissionAttribute.ResolveAuthenticatedUserAsync(HttpContext);
        var canApproveAll = currentUser.Permissions.Contains("leaves.approve", StringComparer.OrdinalIgnoreCase)
            || currentUser.Permissions.Contains("employees.manage", StringComparer.OrdinalIgnoreCase);
        if (!canApproveAll) employeeId = currentUser.EmployeeId;
        var rows = await sender.QueryAsync(new GetApprovalDelegationsQuery(employeeId), ct);
        return Ok(rows);
    }

    [HttpPost("delegations")]
    [RequirePermission("leaves.approve", "team.manage", "employees.manage")]
    [ProducesResponseType(typeof(object), StatusCodes.Status201Created)]
    public async Task<IActionResult> CreateDelegation([FromBody] CreateDelegationBody body, CancellationToken ct)
    {
        var currentUser = await RequirePermissionAttribute.ResolveAuthenticatedUserAsync(HttpContext);
        var delegatorId = body.DelegatorEmployeeId ?? currentUser.EmployeeId
            ?? throw new BusinessRuleException("Select a delegating manager.");
        var id = await sender.SendAsync(
            new CreateApprovalDelegationCommand(delegatorId, body.DelegateEmployeeId, body.Scope, body.StartDate, body.EndDate, body.Reason),
            ct);
        return Ok(new { id });
    }

    [HttpPost("delegations/{id:guid}/revoke")]
    [RequirePermission("leaves.approve", "team.manage", "employees.manage")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> RevokeDelegation(Guid id, CancellationToken ct)
    {
        await sender.SendAsync(new RevokeApprovalDelegationCommand(id), ct);
        return NoContent();
    }

    [HttpPost("year-end-rollover")]
    [RequirePermission("leaves.approve", "employees.manage", "policy.manage")]
    [ProducesResponseType(typeof(LeaveRolloverResultDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> RunYearEndRollover([FromBody] RunLeaveRolloverBody body, CancellationToken ct)
    {
        var result = await sender.SendAsync(
            new RunLeaveYearEndRolloverCommand(body.MaxCarryForwardDays, body.BaseAnnualGrant, body.EncashExcess),
            ct);
        return Ok(result);
    }
}

public sealed record DecideLeaveBody(
    bool Approve,
    string ReviewerName,
    string? DecisionNote);

public sealed record CreateDelegationBody(
    Guid? DelegatorEmployeeId,
    Guid DelegateEmployeeId,
    string Scope,
    DateOnly StartDate,
    DateOnly EndDate,
    string? Reason);

public sealed record RunLeaveRolloverBody(
    int MaxCarryForwardDays = 10,
    int BaseAnnualGrant = 20,
    bool EncashExcess = true);

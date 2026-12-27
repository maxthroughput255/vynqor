using Hrms.Api.Security;
using Hrms.Application.Abstractions.CQRS;
using Hrms.Application.Common;
using Hrms.Application.Features.Attendance;
using Hrms.Application.Features.Employees.Queries;
using Microsoft.AspNetCore.Mvc;

namespace Hrms.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[RequirePermission]
public sealed class AttendanceController(ISender sender) : ControllerBase
{
    [HttpGet]
    [ProducesResponseType(typeof(IReadOnlyList<AttendanceLogDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetAll(
        [FromQuery] Guid? employeeId,
        [FromQuery] DateOnly? fromDate,
        CancellationToken ct)
    {
        var currentUser = await RequirePermissionAttribute.ResolveAuthenticatedUserAsync(HttpContext);
        var canViewAll = currentUser.Permissions.Contains("employees.manage", StringComparer.OrdinalIgnoreCase)
            || currentUser.Permissions.Contains("payroll.view", StringComparer.OrdinalIgnoreCase);

        IReadOnlyList<Guid>? scopedIds = null;
        if (!canViewAll)
        {
            if (!currentUser.EmployeeId.HasValue)
            {
                return Ok(Array.Empty<AttendanceLogDto>());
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

        var logs = await sender.QueryAsync(new GetAttendanceLogsQuery(employeeId, fromDate, scopedIds), ct);
        return Ok(logs);
    }

    [HttpPost("clock-in")]
    [ProducesResponseType(typeof(object), StatusCodes.Status201Created)]
    public async Task<IActionResult> ClockIn([FromBody] ClockInRequest body, CancellationToken ct)
    {
        var targetEmployeeId = await ResolveEditableEmployeeIdAsync(body.EmployeeId);
        var clientIp = HttpContext.Connection.RemoteIpAddress?.ToString() ?? "local-network";
        var geoVerified = !string.Equals(body.WorkMode, "OutsideZone", StringComparison.OrdinalIgnoreCase);
        var id = await sender.SendAsync(
            new ClockInCommand(targetEmployeeId, body.WorkMode ?? "Office", body.Notes, body.LocationLabel, clientIp, geoVerified),
            ct);
        return Ok(new { id });
    }

    [HttpPost("clock-out")]
    [ProducesResponseType(typeof(object), StatusCodes.Status200OK)]
    public async Task<IActionResult> ClockOut([FromBody] ClockOutRequest body, CancellationToken ct)
    {
        var targetEmployeeId = await ResolveEditableEmployeeIdAsync(body.EmployeeId);
        var totalHours = await sender.SendAsync(new ClockOutCommand(targetEmployeeId, body.Notes), ct);
        return Ok(new { totalHours });
    }

    [HttpPost("log")]
    [ProducesResponseType(typeof(object), StatusCodes.Status200OK)]
    public async Task<IActionResult> LogTimesheet([FromBody] LogTimesheetRequest body, CancellationToken ct)
    {
        var targetEmployeeId = await ResolveEditableEmployeeIdAsync(body.EmployeeId);
        var id = await sender.SendAsync(
            new LogTimesheetCommand(targetEmployeeId, body.WorkDate, body.TotalHours, body.WorkMode ?? "Office", body.Notes),
            ct);
        return Ok(new { id });
    }

    [HttpGet("regularizations")]
    [ProducesResponseType(typeof(IReadOnlyList<AttendanceRegularizationDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetRegularizations([FromQuery] Guid? employeeId, CancellationToken ct)
    {
        var scoped = await ResolveScopedEmployeeFilterAsync(employeeId, ct);
        if (scoped.ReturnEmpty) return Ok(Array.Empty<AttendanceRegularizationDto>());
        var rows = await sender.QueryAsync(new GetRegularizationsQuery(scoped.EmployeeId, scoped.ScopedIds), ct);
        return Ok(rows);
    }

    [HttpPost("regularizations")]
    [ProducesResponseType(typeof(object), StatusCodes.Status201Created)]
    public async Task<IActionResult> SubmitRegularization([FromBody] SubmitRegularizationRequest body, CancellationToken ct)
    {
        var targetEmployeeId = await ResolveEditableEmployeeIdAsync(body.EmployeeId);
        var id = await sender.SendAsync(
            new SubmitRegularizationCommand(
                targetEmployeeId,
                body.WorkDate,
                body.RequestType,
                body.RequestedCheckIn,
                body.RequestedCheckOut,
                body.RequestedHours,
                body.LocationLabel ?? "HQ Office",
                body.Reason),
            ct);
        return Ok(new { id });
    }

    [HttpPatch("regularizations/{id:guid}/decision")]
    [RequirePermission("leaves.approve", "team.manage", "employees.manage")]
    [ProducesResponseType(typeof(object), StatusCodes.Status200OK)]
    public async Task<IActionResult> DecideRegularization(Guid id, [FromBody] DecideAttendanceRequestBody body, CancellationToken ct)
    {
        var status = await sender.SendAsync(new DecideRegularizationCommand(id, body.Approve, body.ReviewerNotes), ct);
        return Ok(new { id, status });
    }

    [HttpGet("comp-off")]
    [ProducesResponseType(typeof(IReadOnlyList<CompOffCreditDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetCompOffCredits([FromQuery] Guid? employeeId, CancellationToken ct)
    {
        var scoped = await ResolveScopedEmployeeFilterAsync(employeeId, ct);
        if (scoped.ReturnEmpty) return Ok(Array.Empty<CompOffCreditDto>());
        var rows = await sender.QueryAsync(new GetCompOffCreditsQuery(scoped.EmployeeId, scoped.ScopedIds), ct);
        return Ok(rows);
    }

    [HttpPost("comp-off")]
    [ProducesResponseType(typeof(object), StatusCodes.Status201Created)]
    public async Task<IActionResult> SubmitCompOff([FromBody] SubmitCompOffRequest body, CancellationToken ct)
    {
        var targetEmployeeId = await ResolveEditableEmployeeIdAsync(body.EmployeeId);
        var id = await sender.SendAsync(
            new SubmitCompOffCommand(targetEmployeeId, body.WorkedDate, body.HoursWorked, body.Reason),
            ct);
        return Ok(new { id });
    }

    [HttpPatch("comp-off/{id:guid}/decision")]
    [RequirePermission("leaves.approve", "team.manage", "employees.manage")]
    [ProducesResponseType(typeof(object), StatusCodes.Status200OK)]
    public async Task<IActionResult> DecideCompOff(Guid id, [FromBody] DecideAttendanceRequestBody body, CancellationToken ct)
    {
        var status = await sender.SendAsync(new DecideCompOffCommand(id, body.Approve, body.ReviewerNotes), ct);
        return Ok(new { id, status });
    }

    [HttpGet("punches")]
    [ProducesResponseType(typeof(IReadOnlyList<AttendancePunchDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetPunches([FromQuery] Guid? employeeId, [FromQuery] DateOnly? workDate, CancellationToken ct)
    {
        var currentUser = await RequirePermissionAttribute.ResolveAuthenticatedUserAsync(HttpContext);
        var canViewAll = currentUser.Permissions.Contains("employees.manage", StringComparer.OrdinalIgnoreCase)
            || currentUser.Permissions.Contains("leaves.approve", StringComparer.OrdinalIgnoreCase);
        if (!canViewAll && !employeeId.HasValue) employeeId = currentUser.EmployeeId;
        var rows = await sender.QueryAsync(new GetAttendancePunchesQuery(employeeId, workDate), ct);
        return Ok(rows);
    }

    [HttpPost("punch")]
    [ProducesResponseType(typeof(object), StatusCodes.Status201Created)]
    public async Task<IActionResult> RecordPunch([FromBody] RecordPunchBody body, CancellationToken ct)
    {
        var targetEmployeeId = await ResolveEditableEmployeeIdAsync(body.EmployeeId);
        var clientIp = HttpContext.Connection.RemoteIpAddress?.ToString() ?? "local-network";
        var id = await sender.SendAsync(
            new RecordAttendancePunchCommand(
                targetEmployeeId,
                body.PunchType,
                body.Latitude,
                body.Longitude,
                body.GeoZoneName,
                clientIp,
                body.Source ?? "Web"),
            ct);
        return Ok(new { id });
    }

    [HttpGet("geo-zones")]
    [ProducesResponseType(typeof(IReadOnlyList<OfficeGeoZoneDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetGeoZones(CancellationToken ct)
    {
        var rows = await sender.QueryAsync(new GetOfficeGeoZonesQuery(), ct);
        return Ok(rows);
    }

    [HttpPost("geo-zones")]
    [RequirePermission("employees.manage", "departments.manage", "policy.manage")]
    [ProducesResponseType(typeof(object), StatusCodes.Status201Created)]
    public async Task<IActionResult> CreateGeoZone([FromBody] CreateGeoZoneBody body, CancellationToken ct)
    {
        var id = await sender.SendAsync(
            new CreateOfficeGeoZoneCommand(
                body.Name,
                body.City,
                body.Latitude,
                body.Longitude,
                body.RadiusMeters,
                body.AllowedIpPrefix),
            ct);
        return Ok(new { id });
    }

    private async Task<(bool ReturnEmpty, Guid? EmployeeId, IReadOnlyList<Guid>? ScopedIds)> ResolveScopedEmployeeFilterAsync(
        Guid? requestedEmployeeId,
        CancellationToken ct)
    {
        var currentUser = await RequirePermissionAttribute.ResolveAuthenticatedUserAsync(HttpContext);
        var canViewAll = currentUser.Permissions.Contains("employees.manage", StringComparer.OrdinalIgnoreCase)
            || currentUser.Permissions.Contains("leaves.approve", StringComparer.OrdinalIgnoreCase);

        if (canViewAll) return (false, requestedEmployeeId, null);
        if (!currentUser.EmployeeId.HasValue) return (true, null, null);

        if (currentUser.Permissions.Contains("team.manage", StringComparer.OrdinalIgnoreCase))
        {
            var teamIds = await sender.QueryAsync(new GetSubordinateEmployeeIdsQuery(currentUser.EmployeeId.Value), ct);
            var allowed = new List<Guid>(teamIds.Count + 1) { currentUser.EmployeeId.Value };
            allowed.AddRange(teamIds);
            return (false, requestedEmployeeId, allowed);
        }

        return (false, currentUser.EmployeeId.Value, null);
    }

    private async Task<Guid> ResolveEditableEmployeeIdAsync(Guid? requestedEmployeeId)
    {
        var currentUser = await RequirePermissionAttribute.ResolveAuthenticatedUserAsync(HttpContext);
        var canManageOthers = currentUser.Permissions.Contains("employees.manage", StringComparer.OrdinalIgnoreCase);

        if (requestedEmployeeId.HasValue)
        {
            if (!canManageOthers && currentUser.EmployeeId != requestedEmployeeId.Value)
            {
                throw new ForbiddenException("You can only record attendance for your own employee record.");
            }
            return requestedEmployeeId.Value;
        }

        return currentUser.EmployeeId
            ?? throw new BusinessRuleException("No linked employee profile found for the current user.");
    }
}

public sealed record ClockInRequest(
    Guid? EmployeeId,
    string? WorkMode = "Office",
    string? Notes = null,
    string? LocationLabel = null);

public sealed record ClockOutRequest(
    Guid? EmployeeId,
    string? Notes = null);

public sealed record LogTimesheetRequest(
    Guid? EmployeeId,
    DateOnly WorkDate,
    decimal TotalHours,
    string? WorkMode = "Office",
    string? Notes = null);

public sealed record SubmitRegularizationRequest(
    Guid? EmployeeId,
    DateOnly WorkDate,
    string RequestType,
    string RequestedCheckIn,
    string RequestedCheckOut,
    decimal RequestedHours,
    string? LocationLabel,
    string Reason);

public sealed record SubmitCompOffRequest(
    Guid? EmployeeId,
    DateOnly WorkedDate,
    decimal HoursWorked,
    string Reason);

public sealed record DecideAttendanceRequestBody(bool Approve, string? ReviewerNotes = null);

public sealed record RecordPunchBody(
    Guid? EmployeeId,
    string PunchType,
    double? Latitude = null,
    double? Longitude = null,
    string? GeoZoneName = null,
    string? Source = "Web");

public sealed record CreateGeoZoneBody(
    string Name,
    string City,
    double Latitude,
    double Longitude,
    int RadiusMeters = 500,
    string? AllowedIpPrefix = null);

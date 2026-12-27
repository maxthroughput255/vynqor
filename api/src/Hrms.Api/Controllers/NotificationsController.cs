using Hrms.Api.Security;
using Hrms.Application.Abstractions.CQRS;
using Hrms.Application.Features.Notifications;
using Microsoft.AspNetCore.Mvc;

namespace Hrms.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[RequirePermission]
public sealed class NotificationsController(ISender sender) : ControllerBase
{
    [HttpGet]
    [ProducesResponseType(typeof(NotificationFeedResponseDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetMine(
        [FromQuery] bool unreadOnly = false,
        [FromQuery] string? category = null,
        CancellationToken ct = default)
    {
        var currentUser = await RequirePermissionAttribute.ResolveAuthenticatedUserAsync(HttpContext);
        var feed = await sender.QueryAsync(new GetMyNotificationsQuery(currentUser.Id, unreadOnly, category), ct);
        return Ok(feed);
    }

    [HttpPost("{id:guid}/read")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> MarkRead(Guid id, CancellationToken ct)
    {
        var currentUser = await RequirePermissionAttribute.ResolveAuthenticatedUserAsync(HttpContext);
        await sender.SendAsync(new MarkNotificationReadCommand(currentUser.Id, id), ct);
        return NoContent();
    }

    [HttpPost("read-all")]
    [ProducesResponseType(typeof(object), StatusCodes.Status200OK)]
    public async Task<IActionResult> MarkAllRead(CancellationToken ct)
    {
        var currentUser = await RequirePermissionAttribute.ResolveAuthenticatedUserAsync(HttpContext);
        var marked = await sender.SendAsync(new MarkAllNotificationsReadCommand(currentUser.Id), ct);
        return Ok(new { marked });
    }

    [HttpDelete("{id:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> Dismiss(Guid id, CancellationToken ct)
    {
        var currentUser = await RequirePermissionAttribute.ResolveAuthenticatedUserAsync(HttpContext);
        await sender.SendAsync(new DismissNotificationCommand(currentUser.Id, id), ct);
        return NoContent();
    }

    [HttpPost("compliance-sweep")]
    [RequirePermission("employees.manage", "policy.manage")]
    [ProducesResponseType(typeof(ComplianceSweepResultDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> RunComplianceSweep(CancellationToken ct)
    {
        var result = await sender.SendAsync(new RunComplianceSweepCommand(), ct);
        await this.RecordAuditAsync(
            sender,
            "Security",
            "ManualComplianceSweep",
            "WorkspaceNotification",
            null,
            null,
            $"Triggered compliance scan: {result.AlertsGenerated} new alert(s) generated across {result.DocumentsChecked} documents and {result.LeaveRequestsChecked} pending leaves.",
            ct: ct);
        return Ok(result);
    }
}

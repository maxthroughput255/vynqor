using Hrms.Api.Security;
using Hrms.Application.Abstractions.CQRS;
using Hrms.Application.Abstractions.Realtime;
using Hrms.Application.Common;
using Hrms.Application.Features.Engagement;
using Hrms.Application.Features.Helpdesk;
using Hrms.Domain.Enums;
using Microsoft.AspNetCore.Mvc;

namespace Hrms.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[RequirePermission]
public sealed class HelpdeskController(ISender sender, IRealtimeNotifier realtime) : ControllerBase
{
    [HttpGet("tickets")]
    [ProducesResponseType(typeof(IReadOnlyList<HrTicketDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetTickets([FromQuery] Guid? employeeId = null, CancellationToken ct = default)
    {
        var currentUser = await RequirePermissionAttribute.ResolveAuthenticatedUserAsync(HttpContext);
        var canManageAll = currentUser.Permissions.Contains("helpdesk.manage", StringComparer.OrdinalIgnoreCase)
            || currentUser.Permissions.Contains("employees.manage", StringComparer.OrdinalIgnoreCase);

        if (!canManageAll)
        {
            if (!currentUser.EmployeeId.HasValue) return Ok(Array.Empty<HrTicketDto>());
            employeeId = currentUser.EmployeeId.Value;
        }

        var rows = await sender.QueryAsync(new GetHrTicketsQuery(employeeId), ct);
        return Ok(rows);
    }

    [HttpPost("tickets")]
    [ProducesResponseType(typeof(object), StatusCodes.Status201Created)]
    public async Task<IActionResult> CreateTicket([FromBody] CreateHrTicketRequest body, CancellationToken ct)
    {
        var currentUser = await RequirePermissionAttribute.ResolveAuthenticatedUserAsync(HttpContext);
        var canManageAll = currentUser.Permissions.Contains("helpdesk.manage", StringComparer.OrdinalIgnoreCase)
            || currentUser.Permissions.Contains("employees.manage", StringComparer.OrdinalIgnoreCase);

        var targetEmployeeId = body.EmployeeId ?? currentUser.EmployeeId
            ?? throw new BusinessRuleException("Select a staff profile to submit an HR ticket.");

        if (!canManageAll && currentUser.EmployeeId != targetEmployeeId)
        {
            throw new ForbiddenException("You can only submit helpdesk requests for yourself.");
        }

        if (!Enum.TryParse<TicketPriority>(body.Priority, true, out var priority))
        {
            priority = TicketPriority.Normal;
        }

        var id = await sender.SendAsync(
            new CreateHrTicketCommand(targetEmployeeId, body.Title, body.Category, priority, body.Description),
            ct);
        return CreatedAtAction(nameof(GetTickets), new { id }, new { id });
    }

    [HttpPut("tickets/{id:guid}")]
    [RequirePermission("helpdesk.manage", "employees.manage")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> UpdateTicket(Guid id, [FromBody] UpdateHrTicketRequest body, CancellationToken ct)
    {
        if (!Enum.TryParse<TicketStatus>(body.Status, true, out var status))
        {
            return BadRequest(new { detail = "Status must be Open, InProgress, Resolved, or Closed." });
        }

        await sender.SendAsync(new UpdateHrTicketCommand(id, status, body.ResolutionNote), ct);
        await realtime.PublishWorkspaceEventAsync(
            "helpdesk",
            "Helpdesk Ticket Updated",
            $"Ticket updated to {status}",
            ct);
        return NoContent();
    }

    [HttpGet("announcements")]
    [ProducesResponseType(typeof(IReadOnlyList<CompanyAnnouncementDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetAnnouncements(CancellationToken ct)
    {
        var rows = await sender.QueryAsync(new GetAnnouncementsQuery(), ct);
        return Ok(rows);
    }

    [HttpPost("announcements")]
    [RequirePermission("helpdesk.manage", "employees.manage")]
    [ProducesResponseType(typeof(object), StatusCodes.Status201Created)]
    public async Task<IActionResult> CreateAnnouncement([FromBody] CreateAnnouncementRequest body, CancellationToken ct)
    {
        var currentUser = await RequirePermissionAttribute.ResolveAuthenticatedUserAsync(HttpContext);
        var id = await sender.SendAsync(
            new CreateAnnouncementCommand(body.Title, body.Body, body.Category, body.IsPinned, currentUser.DisplayName),
            ct);
        await realtime.PublishWorkspaceEventAsync(
            "announcements",
            "New Company Announcement",
            body.Title,
            ct);
        return CreatedAtAction(nameof(GetAnnouncements), new { id }, new { id });
    }

    [HttpDelete("announcements/{id:guid}")]
    [RequirePermission("helpdesk.manage", "employees.manage")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> DeleteAnnouncement(Guid id, CancellationToken ct)
    {
        await sender.SendAsync(new DeleteAnnouncementCommand(id), ct);
        return NoContent();
    }

    [HttpGet("wiki")]
    [ProducesResponseType(typeof(IReadOnlyList<HrWikiArticleDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetWiki([FromQuery] string? search = null, [FromQuery] string? category = null, CancellationToken ct = default)
        => Ok(await sender.QueryAsync(new GetHrWikiArticlesQuery(search, category), ct));

    [HttpPost("wiki")]
    [RequirePermission("helpdesk.manage", "employees.manage")]
    [ProducesResponseType(typeof(object), StatusCodes.Status201Created)]
    public async Task<IActionResult> CreateWiki([FromBody] CreateWikiRequest body, CancellationToken ct)
    {
        var currentUser = await RequirePermissionAttribute.ResolveAuthenticatedUserAsync(HttpContext);
        var id = await sender.SendAsync(
            new CreateHrWikiArticleCommand(body.Title, body.Category, body.Summary, body.ContentBody, currentUser.DisplayName),
            ct);
        return CreatedAtAction(nameof(GetWiki), new { id }, new { id });
    }

    [HttpPost("wiki/{id:guid}/helpful")]
    [ProducesResponseType(typeof(object), StatusCodes.Status200OK)]
    public async Task<IActionResult> VoteHelpful(Guid id, CancellationToken ct)
    {
        var votes = await sender.SendAsync(new VoteWikiHelpfulCommand(id), ct);
        return Ok(new { id, helpfulVotes = votes });
    }
}

public sealed record CreateHrTicketRequest(
    Guid? EmployeeId,
    string Title,
    string Category,
    string Priority,
    string Description);

public sealed record UpdateHrTicketRequest(string Status, string? ResolutionNote);

public sealed record CreateAnnouncementRequest(string Title, string Body, string Category, bool IsPinned);

public sealed record CreateWikiRequest(string Title, string Category, string Summary, string ContentBody);

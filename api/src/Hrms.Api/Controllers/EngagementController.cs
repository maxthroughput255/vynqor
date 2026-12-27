using Hrms.Api.Security;
using Hrms.Application.Abstractions.CQRS;
using Hrms.Application.Abstractions.Realtime;
using Hrms.Application.Common;
using Hrms.Application.Features.Engagement;
using Microsoft.AspNetCore.Mvc;

namespace Hrms.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[RequirePermission]
public sealed class EngagementController(ISender sender, IRealtimeNotifier realtime) : ControllerBase
{
    [HttpGet("surveys")]
    [ProducesResponseType(typeof(IReadOnlyList<PulseSurveySummaryDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetSurveys(CancellationToken ct)
    {
        var currentUser = await RequirePermissionAttribute.ResolveAuthenticatedUserAsync(HttpContext);
        var rows = await sender.QueryAsync(new GetPulseSurveysQuery(currentUser.EmployeeId), ct);
        return Ok(rows);
    }

    [HttpPost("surveys")]
    [RequirePermission("engagement.manage", "employees.manage")]
    [ProducesResponseType(typeof(object), StatusCodes.Status201Created)]
    public async Task<IActionResult> CreateSurvey([FromBody] CreatePulseSurveyRequest body, CancellationToken ct)
    {
        var currentUser = await RequirePermissionAttribute.ResolveAuthenticatedUserAsync(HttpContext);
        var id = await sender.SendAsync(new CreatePulseSurveyCommand(body.Title, body.Question, currentUser.DisplayName), ct);
        return CreatedAtAction(nameof(GetSurveys), new { id }, new { id });
    }

    [HttpPost("surveys/{id:guid}/respond")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> SubmitResponse(Guid id, [FromBody] SubmitPulseResponseRequest body, CancellationToken ct)
    {
        var currentUser = await RequirePermissionAttribute.ResolveAuthenticatedUserAsync(HttpContext);
        var employeeId = currentUser.EmployeeId
            ?? throw new BusinessRuleException("Link an employee profile to participate in pulse surveys.");

        await sender.SendAsync(new SubmitPulseResponseCommand(id, employeeId, body.Score, body.Comment), ct);
        return NoContent();
    }

    [HttpGet("kudos")]
    [ProducesResponseType(typeof(IReadOnlyList<PeerKudoDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetKudos(CancellationToken ct)
    {
        var rows = await sender.QueryAsync(new GetPeerKudosQuery(), ct);
        return Ok(rows);
    }

    [HttpPost("kudos")]
    [ProducesResponseType(typeof(object), StatusCodes.Status201Created)]
    public async Task<IActionResult> SendKudo([FromBody] SendPeerKudoRequest body, CancellationToken ct)
    {
        var currentUser = await RequirePermissionAttribute.ResolveAuthenticatedUserAsync(HttpContext);
        var fromId = currentUser.EmployeeId
            ?? throw new BusinessRuleException("Link an employee profile to send teammate recognition.");

        var id = await sender.SendAsync(new SendPeerKudoCommand(fromId, body.ToEmployeeId, body.BadgeCategory, body.Message), ct);
        await realtime.PublishWorkspaceEventAsync(
            "notifications",
            "Peer Recognition Sent",
            $"{currentUser.DisplayName} recognized a teammate with {body.BadgeCategory}!",
            ct);
        return CreatedAtAction(nameof(GetKudos), new { id }, new { id });
    }

    [HttpGet("social-feed")]
    [ProducesResponseType(typeof(IReadOnlyList<SocialFeedItemDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetSocialFeed(CancellationToken ct)
        => Ok(await sender.QueryAsync(new GetSocialFeedQuery(), ct));

    [HttpPost("social-feed/react")]
    [ProducesResponseType(typeof(object), StatusCodes.Status200OK)]
    public async Task<IActionResult> AddSocialReaction([FromBody] SocialReactionRequest body, CancellationToken ct)
    {
        var currentUser = await RequirePermissionAttribute.ResolveAuthenticatedUserAsync(HttpContext);
        var employeeId = currentUser.EmployeeId
            ?? throw new BusinessRuleException("Link an employee profile to react to workspace updates.");
        var id = await sender.SendAsync(
            new AddSocialReactionCommand(employeeId, body.TargetType, body.TargetKey, body.ReactionType, body.CommentText),
            ct);
        return Ok(new { id });
    }
}

public sealed record CreatePulseSurveyRequest(string Title, string Question);
public sealed record SubmitPulseResponseRequest(int Score, string? Comment);
public sealed record SendPeerKudoRequest(Guid ToEmployeeId, string BadgeCategory, string Message);
public sealed record SocialReactionRequest(string TargetType, string TargetKey, string ReactionType, string? CommentText = null);

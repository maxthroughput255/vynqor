using Hrms.Api.Security;
using Hrms.Application.Abstractions.CQRS;
using Hrms.Application.Features.Webhooks;
using Microsoft.AspNetCore.Mvc;

namespace Hrms.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[RequirePermission("webhooks.manage", "policy.manage")]
public sealed class WebhooksController(ISender sender) : ControllerBase
{
    [HttpGet]
    [ProducesResponseType(typeof(IReadOnlyList<WebhookSubscriptionDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetSubscriptions(CancellationToken ct)
    {
        var rows = await sender.QueryAsync(new GetWebhookSubscriptionsQuery(), ct);
        return Ok(rows);
    }

    [HttpGet("deliveries")]
    [ProducesResponseType(typeof(IReadOnlyList<WebhookDeliveryLogDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetDeliveries([FromQuery] Guid? subscriptionId, CancellationToken ct)
    {
        var rows = await sender.QueryAsync(new GetWebhookDeliveriesQuery(subscriptionId), ct);
        return Ok(rows);
    }

    [HttpPost]
    [ProducesResponseType(typeof(CreateWebhookResultDto), StatusCodes.Status201Created)]
    public async Task<IActionResult> Create([FromBody] CreateWebhookRequest body, CancellationToken ct)
    {
        var result = await sender.SendAsync(
            new CreateWebhookSubscriptionCommand(body.Name, body.TargetUrl, body.EventType, body.SecretKey),
            ct);
        return CreatedAtAction(nameof(GetSubscriptions), new { id = result.Id }, result);
    }

    [HttpPatch("{id:guid}/status")]
    [ProducesResponseType(typeof(object), StatusCodes.Status200OK)]
    public async Task<IActionResult> ToggleStatus(Guid id, [FromBody] ToggleWebhookStatusRequest body, CancellationToken ct)
    {
        var isActive = await sender.SendAsync(new ToggleWebhookSubscriptionCommand(id, body.IsActive), ct);
        return Ok(new { id, isActive });
    }

    [HttpDelete("{id:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> Delete(Guid id, CancellationToken ct)
    {
        await sender.SendAsync(new DeleteWebhookSubscriptionCommand(id), ct);
        return NoContent();
    }

    [HttpPost("{id:guid}/test")]
    [ProducesResponseType(typeof(WebhookDeliveryLogDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> SendTest(Guid id, [FromBody] SendTestWebhookRequest? body, CancellationToken ct)
    {
        var log = await sender.SendAsync(new SendTestWebhookCommand(id, body?.EventType), ct);
        return Ok(log);
    }
}

public sealed record CreateWebhookRequest(string Name, string TargetUrl, string EventType, string? SecretKey);
public sealed record ToggleWebhookStatusRequest(bool IsActive);
public sealed record SendTestWebhookRequest(string? EventType);

using System.Security.Cryptography;
using System.Text.Json;
using Dapper;
using Hrms.Application.Abstractions.CQRS;
using Hrms.Application.Abstractions.Data;
using Hrms.Application.Abstractions.Webhooks;
using Hrms.Application.Common;
using Hrms.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace Hrms.Application.Features.Webhooks;

public sealed class WebhookSubscriptionDto
{
    public Guid Id { get; init; }
    public string Name { get; init; } = string.Empty;
    public string TargetUrl { get; init; } = string.Empty;
    public string EventType { get; init; } = string.Empty;
    public bool IsActive { get; init; }
    public string MaskedSecret { get; init; } = string.Empty;
    public DateTime? LastTriggeredAtUtc { get; init; }
    public int DeliveryCount { get; init; }
    public DateTime CreatedAtUtc { get; init; }
}

internal sealed class WebhookSubscriptionRawRow
{
    public Guid Id { get; init; }
    public string Name { get; init; } = string.Empty;
    public string TargetUrl { get; init; } = string.Empty;
    public string EventType { get; init; } = string.Empty;
    public string SecretKey { get; init; } = string.Empty;
    public bool IsActive { get; init; }
    public DateTime? LastTriggeredAtUtc { get; init; }
    public int DeliveryCount { get; init; }
    public DateTime CreatedAtUtc { get; init; }
}

public sealed class WebhookDeliveryLogDto
{
    public Guid Id { get; init; }
    public Guid SubscriptionId { get; init; }
    public string SubscriptionName { get; init; } = string.Empty;
    public string EventType { get; init; } = string.Empty;
    public string PayloadJson { get; init; } = string.Empty;
    public int? ResponseStatusCode { get; init; }
    public bool IsSuccess { get; init; }
    public string ResponseSummary { get; init; } = string.Empty;
    public DateTime DeliveredAtUtc { get; init; }
}

public sealed record CreateWebhookResultDto(Guid Id, string SecretKey);

public sealed record GetWebhookSubscriptionsQuery : IQuery<IReadOnlyList<WebhookSubscriptionDto>>;

public sealed class GetWebhookSubscriptionsQueryHandler(IDbConnectionFactory connectionFactory)
    : IQueryHandler<GetWebhookSubscriptionsQuery, IReadOnlyList<WebhookSubscriptionDto>>
{
    public async Task<IReadOnlyList<WebhookSubscriptionDto>> HandleAsync(
        GetWebhookSubscriptionsQuery query,
        CancellationToken cancellationToken = default)
    {
        using var conn = connectionFactory.CreateConnection();
        const string sql = """
            SELECT
                s.Id,
                s.Name,
                s.TargetUrl,
                s.EventType,
                s.SecretKey,
                s.IsActive,
                s.LastTriggeredAtUtc,
                COALESCE((
                    SELECT COUNT(*) FROM WebhookDeliveryLogs l WHERE l.SubscriptionId = s.Id
                ), 0) AS DeliveryCount,
                s.CreatedAtUtc
            FROM WebhookSubscriptions s
            ORDER BY s.CreatedAtUtc DESC;
            """;

        var rows = await conn.QueryAsync<WebhookSubscriptionRawRow>(
            new CommandDefinition(sql, cancellationToken: cancellationToken));

        return rows
            .Select(r => new WebhookSubscriptionDto
            {
                Id = r.Id,
                Name = r.Name,
                TargetUrl = r.TargetUrl,
                EventType = r.EventType,
                IsActive = r.IsActive,
                MaskedSecret = MaskSecret(r.SecretKey),
                LastTriggeredAtUtc = r.LastTriggeredAtUtc,
                DeliveryCount = r.DeliveryCount,
                CreatedAtUtc = r.CreatedAtUtc,
            })
            .ToList();
    }

    private static string MaskSecret(string secret)
    {
        if (string.IsNullOrEmpty(secret)) return "None";
        return secret.Length <= 8
            ? "••••"
            : $"{secret[..6]}••••{secret[^4..]}";
    }
}

public sealed record GetWebhookDeliveriesQuery(Guid? SubscriptionId = null)
    : IQuery<IReadOnlyList<WebhookDeliveryLogDto>>;

public sealed class GetWebhookDeliveriesQueryHandler(IDbConnectionFactory connectionFactory)
    : IQueryHandler<GetWebhookDeliveriesQuery, IReadOnlyList<WebhookDeliveryLogDto>>
{
    public async Task<IReadOnlyList<WebhookDeliveryLogDto>> HandleAsync(
        GetWebhookDeliveriesQuery query,
        CancellationToken cancellationToken = default)
    {
        using var conn = connectionFactory.CreateConnection();
        const string sql = """
            SELECT
                l.Id,
                l.SubscriptionId,
                s.Name AS SubscriptionName,
                l.EventType,
                l.PayloadJson,
                l.ResponseStatusCode,
                l.IsSuccess,
                l.ResponseSummary,
                l.DeliveredAtUtc
            FROM WebhookDeliveryLogs l
            INNER JOIN WebhookSubscriptions s ON s.Id = l.SubscriptionId
            WHERE (@SubscriptionId IS NULL OR l.SubscriptionId = @SubscriptionId)
            ORDER BY l.DeliveredAtUtc DESC;
            """;

        var rows = await conn.QueryAsync<WebhookDeliveryLogDto>(
            new CommandDefinition(sql, new { query.SubscriptionId }, cancellationToken: cancellationToken));
        return rows.Take(50).ToList();
    }
}

public sealed record CreateWebhookSubscriptionCommand(
    string Name,
    string TargetUrl,
    string EventType,
    string? SecretKey) : ICommand<CreateWebhookResultDto>;

public sealed class CreateWebhookSubscriptionCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<CreateWebhookSubscriptionCommand, CreateWebhookResultDto>
{
    private static readonly HashSet<string> AllowedEvents = new(StringComparer.OrdinalIgnoreCase)
    {
        "*",
        "employee.onboarded",
        "employee.offboarded",
        "payroll.disbursed",
        "leave.approved",
        "expense.approved",
        "webhook.ping",
    };

    public async Task<CreateWebhookResultDto> HandleAsync(
        CreateWebhookSubscriptionCommand cmd,
        CancellationToken cancellationToken = default)
    {
        var name = cmd.Name?.Trim() ?? string.Empty;
        if (name.Length < 2)
        {
            throw new BusinessRuleException("Webhook name must be at least 2 characters.");
        }

        var url = cmd.TargetUrl?.Trim() ?? string.Empty;
        if (!Uri.TryCreate(url, UriKind.Absolute, out var uri) ||
            (uri.Scheme != Uri.UriSchemeHttp && uri.Scheme != Uri.UriSchemeHttps))
        {
            throw new BusinessRuleException("Target URL must be a valid http:// or https:// endpoint.");
        }

        var eventType = string.IsNullOrWhiteSpace(cmd.EventType) ? "*" : cmd.EventType.Trim();
        if (!AllowedEvents.Contains(eventType))
        {
            throw new BusinessRuleException($"Unsupported webhook event type '{eventType}'.");
        }

        var secret = string.IsNullOrWhiteSpace(cmd.SecretKey)
            ? $"whsec_{RandomNumberGenerator.GetHexString(24, lowercase: true)}"
            : cmd.SecretKey.Trim();

        var sub = new WebhookSubscription
        {
            Name = name,
            TargetUrl = url,
            EventType = eventType,
            SecretKey = secret,
            IsActive = true,
        };
        db.WebhookSubscriptions.Add(sub);
        await db.SaveChangesAsync(cancellationToken);

        return new CreateWebhookResultDto(sub.Id, secret);
    }
}

public sealed record ToggleWebhookSubscriptionCommand(Guid Id, bool IsActive) : ICommand<bool>;

public sealed class ToggleWebhookSubscriptionCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<ToggleWebhookSubscriptionCommand, bool>
{
    public async Task<bool> HandleAsync(
        ToggleWebhookSubscriptionCommand cmd,
        CancellationToken cancellationToken = default)
    {
        var sub = await db.WebhookSubscriptions.FirstOrDefaultAsync(s => s.Id == cmd.Id, cancellationToken)
            ?? throw new NotFoundException($"Webhook subscription '{cmd.Id}' was not found.");

        sub.IsActive = cmd.IsActive;
        sub.UpdatedAtUtc = DateTime.UtcNow;
        await db.SaveChangesAsync(cancellationToken);
        return sub.IsActive;
    }
}

public sealed record DeleteWebhookSubscriptionCommand(Guid Id) : ICommand<bool>;

public sealed class DeleteWebhookSubscriptionCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<DeleteWebhookSubscriptionCommand, bool>
{
    public async Task<bool> HandleAsync(
        DeleteWebhookSubscriptionCommand cmd,
        CancellationToken cancellationToken = default)
    {
        var sub = await db.WebhookSubscriptions.FirstOrDefaultAsync(s => s.Id == cmd.Id, cancellationToken)
            ?? throw new NotFoundException($"Webhook subscription '{cmd.Id}' was not found.");

        db.WebhookSubscriptions.Remove(sub);
        await db.SaveChangesAsync(cancellationToken);
        return true;
    }
}

public sealed record SendTestWebhookCommand(Guid SubscriptionId, string? EventType = null)
    : ICommand<WebhookDeliveryLogDto>;

public sealed class SendTestWebhookCommandHandler(
    IHrmsWriteDbContext db,
    IWebhookDispatcher dispatcher)
    : ICommandHandler<SendTestWebhookCommand, WebhookDeliveryLogDto>
{
    public async Task<WebhookDeliveryLogDto> HandleAsync(
        SendTestWebhookCommand cmd,
        CancellationToken cancellationToken = default)
    {
        var sub = await db.WebhookSubscriptions.FirstOrDefaultAsync(s => s.Id == cmd.SubscriptionId, cancellationToken)
            ?? throw new NotFoundException($"Webhook subscription '{cmd.SubscriptionId}' was not found.");

        if (!sub.IsActive)
        {
            throw new BusinessRuleException("Enable the webhook subscription before dispatching a test event.");
        }

        var eventName = string.IsNullOrWhiteSpace(cmd.EventType)
            ? (sub.EventType == "*" ? "webhook.ping" : sub.EventType)
            : cmd.EventType.Trim();

        var deliveryId = Guid.NewGuid();
        var now = DateTime.UtcNow;
        var payloadJson = JsonSerializer.Serialize(new
        {
            id = deliveryId,
            @event = eventName,
            test = true,
            occurredAtUtc = now,
            subscription = sub.Name,
            sample = new
            {
                referenceCode = "EVT-TEST-2026",
                status = "Dispatched",
            },
        });

        var outcome = await dispatcher.DispatchAsync(
            sub.TargetUrl,
            sub.SecretKey,
            eventName,
            payloadJson,
            cancellationToken);

        var log = new WebhookDeliveryLog
        {
            Id = deliveryId,
            SubscriptionId = sub.Id,
            EventType = eventName,
            PayloadJson = payloadJson,
            ResponseStatusCode = outcome.StatusCode,
            IsSuccess = outcome.IsSuccess,
            ResponseSummary = outcome.Summary.Length > 380 ? outcome.Summary[..380] : outcome.Summary,
            DeliveredAtUtc = now,
        };
        sub.LastTriggeredAtUtc = now;
        sub.UpdatedAtUtc = now;

        db.WebhookDeliveryLogs.Add(log);
        await db.SaveChangesAsync(cancellationToken);

        return new WebhookDeliveryLogDto
        {
            Id = log.Id,
            SubscriptionId = log.SubscriptionId,
            SubscriptionName = sub.Name,
            EventType = log.EventType,
            PayloadJson = log.PayloadJson,
            ResponseStatusCode = log.ResponseStatusCode,
            IsSuccess = log.IsSuccess,
            ResponseSummary = log.ResponseSummary,
            DeliveredAtUtc = log.DeliveredAtUtc,
        };
    }
}

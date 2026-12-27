namespace Hrms.Application.Abstractions.Webhooks;

public sealed record WebhookDispatchOutcome(
    bool IsSuccess,
    int? StatusCode,
    string Summary,
    string SignatureHex);

public interface IWebhookDispatcher
{
    Task<WebhookDispatchOutcome> DispatchAsync(
        string targetUrl,
        string secretKey,
        string eventType,
        string payloadJson,
        CancellationToken cancellationToken = default);
}

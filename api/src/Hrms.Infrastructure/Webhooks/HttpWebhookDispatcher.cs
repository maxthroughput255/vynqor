using System.Security.Cryptography;
using System.Text;
using Hrms.Application.Abstractions.Webhooks;

namespace Hrms.Infrastructure.Webhooks;

public sealed class HttpWebhookDispatcher : IWebhookDispatcher
{
    private static readonly HttpClient SharedClient = new()
    {
        Timeout = TimeSpan.FromSeconds(6),
    };

    public async Task<WebhookDispatchOutcome> DispatchAsync(
        string targetUrl,
        string secretKey,
        string eventType,
        string payloadJson,
        CancellationToken cancellationToken = default)
    {
        var signatureHex = ComputeSignatureHex(secretKey, payloadJson);

        try
        {
            using var req = new HttpRequestMessage(HttpMethod.Post, targetUrl);
            req.Content = new StringContent(payloadJson, Encoding.UTF8, "application/json");
            req.Headers.Add("X-OceanHR-Event", eventType);
            req.Headers.Add("X-OceanHR-Signature", $"sha256={signatureHex}");
            req.Headers.Add("User-Agent", "OceanHR-WebhookDispatcher/1.0");

            using var resp = await SharedClient.SendAsync(req, cancellationToken);
            var code = (int)resp.StatusCode;
            var body = await resp.Content.ReadAsStringAsync(cancellationToken);
            var trimmedBody = string.IsNullOrWhiteSpace(body)
                ? resp.ReasonPhrase ?? $"HTTP {code}"
                : body.Trim();

            return new WebhookDispatchOutcome(
                resp.IsSuccessStatusCode,
                code,
                trimmedBody.Length > 240 ? trimmedBody[..240] : trimmedBody,
                signatureHex);
        }
        catch (Exception ex)
        {
            return new WebhookDispatchOutcome(
                false,
                null,
                $"Delivery failed: {ex.Message}",
                signatureHex);
        }
    }

    public static string ComputeSignatureHex(string secretKey, string payloadJson)
    {
        var keyBytes = Encoding.UTF8.GetBytes(secretKey ?? string.Empty);
        var payloadBytes = Encoding.UTF8.GetBytes(payloadJson);
        using var hmac = new HMACSHA256(keyBytes);
        return Convert.ToHexString(hmac.ComputeHash(payloadBytes)).ToLowerInvariant();
    }
}

using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using Hrms.Application.Abstractions.Security;
using Microsoft.Extensions.Configuration;

namespace Hrms.Infrastructure.Security;

public sealed class HmacAuthTokenService : IAuthTokenService
{
    private readonly byte[] _signingKey;

    public HmacAuthTokenService(IConfiguration configuration)
    {
        var configuredKey = configuration["Auth:SigningKey"];
        var rawSecret = !string.IsNullOrWhiteSpace(configuredKey)
            ? configuredKey
            : $"{Environment.MachineName}:OceanHR.LocalWorkspace.SessionSigningKey.v1";

        _signingKey = SHA256.HashData(Encoding.UTF8.GetBytes(rawSecret));
    }

    public string IssueToken(
        Guid userId,
        string username,
        string roleCode,
        DateTime expiresAtUtc,
        Guid? sessionId = null,
        int sessionVersion = 1,
        Guid? tenantId = null,
        string? tenantSlug = null,
        bool isPlatformAdmin = false)
    {
        var headerJson = """{"alg":"HS256","typ":"JWT"}""";
        var payloadJson = JsonSerializer.Serialize(new TokenPayload
        {
            Sub = userId.ToString("D"),
            Username = username,
            Role = roleCode,
            Exp = new DateTimeOffset(DateTime.SpecifyKind(expiresAtUtc, DateTimeKind.Utc)).ToUnixTimeSeconds(),
            Sid = sessionId?.ToString("D"),
            Sv = sessionVersion,
            Tid = tenantId?.ToString("D"),
            Tslug = tenantSlug,
            Padm = isPlatformAdmin,
        });

        var headerSegment = Base64UrlEncode(Encoding.UTF8.GetBytes(headerJson));
        var payloadSegment = Base64UrlEncode(Encoding.UTF8.GetBytes(payloadJson));
        var signingInput = $"{headerSegment}.{payloadSegment}";

        using var hmac = new HMACSHA256(_signingKey);
        var signature = hmac.ComputeHash(Encoding.UTF8.GetBytes(signingInput));
        return $"{signingInput}.{Base64UrlEncode(signature)}";
    }

    public AuthTokenClaims? ValidateToken(string token)
    {
        if (string.IsNullOrWhiteSpace(token)) return null;

        var parts = token.Split('.');
        if (parts.Length != 3) return null;

        try
        {
            var signingInput = $"{parts[0]}.{parts[1]}";
            var providedSig = Base64UrlDecode(parts[2]);

            using var hmac = new HMACSHA256(_signingKey);
            var expectedSig = hmac.ComputeHash(Encoding.UTF8.GetBytes(signingInput));

            if (!CryptographicOperations.FixedTimeEquals(providedSig, expectedSig))
            {
                return null;
            }

            var payloadBytes = Base64UrlDecode(parts[1]);
            var payload = JsonSerializer.Deserialize<TokenPayload>(payloadBytes);
            if (payload is null || !Guid.TryParse(payload.Sub, out var userId))
            {
                return null;
            }

            var expiresAtUtc = DateTimeOffset.FromUnixTimeSeconds(payload.Exp).UtcDateTime;
            if (expiresAtUtc <= DateTime.UtcNow)
            {
                return null;
            }

            Guid? sessionId = Guid.TryParse(payload.Sid, out var sid) ? sid : null;
            Guid? tenantId = Guid.TryParse(payload.Tid, out var tid) ? tid : null;
            var sessionVersion = payload.Sv > 0 ? payload.Sv : 1;
            return new AuthTokenClaims(
                userId,
                payload.Username,
                payload.Role,
                expiresAtUtc,
                sessionId,
                sessionVersion,
                tenantId,
                payload.Tslug,
                payload.Padm);
        }
        catch
        {
            return null;
        }
    }

    private static string Base64UrlEncode(byte[] bytes) =>
        Convert.ToBase64String(bytes)
            .TrimEnd('=')
            .Replace('+', '-')
            .Replace('/', '_');

    private static byte[] Base64UrlDecode(string segment)
    {
        var padded = segment.Replace('-', '+').Replace('_', '/');
        switch (padded.Length % 4)
        {
            case 2: padded += "=="; break;
            case 3: padded += "="; break;
        }
        return Convert.FromBase64String(padded);
    }

    private sealed class TokenPayload
    {
        public string Sub { get; init; } = string.Empty;
        public string Username { get; init; } = string.Empty;
        public string Role { get; init; } = string.Empty;
        public long Exp { get; init; }
        public string? Sid { get; init; }
        public int Sv { get; init; } = 1;
        public string? Tid { get; init; }
        public string? Tslug { get; init; }
        public bool Padm { get; init; }
    }
}

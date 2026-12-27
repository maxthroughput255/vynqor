namespace Hrms.Application.Abstractions.Security;

public sealed record AuthTokenClaims(
    Guid UserId,
    string Username,
    string RoleCode,
    DateTime ExpiresAtUtc,
    Guid? SessionId = null,
    int SessionVersion = 1,
    Guid? TenantId = null,
    string? TenantSlug = null,
    bool IsPlatformAdmin = false);

public interface IAuthTokenService
{
    string IssueToken(
        Guid userId,
        string username,
        string roleCode,
        DateTime expiresAtUtc,
        Guid? sessionId = null,
        int sessionVersion = 1,
        Guid? tenantId = null,
        string? tenantSlug = null,
        bool isPlatformAdmin = false);

    AuthTokenClaims? ValidateToken(string token);
}

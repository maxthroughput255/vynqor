using Hrms.Domain.Common;

namespace Hrms.Domain.Entities;

public class UserSession : TenantScopedEntity
{
    public Guid UserAccountId { get; set; }
    public UserAccount? UserAccount { get; set; }
    public string DeviceLabel { get; set; } = "Web Browser";
    public string IpAddress { get; set; } = "127.0.0.1";
    public DateTime ExpiresAtUtc { get; set; }
    public DateTime LastSeenAtUtc { get; set; } = DateTime.UtcNow;
    public bool IsRevoked { get; set; }
    public DateTime? RevokedAtUtc { get; set; }
}

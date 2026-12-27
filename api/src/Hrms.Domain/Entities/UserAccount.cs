using Hrms.Domain.Common;

namespace Hrms.Domain.Entities;

public class UserAccount : TenantScopedEntity
{
    public string Username { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string DisplayName { get; set; } = string.Empty;
    public string PasswordHash { get; set; } = string.Empty;
    public bool IsActive { get; set; } = true;
    public bool IsPlatformAdmin { get; set; }
    public DateTime? LastLoginAtUtc { get; set; }
    public int FailedLoginAttempts { get; set; }
    public DateTime? LockoutUntilUtc { get; set; }
    public bool TwoFactorEnabled { get; set; }
    public string? TwoFactorSecret { get; set; }
    public string? TwoFactorRecoveryCodesJson { get; set; }
    public int SessionVersion { get; set; } = 1;

    public Guid RoleId { get; set; }
    public AppRole? Role { get; set; }

    public Guid? EmployeeId { get; set; }
    public Employee? Employee { get; set; }
}

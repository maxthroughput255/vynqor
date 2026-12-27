namespace Hrms.Domain.Common;

public static class TenantConstants
{
    public static readonly Guid DefaultTenantId = new("11111111-1111-1111-1111-111111111111");
    public const string DefaultTenantSlug = "oceanslate";
    public static readonly Guid PlatformTenantId = Guid.Empty;
}

public interface ITenantScoped
{
    Guid TenantId { get; set; }
}

public abstract class BaseEntity
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;
    public DateTime? UpdatedAtUtc { get; set; }
}

public abstract class TenantScopedEntity : BaseEntity, ITenantScoped
{
    public Guid TenantId { get; set; } = TenantConstants.DefaultTenantId;
}

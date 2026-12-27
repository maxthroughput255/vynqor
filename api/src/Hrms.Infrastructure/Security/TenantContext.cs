using Hrms.Application.Abstractions.Security;
using Hrms.Domain.Common;

namespace Hrms.Infrastructure.Security;

public sealed class TenantContext : ITenantContext
{
    public Guid CurrentTenantId { get; private set; } = TenantConstants.DefaultTenantId;
    public string CurrentTenantSlug { get; private set; } = TenantConstants.DefaultTenantSlug;
    public bool IsPlatformAdmin { get; private set; }
    public bool BypassTenantFilter { get; private set; }

    public void SetTenant(Guid tenantId, string slug)
    {
        CurrentTenantId = tenantId;
        CurrentTenantSlug = string.IsNullOrWhiteSpace(slug) ? TenantConstants.DefaultTenantSlug : slug;
        IsPlatformAdmin = false;
        BypassTenantFilter = false;
    }

    public void SetPlatformAdmin()
    {
        CurrentTenantId = TenantConstants.PlatformTenantId;
        CurrentTenantSlug = "platform";
        IsPlatformAdmin = true;
        BypassTenantFilter = true;
    }

    public void SetSystemBypass()
    {
        BypassTenantFilter = true;
    }
}

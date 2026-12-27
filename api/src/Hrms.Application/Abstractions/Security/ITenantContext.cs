using Hrms.Domain.Common;

namespace Hrms.Application.Abstractions.Security;

public interface ITenantContext
{
    Guid CurrentTenantId { get; }
    string CurrentTenantSlug { get; }
    bool IsPlatformAdmin { get; }
    bool BypassTenantFilter { get; }

    void SetTenant(Guid tenantId, string slug);
    void SetPlatformAdmin();
    void SetSystemBypass();
}

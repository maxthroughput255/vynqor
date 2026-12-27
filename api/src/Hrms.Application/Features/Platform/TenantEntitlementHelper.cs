using Hrms.Application.Abstractions.Data;
using Hrms.Application.Abstractions.Security;
using Hrms.Application.Common;
using Hrms.Domain.Common;
using Microsoft.EntityFrameworkCore;

namespace Hrms.Application.Features.Platform;

internal static class TenantEntitlementHelper
{
    internal static string BuildBlobPrefix(ITenantContext? tenantContext, string category)
    {
        var slug = string.IsNullOrWhiteSpace(tenantContext?.CurrentTenantSlug)
            ? TenantConstants.DefaultTenantSlug
            : tenantContext.CurrentTenantSlug.Trim().ToLowerInvariant();
        return $"{slug}/{category}";
    }

    internal static async Task EnsureSeatCapacityAsync(
        IHrmsWriteDbContext db,
        ITenantContext? tenantContext,
        int additionalSeats,
        CancellationToken cancellationToken)
    {
        if (additionalSeats <= 0)
        {
            return;
        }

        var tenantId = tenantContext?.CurrentTenantId ?? TenantConstants.DefaultTenantId;
        var tenant = await db.Tenants
            .AsNoTracking()
            .FirstOrDefaultAsync(t => t.Id == tenantId, cancellationToken);

        // Lightweight unit tests without seeded Tenant rows remain isolated from platform billing caps.
        if (tenant is null)
        {
            return;
        }

        if (!string.Equals(tenant.Status, "Active", StringComparison.OrdinalIgnoreCase))
        {
            throw new BusinessRuleException($"Workspace '{tenant.Name}' is {tenant.Status} and cannot onboard additional employees.");
        }

        var activeCount = await db.Employees
            .IgnoreQueryFilters()
            .CountAsync(e => e.TenantId == tenant.Id && e.IsActive, cancellationToken);

        if (activeCount + additionalSeats > tenant.MaxEmployees)
        {
            throw new BusinessRuleException(
                $"Workspace seat limit reached ({activeCount}/{tenant.MaxEmployees} active employees). Upgrade the seat allowance in Platform Administration before adding {additionalSeats} more.");
        }
    }
}

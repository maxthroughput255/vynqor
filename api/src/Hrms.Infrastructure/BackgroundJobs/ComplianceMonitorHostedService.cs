using Hrms.Application.Abstractions.CQRS;
using Hrms.Application.Abstractions.Data;
using Hrms.Application.Abstractions.Security;
using Hrms.Application.Features.Notifications;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;

namespace Hrms.Infrastructure.BackgroundJobs;

public sealed class ComplianceMonitorHostedService(
    IServiceScopeFactory scopeFactory,
    ILogger<ComplianceMonitorHostedService> logger) : BackgroundService
{
    private static readonly TimeSpan SweepInterval = TimeSpan.FromHours(6);

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        try
        {
            // Give startup seeding a short window before the initial sweep
            await Task.Delay(TimeSpan.FromSeconds(15), stoppingToken);
            await RunSweepSafeAsync(stoppingToken);

            using var timer = new PeriodicTimer(SweepInterval);
            while (await timer.WaitForNextTickAsync(stoppingToken))
            {
                await RunSweepSafeAsync(stoppingToken);
            }
        }
        catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested)
        {
            // Expected shutdown
        }
    }

    private async Task RunSweepSafeAsync(CancellationToken ct)
    {
        try
        {
            using var scope = scopeFactory.CreateScope();
            var db = scope.ServiceProvider.GetRequiredService<IHrmsWriteDbContext>();
            var tenantContext = scope.ServiceProvider.GetRequiredService<ITenantContext>();
            tenantContext.SetSystemBypass();

            var activeTenants = await db.Tenants
                .Where(t => t.Status == "Active")
                .Select(t => new { t.Id, t.Slug })
                .ToListAsync(ct);

            foreach (var tenant in activeTenants)
            {
                using var tenantScope = scopeFactory.CreateScope();
                tenantScope.ServiceProvider.GetRequiredService<ITenantContext>().SetTenant(tenant.Id, tenant.Slug);
                var sender = tenantScope.ServiceProvider.GetRequiredService<ISender>();
                var result = await sender.SendAsync(new RunComplianceSweepCommand(), ct);
                if (result.AlertsGenerated > 0)
                {
                    logger.LogInformation(
                        "Compliance sweep for tenant {Slug} generated {Count} notifications.",
                        tenant.Slug,
                        result.AlertsGenerated);
                }
            }
        }
        catch (Exception ex) when (!ct.IsCancellationRequested)
        {
            logger.LogWarning(ex, "Scheduled compliance sweep skipped due to transient error.");
        }
    }
}

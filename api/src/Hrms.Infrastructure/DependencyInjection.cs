using Hrms.Application.Abstractions.Data;
using Hrms.Application.Abstractions.Security;
using Hrms.Application.Abstractions.Storage;
using Hrms.Application.Abstractions.Webhooks;
using Hrms.Infrastructure.BackgroundJobs;
using Hrms.Infrastructure.Persistence;
using Hrms.Infrastructure.Security;
using Hrms.Infrastructure.Storage;
using Hrms.Infrastructure.Webhooks;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace Hrms.Infrastructure;

public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructure(
        this IServiceCollection services,
        IConfiguration configuration)
    {
        var connectionString = configuration.GetConnectionString("HrmsSqlServer")
            ?? throw new InvalidOperationException("Connection string 'HrmsSqlServer' is not configured.");

        services.AddScoped<ITenantContext, TenantContext>();

        // EF Core Write DbContext (Commands) with SQL Server Session Context for RLS
        services.AddDbContext<HrmsWriteDbContext>((sp, options) =>
        {
            var tenantContext = sp.GetRequiredService<ITenantContext>();
            options.UseSqlServer(connectionString, sql =>
            {
                sql.MigrationsAssembly(typeof(HrmsWriteDbContext).Assembly.FullName);
                sql.EnableRetryOnFailure(maxRetryCount: 3);
            });
            options.AddInterceptors(new TenantSessionContextInterceptor(tenantContext));
        });

        services.AddScoped<IHrmsWriteDbContext>(sp => sp.GetRequiredService<HrmsWriteDbContext>());

        // Dapper Read Connection Factory (Queries) scoped to current request's TenantContext
        services.AddScoped<IDbConnectionFactory>(sp =>
            new SqlConnectionFactory(connectionString, sp.GetRequiredService<ITenantContext>()));

        // Azurite / Azure Blob Storage for employee profile photos and documents
        services.AddSingleton<IEmployeeAvatarStorage, AzuriteBlobAvatarStorage>();
        services.AddSingleton<IEmployeeDocumentStorage, AzuriteBlobDocumentStorage>();

        // Session signing & validation for authenticated users
        services.AddSingleton<IAuthTokenService, HmacAuthTokenService>();

        // Outbound webhook dispatcher
        services.AddSingleton<IWebhookDispatcher, HttpWebhookDispatcher>();

        // Scheduled background compliance monitor (document expiry, leave SLA, onboarding checks)
        services.AddHostedService<ComplianceMonitorHostedService>();

        return services;
    }
}

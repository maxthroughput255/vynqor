using System.Data;
using System.Data.Common;
using Hrms.Application.Abstractions.Security;
using Hrms.Domain.Common;
using Microsoft.EntityFrameworkCore.Diagnostics;

namespace Hrms.Infrastructure.Persistence;

public sealed class TenantSessionContextInterceptor(ITenantContext tenantContext) : DbConnectionInterceptor
{
    public override void ConnectionOpened(DbConnection connection, ConnectionEndEventData eventData)
    {
        ApplySessionContext(connection);
        base.ConnectionOpened(connection, eventData);
    }

    public override async Task ConnectionOpenedAsync(
        DbConnection connection,
        ConnectionEndEventData eventData,
        CancellationToken cancellationToken = default)
    {
        await ApplySessionContextAsync(connection, cancellationToken);
        await base.ConnectionOpenedAsync(connection, eventData, cancellationToken);
    }

    private void ApplySessionContext(DbConnection connection)
    {
        if (!connection.GetType().Name.Contains("SqlConnection", StringComparison.OrdinalIgnoreCase)) return;
        using var cmd = CreateSessionCommand(connection);
        cmd.ExecuteNonQuery();
    }

    private async Task ApplySessionContextAsync(DbConnection connection, CancellationToken ct)
    {
        if (!connection.GetType().Name.Contains("SqlConnection", StringComparison.OrdinalIgnoreCase)) return;
        await using var cmd = CreateSessionCommand(connection);
        await cmd.ExecuteNonQueryAsync(ct);
    }

    private DbCommand CreateSessionCommand(DbConnection connection)
    {
        var bypass = tenantContext.BypassTenantFilter || tenantContext.IsPlatformAdmin ? 1 : 0;
        var cmd = connection.CreateCommand();
        cmd.CommandText = """
            EXEC sys.sp_set_session_context @key = N'TenantId', @value = @TenantId;
            EXEC sys.sp_set_session_context @key = N'BypassRls', @value = @BypassRls;
            """;
        var pTenant = cmd.CreateParameter();
        pTenant.ParameterName = "@TenantId";
        pTenant.DbType = DbType.Guid;
        pTenant.Value = tenantContext.CurrentTenantId == Guid.Empty
            ? TenantConstants.DefaultTenantId
            : tenantContext.CurrentTenantId;
        cmd.Parameters.Add(pTenant);

        var pBypass = cmd.CreateParameter();
        pBypass.ParameterName = "@BypassRls";
        pBypass.DbType = DbType.Int32;
        pBypass.Value = bypass;
        cmd.Parameters.Add(pBypass);

        return cmd;
    }
}

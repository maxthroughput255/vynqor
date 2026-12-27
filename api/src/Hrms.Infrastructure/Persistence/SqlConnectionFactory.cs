using System.Data;
using Hrms.Application.Abstractions.Data;
using Hrms.Application.Abstractions.Security;
using Hrms.Domain.Common;
using Microsoft.Data.SqlClient;

namespace Hrms.Infrastructure.Persistence;

public sealed class SqlConnectionFactory(
    string connectionString,
    ITenantContext? tenantContext = null) : IDbConnectionFactory
{
    public IDbConnection CreateConnection()
    {
        var conn = new SqlConnection(connectionString);
        conn.Open();

        var bypass = tenantContext is null || tenantContext.BypassTenantFilter || tenantContext.IsPlatformAdmin ? 1 : 0;
        var tenantId = tenantContext?.CurrentTenantId ?? TenantConstants.DefaultTenantId;

        using var cmd = conn.CreateCommand();
        cmd.CommandText = """
            EXEC sys.sp_set_session_context @key = N'TenantId', @value = @TenantId;
            EXEC sys.sp_set_session_context @key = N'BypassRls', @value = @BypassRls;
            """;
        var pTenant = cmd.CreateParameter();
        pTenant.ParameterName = "@TenantId";
        pTenant.DbType = DbType.Guid;
        pTenant.Value = tenantId;
        cmd.Parameters.Add(pTenant);

        var pBypass = cmd.CreateParameter();
        pBypass.ParameterName = "@BypassRls";
        pBypass.DbType = DbType.Int32;
        pBypass.Value = bypass;
        cmd.Parameters.Add(pBypass);

        cmd.ExecuteNonQuery();
        return conn;
    }
}

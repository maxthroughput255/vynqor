using System.Text.Json.Serialization;
using Dapper;
using Hrms.Application.Abstractions.CQRS;
using Hrms.Application.Abstractions.Data;

namespace Hrms.Application.Features.Employees.Queries;

public sealed class EmployeeListItemDto
{
    public Guid Id { get; init; }
    public string EmployeeCode { get; init; } = string.Empty;
    public string FirstName { get; init; } = string.Empty;
    public string? MiddleName { get; init; }
    public string LastName { get; init; } = string.Empty;
    public string FullName { get; init; } = string.Empty;
    public string Email { get; init; } = string.Empty;
    public string Role { get; init; } = string.Empty;
    public string Location { get; init; } = string.Empty;
    public decimal BaseSalary { get; init; }
    public DateTime HireDate { get; init; }
    public string AttendanceStatus { get; init; } = string.Empty;
    public bool IsActive { get; init; }
    public string DepartmentName { get; init; } = string.Empty;
    public Guid? ManagerId { get; init; }
    public string? ManagerName { get; init; }
    public int AnnualLeaveBalance { get; init; }
    public int SickLeaveBalance { get; init; }
    [JsonIgnore]
    public string? AvatarBlobName { get; init; }
    [JsonIgnore]
    public DateTime? AvatarUpdatedAtUtc { get; init; }
    public string? AvatarUrl => string.IsNullOrWhiteSpace(AvatarBlobName)
        ? null
        : $"/api/employees/{Id}/avatar?v={(AvatarUpdatedAtUtc ?? DateTime.UnixEpoch).Ticks}";
}

public sealed record PagedResult<T>(
    IReadOnlyList<T> Items,
    int TotalCount,
    int Page,
    int PageSize);

public sealed record GetEmployeesQuery(
    string? Search = null,
    Guid? DepartmentId = null,
    bool OnlyActive = true,
    int Page = 1,
    int PageSize = 20) : IQuery<PagedResult<EmployeeListItemDto>>;

public sealed class GetEmployeesQueryHandler(IDbConnectionFactory connectionFactory)
    : IQueryHandler<GetEmployeesQuery, PagedResult<EmployeeListItemDto>>
{
    public async Task<PagedResult<EmployeeListItemDto>> HandleAsync(GetEmployeesQuery query, CancellationToken cancellationToken = default)
    {
        var page = Math.Max(1, query.Page);
        var pageSize = Math.Clamp(query.PageSize, 1, 100);
        var offset = (page - 1) * pageSize;

        var searchPattern = string.IsNullOrWhiteSpace(query.Search)
            ? null
            : $"%{query.Search.Trim()}%";

        const string sql = """
            SELECT
                e.Id,
                e.EmployeeCode,
                e.FirstName,
                e.MiddleName,
                e.LastName,
                e.FullName,
                e.Email,
                e.Role,
                e.Location,
                e.BaseSalary,
                e.HireDate,
                e.AttendanceStatus,
                e.IsActive,
                d.Name AS DepartmentName,
                e.ManagerId,
                m.FullName AS ManagerName,
                e.AnnualLeaveBalance,
                e.SickLeaveBalance,
                e.AvatarBlobName,
                e.AvatarUpdatedAtUtc
            FROM Employees e
            INNER JOIN Departments d ON d.Id = e.DepartmentId
            LEFT JOIN Employees m ON m.Id = e.ManagerId
            WHERE (@OnlyActive = 0 OR e.IsActive = 1)
              AND (@DepartmentId IS NULL OR e.DepartmentId = @DepartmentId)
              AND (@Search IS NULL OR e.FullName LIKE @Search OR e.FirstName LIKE @Search OR e.MiddleName LIKE @Search OR e.LastName LIKE @Search OR e.EmployeeCode LIKE @Search OR e.Role LIKE @Search OR d.Name LIKE @Search)
            ORDER BY e.EmployeeCode
            OFFSET @Offset ROWS FETCH NEXT @PageSize ROWS ONLY;

            SELECT COUNT(*)
            FROM Employees e
            INNER JOIN Departments d ON d.Id = e.DepartmentId
            WHERE (@OnlyActive = 0 OR e.IsActive = 1)
              AND (@DepartmentId IS NULL OR e.DepartmentId = @DepartmentId)
              AND (@Search IS NULL OR e.FullName LIKE @Search OR e.FirstName LIKE @Search OR e.MiddleName LIKE @Search OR e.LastName LIKE @Search OR e.EmployeeCode LIKE @Search OR e.Role LIKE @Search OR d.Name LIKE @Search);
            """;

        using var conn = connectionFactory.CreateConnection();
        using var multi = await conn.QueryMultipleAsync(new CommandDefinition(
            sql,
            new
            {
                OnlyActive = query.OnlyActive ? 1 : 0,
                query.DepartmentId,
                Search = searchPattern,
                Offset = offset,
                PageSize = pageSize,
            },
            cancellationToken: cancellationToken));

        var items = (await multi.ReadAsync<EmployeeListItemDto>()).AsList();
        var total = await multi.ReadSingleAsync<int>();

        return new PagedResult<EmployeeListItemDto>(items, total, page, pageSize);
    }
}

public sealed record GetEmployeeByIdQuery(Guid Id) : IQuery<EmployeeListItemDto?>;

public sealed class GetEmployeeByIdQueryHandler(IDbConnectionFactory connectionFactory)
    : IQueryHandler<GetEmployeeByIdQuery, EmployeeListItemDto?>
{
    public async Task<EmployeeListItemDto?> HandleAsync(GetEmployeeByIdQuery query, CancellationToken cancellationToken = default)
    {
        const string sql = """
            SELECT
                e.Id,
                e.EmployeeCode,
                e.FirstName,
                e.MiddleName,
                e.LastName,
                e.FullName,
                e.Email,
                e.Role,
                e.Location,
                e.BaseSalary,
                e.HireDate,
                e.AttendanceStatus,
                e.IsActive,
                d.Name AS DepartmentName,
                e.ManagerId,
                m.FullName AS ManagerName,
                e.AnnualLeaveBalance,
                e.SickLeaveBalance,
                e.AvatarBlobName,
                e.AvatarUpdatedAtUtc
            FROM Employees e
            INNER JOIN Departments d ON d.Id = e.DepartmentId
            LEFT JOIN Employees m ON m.Id = e.ManagerId
            WHERE e.Id = @Id;
            """;

        using var conn = connectionFactory.CreateConnection();
        return await conn.QuerySingleOrDefaultAsync<EmployeeListItemDto>(
            new CommandDefinition(sql, new { query.Id }, cancellationToken: cancellationToken));
    }
}

public sealed class OrgNodeDto
{
    public Guid Id { get; init; }
    public string EmployeeCode { get; init; } = string.Empty;
    public string Name { get; init; } = string.Empty;
    public string Role { get; init; } = string.Empty;
    public string Department { get; init; } = string.Empty;
    public string Location { get; init; } = string.Empty;
    public string Email { get; init; } = string.Empty;
    public string Status { get; init; } = string.Empty;
    public Guid? ManagerId { get; init; }
    public string? AvatarBlobName { get; init; }
    public DateTime? AvatarUpdatedAtUtc { get; init; }
    public string? AvatarUrl => string.IsNullOrWhiteSpace(AvatarBlobName)
        ? null
        : $"/api/employees/{Id}/avatar?v={(AvatarUpdatedAtUtc ?? DateTime.UnixEpoch).Ticks}";
    public List<OrgNodeDto> Children { get; } = [];
}

public sealed record GetOrgHierarchyQuery : IQuery<IReadOnlyList<OrgNodeDto>>;

public sealed class GetOrgHierarchyQueryHandler(IDbConnectionFactory connectionFactory)
    : IQueryHandler<GetOrgHierarchyQuery, IReadOnlyList<OrgNodeDto>>
{
    public async Task<IReadOnlyList<OrgNodeDto>> HandleAsync(GetOrgHierarchyQuery query, CancellationToken cancellationToken = default)
    {
        const string sql = """
            SELECT
                e.Id,
                e.EmployeeCode,
                e.FullName AS Name,
                e.Role,
                d.Name AS Department,
                e.Location,
                e.Email,
                e.AttendanceStatus AS Status,
                e.ManagerId,
                e.AvatarBlobName,
                e.AvatarUpdatedAtUtc
            FROM Employees e
            INNER JOIN Departments d ON d.Id = e.DepartmentId
            WHERE e.IsActive = 1
            ORDER BY e.EmployeeCode;
            """;

        using var conn = connectionFactory.CreateConnection();
        var nodes = (await conn.QueryAsync<OrgNodeDto>(
            new CommandDefinition(sql, cancellationToken: cancellationToken))).AsList();

        var lookup = nodes.ToDictionary(n => n.Id);
        var roots = new List<OrgNodeDto>();

        foreach (var node in nodes)
        {
            if (node.ManagerId.HasValue && lookup.TryGetValue(node.ManagerId.Value, out var manager))
            {
                manager.Children.Add(node);
            }
            else
            {
                roots.Add(node);
            }
        }

        return roots;
    }
}

public sealed class EmployeeManagerLinkRow
{
    public Guid Id { get; init; }
    public Guid? ManagerId { get; init; }
}

public sealed record GetSubordinateEmployeeIdsQuery(Guid ManagerEmployeeId) : IQuery<IReadOnlyList<Guid>>;

public sealed class GetSubordinateEmployeeIdsQueryHandler(IDbConnectionFactory connectionFactory)
    : IQueryHandler<GetSubordinateEmployeeIdsQuery, IReadOnlyList<Guid>>
{
    public async Task<IReadOnlyList<Guid>> HandleAsync(
        GetSubordinateEmployeeIdsQuery query,
        CancellationToken cancellationToken = default)
    {
        const string sql = """
            SELECT Id, ManagerId
            FROM Employees
            WHERE IsActive = 1;
            """;

        using var conn = connectionFactory.CreateConnection();
        var rows = (await conn.QueryAsync<EmployeeManagerLinkRow>(
            new CommandDefinition(sql, cancellationToken: cancellationToken))).AsList();

        var childrenByManager = new Dictionary<Guid, List<Guid>>();
        foreach (var row in rows)
        {
            if (!row.ManagerId.HasValue) continue;
            if (!childrenByManager.TryGetValue(row.ManagerId.Value, out var children))
            {
                children = [];
                childrenByManager[row.ManagerId.Value] = children;
            }
            children.Add(row.Id);
        }

        var result = new List<Guid>();
        var visited = new HashSet<Guid> { query.ManagerEmployeeId };
        var queue = new Queue<Guid>();
        queue.Enqueue(query.ManagerEmployeeId);

        while (queue.Count > 0)
        {
            var current = queue.Dequeue();
            if (!childrenByManager.TryGetValue(current, out var directReports)) continue;
            foreach (var reportId in directReports)
            {
                if (visited.Add(reportId))
                {
                    result.Add(reportId);
                    queue.Enqueue(reportId);
                }
            }
        }

        return result;
    }
}

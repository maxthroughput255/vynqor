using Dapper;
using Hrms.Application.Abstractions.CQRS;
using Hrms.Application.Abstractions.Data;
using Hrms.Application.Common;
using Hrms.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace Hrms.Application.Features.Projects;

public sealed class ProjectSummaryDto
{
    public Guid Id { get; init; }
    public string Code { get; init; } = string.Empty;
    public string Name { get; init; } = string.Empty;
    public string ClientName { get; init; } = string.Empty;
    public Guid DepartmentId { get; init; }
    public string DepartmentName { get; init; } = string.Empty;
    public Guid? LeadEmployeeId { get; init; }
    public string? LeadEmployeeName { get; init; }
    public string Status { get; init; } = string.Empty;
    public string Priority { get; init; } = string.Empty;
    public DateTime StartDate { get; init; }
    public DateTime? EndDate { get; init; }
    public decimal AllocatedBudget { get; init; }
    public string Description { get; init; } = string.Empty;
    public int ActiveMembersCount { get; init; }
    public int TotalAllocatedPercent { get; init; }
}

public sealed class ProjectAllocationDto
{
    public Guid Id { get; init; }
    public Guid ProjectId { get; init; }
    public string ProjectCode { get; init; } = string.Empty;
    public string ProjectName { get; init; } = string.Empty;
    public Guid EmployeeId { get; init; }
    public string EmployeeCode { get; init; } = string.Empty;
    public string EmployeeName { get; init; } = string.Empty;
    public string DepartmentName { get; init; } = string.Empty;
    public string RoleOnProject { get; init; } = string.Empty;
    public int AllocationPercent { get; init; }
    public string BillableType { get; init; } = string.Empty;
    public decimal? HourlyRate { get; init; }
    public DateTime StartDate { get; init; }
    public DateTime? EndDate { get; init; }
    public bool IsActive { get; init; }
    public string Notes { get; init; } = string.Empty;
}

public sealed class ResourcePoolMemberDto
{
    public Guid EmployeeId { get; init; }
    public string EmployeeCode { get; init; } = string.Empty;
    public string FullName { get; init; } = string.Empty;
    public string RoleTitle { get; init; } = string.Empty;
    public string DepartmentName { get; init; } = string.Empty;
    public string DepartmentCode { get; init; } = string.Empty;
    public string Location { get; init; } = string.Empty;
    public string? AvatarUrl { get; init; }
    public int AllocatedPercent { get; init; }
    public int AvailablePercent { get; init; }
    public string PoolStatus { get; init; } = "Available Bench";
    public IReadOnlyList<ProjectAllocationDto> Assignments { get; init; } = [];
}

internal sealed class ResourcePoolEmployeeRow
{
    public Guid EmployeeId { get; init; }
    public string EmployeeCode { get; init; } = string.Empty;
    public string FullName { get; init; } = string.Empty;
    public string RoleTitle { get; init; } = string.Empty;
    public string DepartmentName { get; init; } = string.Empty;
    public string DepartmentCode { get; init; } = string.Empty;
    public string Location { get; init; } = string.Empty;
    public string? AvatarBlobName { get; init; }
}

public sealed record GetProjectsQuery : IQuery<IReadOnlyList<ProjectSummaryDto>>;

public sealed class GetProjectsQueryHandler(IDbConnectionFactory connectionFactory)
    : IQueryHandler<GetProjectsQuery, IReadOnlyList<ProjectSummaryDto>>
{
    public async Task<IReadOnlyList<ProjectSummaryDto>> HandleAsync(
        GetProjectsQuery query,
        CancellationToken cancellationToken = default)
    {
        using var conn = connectionFactory.CreateConnection();
        const string sql = """
            SELECT
                p.Id,
                p.Code,
                p.Name,
                p.ClientName,
                p.DepartmentId,
                d.Name AS DepartmentName,
                p.LeadEmployeeId,
                lead.FullName AS LeadEmployeeName,
                p.Status,
                p.Priority,
                p.StartDate,
                p.EndDate,
                p.AllocatedBudget,
                p.Description,
                COALESCE((
                    SELECT COUNT(*)
                    FROM ProjectAllocations a
                    WHERE a.ProjectId = p.Id AND a.IsActive = 1
                ), 0) AS ActiveMembersCount,
                COALESCE((
                    SELECT SUM(a.AllocationPercent)
                    FROM ProjectAllocations a
                    WHERE a.ProjectId = p.Id AND a.IsActive = 1
                ), 0) AS TotalAllocatedPercent
            FROM Projects p
            INNER JOIN Departments d ON d.Id = p.DepartmentId
            LEFT JOIN Employees lead ON lead.Id = p.LeadEmployeeId
            ORDER BY p.CreatedAtUtc DESC;
            """;

        var rows = await conn.QueryAsync<ProjectSummaryDto>(
            new CommandDefinition(sql, cancellationToken: cancellationToken));
        return rows.ToList();
    }
}

public sealed record GetProjectAllocationsQuery(Guid? ProjectId = null, Guid? EmployeeId = null)
    : IQuery<IReadOnlyList<ProjectAllocationDto>>;

public sealed class GetProjectAllocationsQueryHandler(IDbConnectionFactory connectionFactory)
    : IQueryHandler<GetProjectAllocationsQuery, IReadOnlyList<ProjectAllocationDto>>
{
    public async Task<IReadOnlyList<ProjectAllocationDto>> HandleAsync(
        GetProjectAllocationsQuery query,
        CancellationToken cancellationToken = default)
    {
        using var conn = connectionFactory.CreateConnection();
        const string sql = """
            SELECT
                a.Id,
                a.ProjectId,
                p.Code AS ProjectCode,
                p.Name AS ProjectName,
                a.EmployeeId,
                e.EmployeeCode,
                e.FullName AS EmployeeName,
                d.Name AS DepartmentName,
                a.RoleOnProject,
                a.AllocationPercent,
                a.BillableType,
                a.HourlyRate,
                a.StartDate,
                a.EndDate,
                a.IsActive,
                a.Notes
            FROM ProjectAllocations a
            INNER JOIN Projects p ON p.Id = a.ProjectId
            INNER JOIN Employees e ON e.Id = a.EmployeeId
            INNER JOIN Departments d ON d.Id = e.DepartmentId
            WHERE (@ProjectId IS NULL OR a.ProjectId = @ProjectId)
              AND (@EmployeeId IS NULL OR a.EmployeeId = @EmployeeId)
            ORDER BY a.IsActive DESC, a.AllocationPercent DESC, e.FullName;
            """;

        var rows = await conn.QueryAsync<ProjectAllocationDto>(
            new CommandDefinition(sql, new { query.ProjectId, query.EmployeeId }, cancellationToken: cancellationToken));
        return rows.ToList();
    }
}

public sealed record GetResourcePoolQuery : IQuery<IReadOnlyList<ResourcePoolMemberDto>>;

public sealed class GetResourcePoolQueryHandler(IDbConnectionFactory connectionFactory)
    : IQueryHandler<GetResourcePoolQuery, IReadOnlyList<ResourcePoolMemberDto>>
{
    public async Task<IReadOnlyList<ResourcePoolMemberDto>> HandleAsync(
        GetResourcePoolQuery query,
        CancellationToken cancellationToken = default)
    {
        using var conn = connectionFactory.CreateConnection();
        const string empSql = """
            SELECT
                e.Id AS EmployeeId,
                e.EmployeeCode,
                e.FullName,
                e.Role AS RoleTitle,
                d.Name AS DepartmentName,
                d.Code AS DepartmentCode,
                e.Location,
                e.AvatarBlobName
            FROM Employees e
            INNER JOIN Departments d ON d.Id = e.DepartmentId
            WHERE e.IsActive = 1
            ORDER BY e.FullName;
            """;

        const string allocSql = """
            SELECT
                a.Id,
                a.ProjectId,
                p.Code AS ProjectCode,
                p.Name AS ProjectName,
                a.EmployeeId,
                e.EmployeeCode,
                e.FullName AS EmployeeName,
                d.Name AS DepartmentName,
                a.RoleOnProject,
                a.AllocationPercent,
                a.BillableType,
                a.HourlyRate,
                a.StartDate,
                a.EndDate,
                a.IsActive,
                a.Notes
            FROM ProjectAllocations a
            INNER JOIN Projects p ON p.Id = a.ProjectId
            INNER JOIN Employees e ON e.Id = a.EmployeeId
            INNER JOIN Departments d ON d.Id = e.DepartmentId
            WHERE a.IsActive = 1
            ORDER BY a.AllocationPercent DESC, p.Code;
            """;

        var employees = (await conn.QueryAsync<ResourcePoolEmployeeRow>(
            new CommandDefinition(empSql, cancellationToken: cancellationToken))).ToList();
        var activeAllocs = (await conn.QueryAsync<ProjectAllocationDto>(
            new CommandDefinition(allocSql, cancellationToken: cancellationToken)))
            .GroupBy(a => a.EmployeeId)
            .ToDictionary(g => g.Key, g => (IReadOnlyList<ProjectAllocationDto>)g.ToList());

        return employees
            .Select(e =>
            {
                var assignments = activeAllocs.GetValueOrDefault(e.EmployeeId, []);
                var allocated = assignments.Sum(a => a.AllocationPercent);
                var free = Math.Max(0, 100 - allocated);
                var poolStatus = allocated > 100
                    ? "Over-Allocated"
                    : allocated == 0
                        ? "Available Bench"
                        : allocated < 80
                            ? "Partially Allocated"
                            : "Fully Allocated";

                return new ResourcePoolMemberDto
                {
                    EmployeeId = e.EmployeeId,
                    EmployeeCode = e.EmployeeCode,
                    FullName = e.FullName,
                    RoleTitle = e.RoleTitle,
                    DepartmentName = e.DepartmentName,
                    DepartmentCode = e.DepartmentCode,
                    Location = e.Location,
                    AvatarUrl = string.IsNullOrWhiteSpace(e.AvatarBlobName)
                        ? null
                        : $"/api/employees/{e.EmployeeId}/avatar",
                    AllocatedPercent = allocated,
                    AvailablePercent = free,
                    PoolStatus = poolStatus,
                    Assignments = assignments,
                };
            })
            .OrderByDescending(m => m.AvailablePercent)
            .ThenBy(m => m.FullName)
            .ToList();
    }
}

public sealed record CreateProjectCommand(
    string Code,
    string Name,
    string ClientName,
    Guid DepartmentId,
    Guid? LeadEmployeeId,
    string Priority,
    DateOnly StartDate,
    DateOnly? EndDate,
    decimal AllocatedBudget,
    string? Description) : ICommand<Guid>;

public sealed class CreateProjectCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<CreateProjectCommand, Guid>
{
    public async Task<Guid> HandleAsync(CreateProjectCommand cmd, CancellationToken cancellationToken = default)
    {
        var code = cmd.Code?.Trim().ToUpperInvariant() ?? string.Empty;
        var name = cmd.Name?.Trim() ?? string.Empty;
        if (code.Length < 2 || name.Length < 2)
        {
            throw new BusinessRuleException("Project code and name are required.");
        }
        if (await db.Projects.AnyAsync(p => p.Code == code, cancellationToken))
        {
            throw new BusinessRuleException($"Project code '{code}' already exists.");
        }
        if (!await db.Departments.AnyAsync(d => d.Id == cmd.DepartmentId, cancellationToken))
        {
            throw new NotFoundException($"Department '{cmd.DepartmentId}' was not found.");
        }

        var project = new Project
        {
            Code = code,
            Name = name,
            ClientName = string.IsNullOrWhiteSpace(cmd.ClientName) ? "Internal" : cmd.ClientName.Trim(),
            DepartmentId = cmd.DepartmentId,
            LeadEmployeeId = cmd.LeadEmployeeId,
            Status = "Active",
            Priority = string.IsNullOrWhiteSpace(cmd.Priority) ? "High" : cmd.Priority.Trim(),
            StartDate = cmd.StartDate,
            EndDate = cmd.EndDate,
            AllocatedBudget = Math.Max(0m, cmd.AllocatedBudget),
            Description = cmd.Description?.Trim() ?? string.Empty,
        };
        db.Projects.Add(project);
        await db.SaveChangesAsync(cancellationToken);
        return project.Id;
    }
}

public sealed record UpdateProjectStatusCommand(Guid Id, string Status) : ICommand<string>;

public sealed class UpdateProjectStatusCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<UpdateProjectStatusCommand, string>
{
    private static readonly HashSet<string> AllowedStatuses = new(StringComparer.OrdinalIgnoreCase)
    {
        "Planned", "Active", "OnHold", "Completed"
    };

    public async Task<string> HandleAsync(UpdateProjectStatusCommand cmd, CancellationToken cancellationToken = default)
    {
        if (!AllowedStatuses.Contains(cmd.Status))
        {
            throw new BusinessRuleException($"Unsupported project status '{cmd.Status}'.");
        }
        var project = await db.Projects.FirstOrDefaultAsync(p => p.Id == cmd.Id, cancellationToken)
            ?? throw new NotFoundException($"Project '{cmd.Id}' was not found.");

        project.Status = cmd.Status;
        project.UpdatedAtUtc = DateTime.UtcNow;

        if (string.Equals(cmd.Status, "Completed", StringComparison.OrdinalIgnoreCase))
        {
            var activeAllocs = await db.ProjectAllocations
                .Where(a => a.ProjectId == project.Id && a.IsActive)
                .ToListAsync(cancellationToken);
            foreach (var a in activeAllocs)
            {
                a.IsActive = false;
                a.EndDate ??= DateOnly.FromDateTime(DateTime.UtcNow);
                a.UpdatedAtUtc = DateTime.UtcNow;
            }
        }

        await db.SaveChangesAsync(cancellationToken);
        return project.Status;
    }
}

public sealed record AssignResourceCommand(
    Guid ProjectId,
    Guid EmployeeId,
    string RoleOnProject,
    int AllocationPercent,
    string BillableType,
    decimal? HourlyRate,
    DateOnly StartDate,
    DateOnly? EndDate,
    string? Notes) : ICommand<Guid>;

public sealed class AssignResourceCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<AssignResourceCommand, Guid>
{
    public async Task<Guid> HandleAsync(AssignResourceCommand cmd, CancellationToken cancellationToken = default)
    {
        if (cmd.AllocationPercent is < 5 or > 100)
        {
            throw new BusinessRuleException("Allocation percentage must be between 5% and 100%.");
        }

        var project = await db.Projects.FirstOrDefaultAsync(p => p.Id == cmd.ProjectId, cancellationToken)
            ?? throw new NotFoundException($"Project '{cmd.ProjectId}' was not found.");
        if (string.Equals(project.Status, "Completed", StringComparison.OrdinalIgnoreCase))
        {
            throw new BusinessRuleException("Cannot allocate resources to a completed project.");
        }

        var emp = await db.Employees.FirstOrDefaultAsync(e => e.Id == cmd.EmployeeId && e.IsActive, cancellationToken)
            ?? throw new BusinessRuleException("Select an active employee from the resource pool.");

        var currentAllocated = await db.ProjectAllocations
            .Where(a => a.EmployeeId == cmd.EmployeeId && a.IsActive)
            .SumAsync(a => a.AllocationPercent, cancellationToken);

        var remaining = Math.Max(0, 100 - currentAllocated);
        if (currentAllocated + cmd.AllocationPercent > 100)
        {
            throw new BusinessRuleException(
                $"{emp.FullName} only has {remaining}% capacity available ({currentAllocated}% already committed).");
        }

        var alloc = new ProjectAllocation
        {
            ProjectId = cmd.ProjectId,
            EmployeeId = cmd.EmployeeId,
            RoleOnProject = string.IsNullOrWhiteSpace(cmd.RoleOnProject) ? emp.Role : cmd.RoleOnProject.Trim(),
            AllocationPercent = cmd.AllocationPercent,
            BillableType = string.IsNullOrWhiteSpace(cmd.BillableType) ? "Billable" : cmd.BillableType.Trim(),
            HourlyRate = cmd.HourlyRate,
            StartDate = cmd.StartDate,
            EndDate = cmd.EndDate,
            IsActive = true,
            Notes = cmd.Notes?.Trim() ?? string.Empty,
        };
        db.ProjectAllocations.Add(alloc);
        await db.SaveChangesAsync(cancellationToken);
        return alloc.Id;
    }
}

public sealed record ReleaseAllocationCommand(Guid AllocationId) : ICommand<bool>;

public sealed class ReleaseAllocationCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<ReleaseAllocationCommand, bool>
{
    public async Task<bool> HandleAsync(ReleaseAllocationCommand cmd, CancellationToken cancellationToken = default)
    {
        var alloc = await db.ProjectAllocations.FirstOrDefaultAsync(a => a.Id == cmd.AllocationId, cancellationToken)
            ?? throw new NotFoundException($"Allocation '{cmd.AllocationId}' was not found.");

        alloc.IsActive = false;
        alloc.EndDate ??= DateOnly.FromDateTime(DateTime.UtcNow);
        alloc.UpdatedAtUtc = DateTime.UtcNow;
        await db.SaveChangesAsync(cancellationToken);
        return true;
    }
}

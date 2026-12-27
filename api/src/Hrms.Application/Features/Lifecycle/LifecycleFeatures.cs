using Dapper;
using Hrms.Application.Abstractions.CQRS;
using Hrms.Application.Abstractions.Data;
using Hrms.Application.Common;
using Hrms.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace Hrms.Application.Features.Lifecycle;

public sealed class LifecycleTaskDto
{
    public Guid Id { get; init; }
    public Guid EmployeeId { get; init; }
    public string EmployeeName { get; init; } = string.Empty;
    public string EmployeeCode { get; init; } = string.Empty;
    public string DepartmentName { get; init; } = string.Empty;
    public string Title { get; init; } = string.Empty;
    public string Category { get; init; } = string.Empty;
    public int SortOrder { get; init; }
    public bool IsCompleted { get; init; }
    public DateTime? CompletedAtUtc { get; init; }
}

public sealed record GetLifecycleTasksQuery(
    Guid? EmployeeId = null,
    IReadOnlyList<Guid>? ScopedEmployeeIds = null,
    string? Category = null) : IQuery<IReadOnlyList<LifecycleTaskDto>>;

public sealed class GetLifecycleTasksQueryHandler(IDbConnectionFactory connectionFactory)
    : IQueryHandler<GetLifecycleTasksQuery, IReadOnlyList<LifecycleTaskDto>>
{
    public async Task<IReadOnlyList<LifecycleTaskDto>> HandleAsync(
        GetLifecycleTasksQuery query,
        CancellationToken cancellationToken = default)
    {
        if (query.ScopedEmployeeIds is not null && query.ScopedEmployeeIds.Count == 0)
        {
            return [];
        }

        const string sql = """
            SELECT
                t.Id,
                t.EmployeeId,
                e.FullName AS EmployeeName,
                e.EmployeeCode,
                d.Name AS DepartmentName,
                t.Title,
                t.Category,
                t.SortOrder,
                t.IsCompleted,
                t.CompletedAtUtc
            FROM OnboardingTasks t
            INNER JOIN Employees e ON e.Id = t.EmployeeId
            INNER JOIN Departments d ON d.Id = e.DepartmentId
            WHERE (@EmployeeId IS NULL OR t.EmployeeId = @EmployeeId)
              AND (@Category IS NULL OR t.Category = @Category)
            ORDER BY e.FullName, t.SortOrder, t.CreatedAtUtc;
            """;

        using var conn = connectionFactory.CreateConnection();
        var rows = (await conn.QueryAsync<LifecycleTaskDto>(
            new CommandDefinition(sql, new { query.EmployeeId, query.Category }, cancellationToken: cancellationToken))).AsList();

        if (query.ScopedEmployeeIds is not null)
        {
            var scoped = query.ScopedEmployeeIds.ToHashSet();
            rows = rows.Where(r => scoped.Contains(r.EmployeeId)).ToList();
        }

        return rows;
    }
}

public sealed record CreateLifecycleTaskCommand(
    Guid EmployeeId,
    string Title,
    string Category) : ICommand<Guid>;

public sealed class CreateLifecycleTaskCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<CreateLifecycleTaskCommand, Guid>
{
    private static readonly HashSet<string> AllowedCategories = new(StringComparer.OrdinalIgnoreCase)
    {
        "Onboarding",
        "IT",
        "Security",
        "HR",
        "Offboarding"
    };

    public async Task<Guid> HandleAsync(
        CreateLifecycleTaskCommand command,
        CancellationToken cancellationToken = default)
    {
        var title = command.Title.Trim();
        if (string.IsNullOrWhiteSpace(title))
        {
            throw new BusinessRuleException("Checklist task title is required.");
        }

        var category = AllowedCategories.FirstOrDefault(c => c.Equals(command.Category.Trim(), StringComparison.OrdinalIgnoreCase))
            ?? throw new BusinessRuleException("Category must be Onboarding, IT, Security, HR, or Offboarding.");

        var exists = await db.Employees.AnyAsync(e => e.Id == command.EmployeeId, cancellationToken);
        if (!exists)
        {
            throw new NotFoundException($"Employee '{command.EmployeeId}' was not found.");
        }

        var nextOrder = (await db.OnboardingTasks
            .Where(t => t.EmployeeId == command.EmployeeId)
            .Select(t => (int?)t.SortOrder)
            .MaxAsync(cancellationToken)) ?? 0;

        var task = new OnboardingTask
        {
            EmployeeId = command.EmployeeId,
            Title = title,
            Category = category,
            SortOrder = nextOrder + 1,
            IsCompleted = false,
        };

        db.OnboardingTasks.Add(task);
        await db.SaveChangesAsync(cancellationToken);
        return task.Id;
    }
}

public sealed record GenerateOffboardingChecklistCommand(Guid EmployeeId) : ICommand<int>;

public sealed class GenerateOffboardingChecklistCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<GenerateOffboardingChecklistCommand, int>
{
    private static readonly string[] OffboardingTemplate =
    [
        "Collect company laptop, charger & peripherals",
        "Deactivate office badge & revoke SSO / email access",
        "Complete knowledge transfer & project handover",
        "Reconcile final expense claims & payroll settlement",
        "Conduct confidential HR exit interview"
    ];

    public async Task<int> HandleAsync(
        GenerateOffboardingChecklistCommand command,
        CancellationToken cancellationToken = default)
    {
        var exists = await db.Employees.AnyAsync(e => e.Id == command.EmployeeId, cancellationToken);
        if (!exists)
        {
            throw new NotFoundException($"Employee '{command.EmployeeId}' was not found.");
        }

        var existingTitles = (await db.OnboardingTasks
            .Where(t => t.EmployeeId == command.EmployeeId && t.Category == "Offboarding")
            .Select(t => t.Title)
            .ToListAsync(cancellationToken))
            .ToHashSet(StringComparer.OrdinalIgnoreCase);

        var nextOrder = (await db.OnboardingTasks
            .Where(t => t.EmployeeId == command.EmployeeId)
            .Select(t => (int?)t.SortOrder)
            .MaxAsync(cancellationToken)) ?? 0;

        var added = 0;
        foreach (var title in OffboardingTemplate)
        {
            if (existingTitles.Contains(title)) continue;
            nextOrder += 1;
            added += 1;
            db.OnboardingTasks.Add(new OnboardingTask
            {
                EmployeeId = command.EmployeeId,
                Title = title,
                Category = "Offboarding",
                SortOrder = nextOrder,
                IsCompleted = false,
            });
        }

        if (added > 0)
        {
            await db.SaveChangesAsync(cancellationToken);
        }

        return added;
    }
}

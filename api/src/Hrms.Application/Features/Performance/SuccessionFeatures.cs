using Dapper;
using Hrms.Application.Abstractions.CQRS;
using Hrms.Application.Abstractions.Data;
using Hrms.Application.Common;
using Hrms.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace Hrms.Application.Features.Performance;

public sealed class SuccessionPlanDto
{
    public Guid Id { get; init; }
    public Guid EmployeeId { get; init; }
    public string EmployeeCode { get; init; } = string.Empty;
    public string EmployeeName { get; init; } = string.Empty;
    public string CurrentRole { get; init; } = string.Empty;
    public string DepartmentName { get; init; } = string.Empty;
    public string TargetRoleTitle { get; init; } = string.Empty;
    public int PerformanceTier { get; init; }
    public int PotentialTier { get; init; }
    public string ReadinessHorizon { get; init; } = string.Empty;
    public string RetentionRisk { get; init; } = string.Empty;
    public Guid? BackupEmployeeId { get; init; }
    public string? BackupEmployeeName { get; init; }
    public string DevelopmentFocus { get; init; } = string.Empty;

    public string BoxLabel => (PotentialTier, PerformanceTier) switch
    {
        (3, 3) => "Consistent Star",
        (3, 2) => "Growth Leader",
        (3, 1) => "Enigma / Rough Diamond",
        (2, 3) => "High Impact Performer",
        (2, 2) => "Core Contributor",
        (2, 1) => "Growth Watch",
        (1, 3) => "Subject Matter Pillar",
        (1, 2) => "Trusted Specialist",
        _ => "Realignment Needed",
    };
}

public sealed record GetSuccessionPlansQuery : IQuery<IReadOnlyList<SuccessionPlanDto>>;

public sealed class GetSuccessionPlansQueryHandler(IDbConnectionFactory connectionFactory)
    : IQueryHandler<GetSuccessionPlansQuery, IReadOnlyList<SuccessionPlanDto>>
{
    public async Task<IReadOnlyList<SuccessionPlanDto>> HandleAsync(
        GetSuccessionPlansQuery query,
        CancellationToken ct = default)
    {
        using var conn = connectionFactory.CreateConnection();
        const string sql = """
            SELECT
                s.Id,
                s.EmployeeId,
                e.EmployeeCode,
                e.FullName AS EmployeeName,
                e.Role AS CurrentRole,
                d.Name AS DepartmentName,
                s.TargetRoleTitle,
                s.PerformanceTier,
                s.PotentialTier,
                s.ReadinessHorizon,
                s.RetentionRisk,
                s.BackupEmployeeId,
                b.FullName AS BackupEmployeeName,
                s.DevelopmentFocus
            FROM SuccessionPlans s
            INNER JOIN Employees e ON e.Id = s.EmployeeId
            INNER JOIN Departments d ON d.Id = e.DepartmentId
            LEFT JOIN Employees b ON b.Id = s.BackupEmployeeId
            WHERE e.IsActive = 1
            ORDER BY s.PotentialTier DESC, s.PerformanceTier DESC, e.FullName ASC;
            """;

        var rows = await conn.QueryAsync<SuccessionPlanDto>(new CommandDefinition(sql, cancellationToken: ct));
        return rows.ToList();
    }
}

public sealed record UpsertSuccessionPlanCommand(
    Guid EmployeeId,
    string TargetRoleTitle,
    int PerformanceTier,
    int PotentialTier,
    string ReadinessHorizon,
    string RetentionRisk,
    Guid? BackupEmployeeId,
    string? DevelopmentFocus
) : ICommand<Guid>;

public sealed class UpsertSuccessionPlanCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<UpsertSuccessionPlanCommand, Guid>
{
    private static readonly HashSet<string> ValidReadiness = new(StringComparer.Ordinal)
    {
        "Ready Now",
        "6-12 Months",
        "1-2 Years",
    };

    private static readonly HashSet<string> ValidRisk = new(StringComparer.Ordinal)
    {
        "Low",
        "Medium",
        "High",
    };

    public async Task<Guid> HandleAsync(UpsertSuccessionPlanCommand cmd, CancellationToken ct = default)
    {
        var targetRole = (cmd.TargetRoleTitle ?? string.Empty).Trim();
        if (string.IsNullOrWhiteSpace(targetRole))
        {
            throw new BusinessRuleException("Target succession role title is required.");
        }

        if (cmd.PerformanceTier is < 1 or > 3 || cmd.PotentialTier is < 1 or > 3)
        {
            throw new BusinessRuleException("Performance and potential tiers must be between 1 and 3.");
        }

        if (!ValidReadiness.Contains(cmd.ReadinessHorizon))
        {
            throw new BusinessRuleException("Readiness horizon must be 'Ready Now', '6-12 Months', or '1-2 Years'.");
        }

        if (!ValidRisk.Contains(cmd.RetentionRisk))
        {
            throw new BusinessRuleException("Retention risk must be Low, Medium, or High.");
        }

        if (cmd.BackupEmployeeId.HasValue && cmd.BackupEmployeeId.Value == cmd.EmployeeId)
        {
            throw new BusinessRuleException("An employee cannot be designated as their own backup successor.");
        }

        var empExists = await db.Employees.AnyAsync(e => e.Id == cmd.EmployeeId && e.IsActive, ct);
        if (!empExists)
        {
            throw new NotFoundException($"Employee '{cmd.EmployeeId}' was not found.");
        }

        var plan = await db.SuccessionPlans.FirstOrDefaultAsync(s => s.EmployeeId == cmd.EmployeeId, ct);
        if (plan is null)
        {
            plan = new SuccessionPlan
            {
                EmployeeId = cmd.EmployeeId,
                TargetRoleTitle = targetRole,
                PerformanceTier = cmd.PerformanceTier,
                PotentialTier = cmd.PotentialTier,
                ReadinessHorizon = cmd.ReadinessHorizon,
                RetentionRisk = cmd.RetentionRisk,
                BackupEmployeeId = cmd.BackupEmployeeId,
                DevelopmentFocus = (cmd.DevelopmentFocus ?? string.Empty).Trim(),
            };
            db.SuccessionPlans.Add(plan);
        }
        else
        {
            plan.TargetRoleTitle = targetRole;
            plan.PerformanceTier = cmd.PerformanceTier;
            plan.PotentialTier = cmd.PotentialTier;
            plan.ReadinessHorizon = cmd.ReadinessHorizon;
            plan.RetentionRisk = cmd.RetentionRisk;
            plan.BackupEmployeeId = cmd.BackupEmployeeId;
            plan.DevelopmentFocus = (cmd.DevelopmentFocus ?? string.Empty).Trim();
            plan.UpdatedAtUtc = DateTime.UtcNow;
        }

        await db.SaveChangesAsync(ct);
        return plan.Id;
    }
}

public sealed record DeleteSuccessionPlanCommand(Guid SuccessionPlanId) : ICommand<bool>;

public sealed class DeleteSuccessionPlanCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<DeleteSuccessionPlanCommand, bool>
{
    public async Task<bool> HandleAsync(DeleteSuccessionPlanCommand cmd, CancellationToken ct = default)
    {
        var plan = await db.SuccessionPlans.FirstOrDefaultAsync(s => s.Id == cmd.SuccessionPlanId, ct)
            ?? throw new NotFoundException($"Succession plan '{cmd.SuccessionPlanId}' was not found.");
        db.SuccessionPlans.Remove(plan);
        await db.SaveChangesAsync(ct);
        return true;
    }
}

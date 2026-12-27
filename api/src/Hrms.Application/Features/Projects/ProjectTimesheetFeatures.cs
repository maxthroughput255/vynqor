using Dapper;
using Hrms.Application.Abstractions.CQRS;
using Hrms.Application.Abstractions.Data;
using Hrms.Application.Common;
using Hrms.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace Hrms.Application.Features.Projects;

public sealed class ProjectTimeEntryDto
{
    public Guid Id { get; init; }
    public Guid ProjectId { get; init; }
    public string ProjectCode { get; init; } = string.Empty;
    public string ProjectName { get; init; } = string.Empty;
    public string ClientName { get; init; } = string.Empty;
    public Guid EmployeeId { get; init; }
    public string EmployeeCode { get; init; } = string.Empty;
    public string EmployeeName { get; init; } = string.Empty;
    public string RoleOnProject { get; init; } = string.Empty;
    public DateTime WeekStartDate { get; init; }
    public decimal BillableHours { get; init; }
    public decimal InternalHours { get; init; }
    public decimal TotalHours { get; init; }
    public decimal? HourlyRate { get; init; }
    public decimal BillableAmount { get; init; }
    public string Status { get; init; } = string.Empty;
    public string ReviewerNotes { get; init; } = string.Empty;
    public string Notes { get; init; } = string.Empty;
    public DateTime CreatedAtUtc { get; init; }
}

public sealed class ProjectUtilizationDto
{
    public Guid ProjectId { get; init; }
    public string ProjectCode { get; init; } = string.Empty;
    public string ProjectName { get; init; } = string.Empty;
    public string ClientName { get; init; } = string.Empty;
    public decimal AllocatedBudget { get; init; }
    public decimal BillableHours { get; init; }
    public decimal InternalHours { get; init; }
    public decimal ApprovedBillingAmount { get; init; }
    public decimal PendingBillingAmount { get; init; }
    public decimal BudgetBurnPercent { get; init; }
    public int UtilizationPercent { get; init; }
}

public sealed record GetProjectTimesheetsQuery(
    Guid? ProjectId = null,
    Guid? EmployeeId = null,
    string? Status = null
) : IQuery<IReadOnlyList<ProjectTimeEntryDto>>;

public sealed class GetProjectTimesheetsQueryHandler(IDbConnectionFactory connectionFactory)
    : IQueryHandler<GetProjectTimesheetsQuery, IReadOnlyList<ProjectTimeEntryDto>>
{
    public async Task<IReadOnlyList<ProjectTimeEntryDto>> HandleAsync(
        GetProjectTimesheetsQuery query,
        CancellationToken ct = default)
    {
        using var conn = connectionFactory.CreateConnection();
        const string sql = """
            SELECT
                t.Id,
                t.ProjectId,
                p.Code AS ProjectCode,
                p.Name AS ProjectName,
                p.ClientName,
                t.EmployeeId,
                e.EmployeeCode,
                e.FullName AS EmployeeName,
                COALESCE(
                    (SELECT MAX(pa.RoleOnProject)
                     FROM ProjectAllocations pa
                     WHERE pa.ProjectId = t.ProjectId AND pa.EmployeeId = t.EmployeeId),
                    e.Role
                ) AS RoleOnProject,
                t.WeekStartDate,
                t.BillableHours,
                t.InternalHours,
                (t.BillableHours + t.InternalHours) AS TotalHours,
                t.HourlyRate,
                t.BillableAmount,
                t.Status,
                t.ReviewerNotes,
                t.Notes,
                t.CreatedAtUtc
            FROM ProjectTimeEntries t
            INNER JOIN Projects p ON p.Id = t.ProjectId
            INNER JOIN Employees e ON e.Id = t.EmployeeId
            WHERE (@ProjectId IS NULL OR t.ProjectId = @ProjectId)
              AND (@EmployeeId IS NULL OR t.EmployeeId = @EmployeeId)
              AND (@Status IS NULL OR @Status = '' OR t.Status = @Status)
            ORDER BY t.WeekStartDate DESC, t.CreatedAtUtc DESC;
            """;

        var rows = await conn.QueryAsync<ProjectTimeEntryDto>(
            new CommandDefinition(sql, new { query.ProjectId, query.EmployeeId, query.Status }, cancellationToken: ct));
        return rows.ToList();
    }
}

public sealed record GetProjectUtilizationQuery : IQuery<IReadOnlyList<ProjectUtilizationDto>>;

public sealed class GetProjectUtilizationQueryHandler(IDbConnectionFactory connectionFactory)
    : IQueryHandler<GetProjectUtilizationQuery, IReadOnlyList<ProjectUtilizationDto>>
{
    public async Task<IReadOnlyList<ProjectUtilizationDto>> HandleAsync(
        GetProjectUtilizationQuery query,
        CancellationToken ct = default)
    {
        using var conn = connectionFactory.CreateConnection();
        const string sql = """
            SELECT
                p.Id AS ProjectId,
                p.Code AS ProjectCode,
                p.Name AS ProjectName,
                p.ClientName,
                p.AllocatedBudget,
                COALESCE(SUM(t.BillableHours), 0) AS BillableHours,
                COALESCE(SUM(t.InternalHours), 0) AS InternalHours,
                COALESCE(SUM(CASE WHEN t.Status = 'Approved' THEN t.BillableAmount ELSE 0 END), 0) AS ApprovedBillingAmount,
                COALESCE(SUM(CASE WHEN t.Status = 'Submitted' THEN t.BillableAmount ELSE 0 END), 0) AS PendingBillingAmount
            FROM Projects p
            LEFT JOIN ProjectTimeEntries t ON t.ProjectId = p.Id
            GROUP BY p.Id, p.Code, p.Name, p.ClientName, p.AllocatedBudget
            ORDER BY p.Code ASC;
            """;

        var rows = (await conn.QueryAsync<ProjectUtilizationDto>(
            new CommandDefinition(sql, cancellationToken: ct))).ToList();

        return rows.Select(r =>
        {
            var totalHrs = r.BillableHours + r.InternalHours;
            var utilPct = totalHrs > 0m ? (int)Math.Round((r.BillableHours / totalHrs) * 100m, MidpointRounding.AwayFromZero) : 0;
            var burnPct = r.AllocatedBudget > 0m
                ? Math.Round((r.ApprovedBillingAmount / r.AllocatedBudget) * 100m, 1)
                : 0m;
            return new ProjectUtilizationDto
            {
                ProjectId = r.ProjectId,
                ProjectCode = r.ProjectCode,
                ProjectName = r.ProjectName,
                ClientName = r.ClientName,
                AllocatedBudget = r.AllocatedBudget,
                BillableHours = r.BillableHours,
                InternalHours = r.InternalHours,
                ApprovedBillingAmount = r.ApprovedBillingAmount,
                PendingBillingAmount = r.PendingBillingAmount,
                BudgetBurnPercent = burnPct,
                UtilizationPercent = utilPct,
            };
        }).ToList();
    }
}

public sealed record SubmitProjectTimesheetCommand(
    Guid ProjectId,
    Guid EmployeeId,
    DateOnly WeekStartDate,
    decimal BillableHours,
    decimal InternalHours,
    decimal? HourlyRate,
    string? Notes
) : ICommand<Guid>;

public sealed class SubmitProjectTimesheetCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<SubmitProjectTimesheetCommand, Guid>
{
    public async Task<Guid> HandleAsync(SubmitProjectTimesheetCommand cmd, CancellationToken ct = default)
    {
        if (cmd.BillableHours < 0m || cmd.InternalHours < 0m)
        {
            throw new BusinessRuleException("Logged hours cannot be negative.");
        }

        var total = cmd.BillableHours + cmd.InternalHours;
        if (total <= 0m || total > 84m)
        {
            throw new BusinessRuleException("Weekly hours per project entry must be between 0.5 and 84 hours.");
        }

        var project = await db.Projects.FirstOrDefaultAsync(p => p.Id == cmd.ProjectId, ct)
            ?? throw new NotFoundException($"Project '{cmd.ProjectId}' was not found.");

        if (project.Status is "Completed")
        {
            throw new BusinessRuleException("Cannot submit new timesheets to a completed project.");
        }

        var empExists = await db.Employees.AnyAsync(e => e.Id == cmd.EmployeeId && e.IsActive, ct);
        if (!empExists)
        {
            throw new NotFoundException($"Employee '{cmd.EmployeeId}' was not found.");
        }

        var activeAlloc = await db.ProjectAllocations
            .FirstOrDefaultAsync(
                a => a.ProjectId == cmd.ProjectId && a.EmployeeId == cmd.EmployeeId && a.IsActive,
                ct);

        var effectiveRate = cmd.HourlyRate ?? activeAlloc?.HourlyRate;
        if (effectiveRate is < 0m)
        {
            throw new BusinessRuleException("Hourly rate cannot be negative.");
        }

        var billableAmount = Math.Round(cmd.BillableHours * (effectiveRate ?? 0m), 2);

        var entry = new ProjectTimeEntry
        {
            ProjectId = cmd.ProjectId,
            EmployeeId = cmd.EmployeeId,
            WeekStartDate = cmd.WeekStartDate,
            BillableHours = cmd.BillableHours,
            InternalHours = cmd.InternalHours,
            HourlyRate = effectiveRate,
            BillableAmount = billableAmount,
            Status = "Submitted",
            Notes = (cmd.Notes ?? string.Empty).Trim(),
        };

        db.ProjectTimeEntries.Add(entry);
        await db.SaveChangesAsync(ct);
        return entry.Id;
    }
}

public sealed record DecideProjectTimesheetCommand(
    Guid TimeEntryId,
    string Status,
    Guid? ReviewerEmployeeId,
    string? ReviewerNotes
) : ICommand<string>;

public sealed class DecideProjectTimesheetCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<DecideProjectTimesheetCommand, string>
{
    private static readonly HashSet<string> AllowedDecisions = new(StringComparer.Ordinal)
    {
        "Approved",
        "Rejected",
    };

    public async Task<string> HandleAsync(DecideProjectTimesheetCommand cmd, CancellationToken ct = default)
    {
        if (!AllowedDecisions.Contains(cmd.Status))
        {
            throw new BusinessRuleException("Timesheet decision must be Approved or Rejected.");
        }

        var entry = await db.ProjectTimeEntries.FirstOrDefaultAsync(t => t.Id == cmd.TimeEntryId, ct)
            ?? throw new NotFoundException($"Project timesheet '{cmd.TimeEntryId}' was not found.");

        if (entry.Status != "Submitted")
        {
            throw new BusinessRuleException("Only submitted timesheets can be approved or returned.");
        }

        entry.Status = cmd.Status;
        entry.ReviewedByEmployeeId = cmd.ReviewerEmployeeId;
        entry.ReviewerNotes = (cmd.ReviewerNotes ?? string.Empty).Trim();
        entry.UpdatedAtUtc = DateTime.UtcNow;

        await db.SaveChangesAsync(ct);
        return entry.Status;
    }
}

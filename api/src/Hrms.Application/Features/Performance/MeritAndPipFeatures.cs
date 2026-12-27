using Dapper;
using Hrms.Application.Abstractions.CQRS;
using Hrms.Application.Abstractions.Data;
using Hrms.Application.Common;
using Hrms.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace Hrms.Application.Features.Performance;

public sealed class MeritNominationDto
{
    public Guid Id { get; init; }
    public Guid EmployeeId { get; init; }
    public string EmployeeCode { get; init; } = string.Empty;
    public string EmployeeName { get; init; } = string.Empty;
    public string RoleTitle { get; init; } = string.Empty;
    public string DepartmentName { get; init; } = string.Empty;
    public string CycleLabel { get; init; } = string.Empty;
    public decimal CurrentSalary { get; init; }
    public decimal MeritIncreasePercent { get; init; }
    public decimal BonusAmount { get; init; }
    public decimal ProposedNewSalary { get; init; }
    public decimal CompaRatioPercent { get; init; }
    public int CalibrationRating { get; init; }
    public string Justification { get; init; } = string.Empty;
    public string Status { get; init; } = "Nominated";
    public string? ApprovedBy { get; init; }
    public DateTime? AppliedAtUtc { get; init; }
}

public sealed class PipPlanDto
{
    public Guid Id { get; init; }
    public Guid EmployeeId { get; init; }
    public string EmployeeCode { get; init; } = string.Empty;
    public string EmployeeName { get; init; } = string.Empty;
    public string RoleTitle { get; init; } = string.Empty;
    public string DepartmentName { get; init; } = string.Empty;
    public Guid? CoachEmployeeId { get; init; }
    public string? CoachEmployeeName { get; init; }
    public string Title { get; init; } = string.Empty;
    public int DurationDays { get; init; }
    public string StartDate { get; init; } = string.Empty;
    public string TargetEndDate { get; init; } = string.Empty;
    public string MilestonesSummary { get; init; } = string.Empty;
    public int ProgressPercent { get; init; }
    public string OutcomeNotes { get; init; } = string.Empty;
    public string Status { get; init; } = "Active";
    public DateTime? CompletedAtUtc { get; init; }
}

public sealed record GetMeritNominationsQuery(string? CycleLabel = null) : IQuery<IReadOnlyList<MeritNominationDto>>;

public sealed class GetMeritNominationsQueryHandler(IDbConnectionFactory connectionFactory)
    : IQueryHandler<GetMeritNominationsQuery, IReadOnlyList<MeritNominationDto>>
{
    public async Task<IReadOnlyList<MeritNominationDto>> HandleAsync(
        GetMeritNominationsQuery query,
        CancellationToken cancellationToken = default)
    {
        const string sql = """
            SELECT
                m.Id,
                m.EmployeeId,
                e.EmployeeCode,
                e.FullName AS EmployeeName,
                e.Role AS RoleTitle,
                d.Name AS DepartmentName,
                m.CycleLabel,
                m.CurrentSalary,
                m.MeritIncreasePercent,
                m.BonusAmount,
                m.ProposedNewSalary,
                m.CompaRatioPercent,
                m.CalibrationRating,
                m.Justification,
                m.Status,
                m.ApprovedBy,
                m.AppliedAtUtc
            FROM MeritCycleNominations m
            INNER JOIN Employees e ON e.Id = m.EmployeeId
            INNER JOIN Departments d ON d.Id = e.DepartmentId
            WHERE (@CycleLabel IS NULL OR m.CycleLabel = @CycleLabel)
            ORDER BY m.CreatedAtUtc DESC;
            """;

        using var conn = connectionFactory.CreateConnection();
        var rows = await conn.QueryAsync<MeritNominationDto>(
            new CommandDefinition(sql, new { query.CycleLabel }, cancellationToken: cancellationToken));
        return rows.AsList();
    }
}

public sealed record CreateMeritNominationCommand(
    Guid EmployeeId,
    string CycleLabel,
    decimal MeritIncreasePercent,
    decimal BonusAmount,
    decimal CompaRatioPercent,
    int CalibrationRating,
    string Justification) : ICommand<Guid>;

public sealed class CreateMeritNominationCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<CreateMeritNominationCommand, Guid>
{
    public async Task<Guid> HandleAsync(CreateMeritNominationCommand command, CancellationToken cancellationToken = default)
    {
        var employee = await db.Employees.FirstOrDefaultAsync(e => e.Id == command.EmployeeId, cancellationToken)
            ?? throw new NotFoundException($"Employee '{command.EmployeeId}' was not found.");

        if (command.MeritIncreasePercent is < 0 or > 40)
        {
            throw new BusinessRuleException("Merit increase percent must be between 0% and 40%.");
        }
        if (command.BonusAmount < 0)
        {
            throw new BusinessRuleException("Bonus amount cannot be negative.");
        }
        if (command.CalibrationRating is < 1 or > 5)
        {
            throw new BusinessRuleException("Calibration rating must be between 1 and 5.");
        }

        var proposed = decimal.Round(employee.BaseSalary * (1m + command.MeritIncreasePercent / 100m), 2);
        var nomination = new MeritCycleNomination
        {
            EmployeeId = employee.Id,
            CycleLabel = string.IsNullOrWhiteSpace(command.CycleLabel) ? "FY 2026 Annual Merit" : command.CycleLabel.Trim(),
            CurrentSalary = employee.BaseSalary,
            MeritIncreasePercent = decimal.Round(command.MeritIncreasePercent, 2),
            BonusAmount = decimal.Round(command.BonusAmount, 2),
            ProposedNewSalary = proposed,
            CompaRatioPercent = command.CompaRatioPercent > 0 ? decimal.Round(command.CompaRatioPercent, 2) : 100m,
            CalibrationRating = command.CalibrationRating,
            Justification = command.Justification?.Trim() ?? string.Empty,
            Status = "Nominated",
        };
        db.MeritCycleNominations.Add(nomination);
        await db.SaveChangesAsync(cancellationToken);
        return nomination.Id;
    }
}

public sealed record ApplyMeritNominationCommand(
    Guid NominationId,
    bool ApproveAndApply,
    string ApprovedBy) : ICommand<string>;

public sealed class ApplyMeritNominationCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<ApplyMeritNominationCommand, string>
{
    public async Task<string> HandleAsync(ApplyMeritNominationCommand command, CancellationToken cancellationToken = default)
    {
        var nom = await db.MeritCycleNominations.FirstOrDefaultAsync(m => m.Id == command.NominationId, cancellationToken)
            ?? throw new NotFoundException($"Merit nomination '{command.NominationId}' was not found.");

        if (!command.ApproveAndApply)
        {
            nom.Status = "Calibrated";
            nom.UpdatedAtUtc = DateTime.UtcNow;
            await db.SaveChangesAsync(cancellationToken);
            return nom.Status;
        }

        if (nom.Status == "Applied")
        {
            return nom.Status;
        }

        var emp = await db.Employees.FirstOrDefaultAsync(e => e.Id == nom.EmployeeId, cancellationToken)
            ?? throw new NotFoundException($"Employee '{nom.EmployeeId}' was not found.");

        var previousSalary = emp.BaseSalary;
        emp.BaseSalary = nom.ProposedNewSalary;
        emp.UpdatedAtUtc = DateTime.UtcNow;

        db.SalaryRevisions.Add(new SalaryRevision
        {
            EmployeeId = emp.Id,
            PreviousSalary = previousSalary,
            NewSalary = nom.ProposedNewSalary,
            EffectiveDate = DateOnly.FromDateTime(DateTime.UtcNow),
            Reason = $"{nom.CycleLabel} (+{nom.MeritIncreasePercent:0.##}% merit)",
            ChangedBy = command.ApprovedBy,
        });

        nom.Status = "Applied";
        nom.ApprovedBy = command.ApprovedBy;
        nom.AppliedAtUtc = DateTime.UtcNow;
        nom.UpdatedAtUtc = DateTime.UtcNow;

        await db.SaveChangesAsync(cancellationToken);
        return nom.Status;
    }
}

public sealed record GetPipPlansQuery(Guid? EmployeeId = null) : IQuery<IReadOnlyList<PipPlanDto>>;

public sealed class GetPipPlansQueryHandler(IDbConnectionFactory connectionFactory)
    : IQueryHandler<GetPipPlansQuery, IReadOnlyList<PipPlanDto>>
{
    public async Task<IReadOnlyList<PipPlanDto>> HandleAsync(
        GetPipPlansQuery query,
        CancellationToken cancellationToken = default)
    {
        const string sql = """
            SELECT
                p.Id,
                p.EmployeeId,
                e.EmployeeCode,
                e.FullName AS EmployeeName,
                e.Role AS RoleTitle,
                d.Name AS DepartmentName,
                p.CoachEmployeeId,
                c.FullName AS CoachEmployeeName,
                p.Title,
                p.DurationDays,
                CAST(p.StartDate AS varchar(10)) AS StartDate,
                CAST(p.TargetEndDate AS varchar(10)) AS TargetEndDate,
                p.MilestonesSummary,
                p.ProgressPercent,
                p.OutcomeNotes,
                p.Status,
                p.CompletedAtUtc
            FROM PerformanceImprovementPlans p
            INNER JOIN Employees e ON e.Id = p.EmployeeId
            INNER JOIN Departments d ON d.Id = e.DepartmentId
            LEFT JOIN Employees c ON c.Id = p.CoachEmployeeId
            WHERE (@EmployeeId IS NULL OR p.EmployeeId = @EmployeeId)
            ORDER BY p.StartDate DESC;
            """;

        using var conn = connectionFactory.CreateConnection();
        var rows = await conn.QueryAsync<PipPlanDto>(
            new CommandDefinition(sql, new { query.EmployeeId }, cancellationToken: cancellationToken));
        return rows.AsList();
    }
}

public sealed record CreatePipPlanCommand(
    Guid EmployeeId,
    Guid? CoachEmployeeId,
    string Title,
    int DurationDays,
    DateOnly StartDate,
    string MilestonesSummary) : ICommand<Guid>;

public sealed class CreatePipPlanCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<CreatePipPlanCommand, Guid>
{
    public async Task<Guid> HandleAsync(CreatePipPlanCommand command, CancellationToken cancellationToken = default)
    {
        if (!await db.Employees.AnyAsync(e => e.Id == command.EmployeeId, cancellationToken))
        {
            throw new NotFoundException($"Employee '{command.EmployeeId}' was not found.");
        }
        if (command.CoachEmployeeId == command.EmployeeId)
        {
            throw new BusinessRuleException("PIP coach must be different from the employee.");
        }
        if (command.DurationDays is not (30 or 60 or 90))
        {
            throw new BusinessRuleException("PIP duration must be 30, 60, or 90 days.");
        }
        if (string.IsNullOrWhiteSpace(command.Title))
        {
            throw new BusinessRuleException("PIP title is required.");
        }

        var pip = new PerformanceImprovementPlan
        {
            EmployeeId = command.EmployeeId,
            CoachEmployeeId = command.CoachEmployeeId,
            Title = command.Title.Trim(),
            DurationDays = command.DurationDays,
            StartDate = command.StartDate,
            TargetEndDate = command.StartDate.AddDays(command.DurationDays),
            MilestonesSummary = command.MilestonesSummary?.Trim() ?? string.Empty,
            ProgressPercent = 0,
            Status = "Active",
        };
        db.PerformanceImprovementPlans.Add(pip);
        await db.SaveChangesAsync(cancellationToken);
        return pip.Id;
    }
}

public sealed record UpdatePipPlanCommand(
    Guid PipId,
    int ProgressPercent,
    string Status,
    string? OutcomeNotes = null) : ICommand<string>;

public sealed class UpdatePipPlanCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<UpdatePipPlanCommand, string>
{
    private static readonly HashSet<string> ValidStatuses = ["Active", "OnTrack", "Completed", "Escalated"];

    public async Task<string> HandleAsync(UpdatePipPlanCommand command, CancellationToken cancellationToken = default)
    {
        if (!ValidStatuses.Contains(command.Status))
        {
            throw new BusinessRuleException("PIP status must be Active, OnTrack, Completed, or Escalated.");
        }

        var pip = await db.PerformanceImprovementPlans.FirstOrDefaultAsync(p => p.Id == command.PipId, cancellationToken)
            ?? throw new NotFoundException($"PIP plan '{command.PipId}' was not found.");

        pip.ProgressPercent = Math.Clamp(command.ProgressPercent, 0, 100);
        pip.Status = command.Status;
        if (!string.IsNullOrWhiteSpace(command.OutcomeNotes))
        {
            pip.OutcomeNotes = command.OutcomeNotes.Trim();
        }
        if (command.Status is "Completed" or "Escalated")
        {
            pip.CompletedAtUtc ??= DateTime.UtcNow;
        }
        pip.UpdatedAtUtc = DateTime.UtcNow;

        await db.SaveChangesAsync(cancellationToken);
        return pip.Status;
    }
}

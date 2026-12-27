using Dapper;
using Hrms.Application.Abstractions.CQRS;
using Hrms.Application.Abstractions.Data;
using Hrms.Application.Common;
using Hrms.Domain.Entities;
using Hrms.Domain.Enums;
using Microsoft.EntityFrameworkCore;

namespace Hrms.Application.Features.Performance;

public sealed class PerformanceGoalDto
{
    public Guid Id { get; init; }
    public Guid EmployeeId { get; init; }
    public string EmployeeCode { get; init; } = string.Empty;
    public string EmployeeFullName { get; init; } = string.Empty;
    public string DepartmentName { get; init; } = string.Empty;
    public string Title { get; init; } = string.Empty;
    public string CycleLabel { get; init; } = string.Empty;
    public string MetricTarget { get; init; } = string.Empty;
    public int ProgressPercent { get; init; }
    public string Status { get; init; } = "OnTrack";
    public string? OwnerNote { get; init; }
    public DateTime CreatedAtUtc { get; init; }
}

public sealed class PerformanceReviewDto
{
    public Guid Id { get; init; }
    public Guid EmployeeId { get; init; }
    public string EmployeeCode { get; init; } = string.Empty;
    public string EmployeeFullName { get; init; } = string.Empty;
    public string EmployeeRole { get; init; } = string.Empty;
    public string DepartmentName { get; init; } = string.Empty;
    public decimal CurrentBaseSalary { get; init; }
    public Guid? ReviewerEmployeeId { get; init; }
    public string? ReviewerName { get; init; }
    public string CycleLabel { get; init; } = string.Empty;
    public int? SelfRating { get; init; }
    public int? ManagerRating { get; init; }
    public string? SelfSummary { get; init; }
    public string? ManagerFeedback { get; init; }
    public string Status { get; init; } = "Draft";
    public decimal? ProposedSalaryIncreasePercent { get; init; }
    public DateTime? SubmittedAtUtc { get; init; }
    public DateTime? CompletedAtUtc { get; init; }
    public DateTime CreatedAtUtc { get; init; }
}

public sealed record GetPerformanceGoalsQuery(
    Guid? EmployeeId = null,
    IReadOnlyList<Guid>? ScopedEmployeeIds = null) : IQuery<IReadOnlyList<PerformanceGoalDto>>;

public sealed class GetPerformanceGoalsQueryHandler(IDbConnectionFactory connectionFactory)
    : IQueryHandler<GetPerformanceGoalsQuery, IReadOnlyList<PerformanceGoalDto>>
{
    public async Task<IReadOnlyList<PerformanceGoalDto>> HandleAsync(
        GetPerformanceGoalsQuery query,
        CancellationToken cancellationToken = default)
    {
        var useScope = query.ScopedEmployeeIds is not null ? 1 : 0;
        var scopedIds = (query.ScopedEmployeeIds is { Count: > 0 } ? query.ScopedEmployeeIds : [Guid.Empty]).ToArray();

        const string sql = """
            SELECT
                g.Id,
                g.EmployeeId,
                e.EmployeeCode,
                e.FullName AS EmployeeFullName,
                d.Name AS DepartmentName,
                g.Title,
                g.CycleLabel,
                g.MetricTarget,
                g.ProgressPercent,
                CASE g.Status WHEN 1 THEN 'AtRisk' WHEN 2 THEN 'Completed' ELSE 'OnTrack' END AS Status,
                g.OwnerNote,
                g.CreatedAtUtc
            FROM PerformanceGoals g
            INNER JOIN Employees e ON e.Id = g.EmployeeId
            INNER JOIN Departments d ON d.Id = e.DepartmentId
            WHERE (@EmployeeId IS NULL OR g.EmployeeId = @EmployeeId)
              AND (@UseScope = 0 OR g.EmployeeId IN @ScopedIds)
            ORDER BY g.CreatedAtUtc DESC;
            """;

        using var conn = connectionFactory.CreateConnection();
        var rows = await conn.QueryAsync<PerformanceGoalDto>(
            new CommandDefinition(
                sql,
                new { query.EmployeeId, UseScope = useScope, ScopedIds = scopedIds },
                cancellationToken: cancellationToken));
        return rows.AsList();
    }
}

public sealed record CreatePerformanceGoalCommand(
    Guid EmployeeId,
    string Title,
    string CycleLabel,
    string MetricTarget,
    string? OwnerNote = null) : ICommand<Guid>;

public sealed class CreatePerformanceGoalCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<CreatePerformanceGoalCommand, Guid>
{
    public async Task<Guid> HandleAsync(CreatePerformanceGoalCommand command, CancellationToken cancellationToken = default)
    {
        if (!await db.Employees.AnyAsync(e => e.Id == command.EmployeeId && e.IsActive, cancellationToken))
        {
            throw new NotFoundException($"Active employee '{command.EmployeeId}' was not found.");
        }
        if (string.IsNullOrWhiteSpace(command.Title) || string.IsNullOrWhiteSpace(command.MetricTarget))
        {
            throw new BusinessRuleException("Goal title and metric target are required.");
        }

        var goal = new PerformanceGoal
        {
            EmployeeId = command.EmployeeId,
            Title = command.Title.Trim(),
            CycleLabel = string.IsNullOrWhiteSpace(command.CycleLabel) ? "FY 2026 Q4" : command.CycleLabel.Trim(),
            MetricTarget = command.MetricTarget.Trim(),
            ProgressPercent = 0,
            Status = GoalStatus.OnTrack,
            OwnerNote = string.IsNullOrWhiteSpace(command.OwnerNote) ? null : command.OwnerNote.Trim(),
        };

        db.PerformanceGoals.Add(goal);
        await db.SaveChangesAsync(cancellationToken);
        return goal.Id;
    }
}

public sealed record UpdatePerformanceGoalCommand(
    Guid GoalId,
    int ProgressPercent,
    GoalStatus Status,
    string? OwnerNote = null) : ICommand<bool>;

public sealed class UpdatePerformanceGoalCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<UpdatePerformanceGoalCommand, bool>
{
    public async Task<bool> HandleAsync(UpdatePerformanceGoalCommand command, CancellationToken cancellationToken = default)
    {
        var goal = await db.PerformanceGoals.FirstOrDefaultAsync(g => g.Id == command.GoalId, cancellationToken)
            ?? throw new NotFoundException($"Goal '{command.GoalId}' was not found.");

        goal.ProgressPercent = Math.Clamp(command.ProgressPercent, 0, 100);
        goal.Status = goal.ProgressPercent >= 100 ? GoalStatus.Completed : command.Status;
        if (command.OwnerNote is not null)
        {
            goal.OwnerNote = string.IsNullOrWhiteSpace(command.OwnerNote) ? null : command.OwnerNote.Trim();
        }
        goal.UpdatedAtUtc = DateTime.UtcNow;

        await db.SaveChangesAsync(cancellationToken);
        return true;
    }
}

public sealed record GetPerformanceReviewsQuery(
    Guid? EmployeeId = null,
    IReadOnlyList<Guid>? ScopedEmployeeIds = null) : IQuery<IReadOnlyList<PerformanceReviewDto>>;

public sealed class GetPerformanceReviewsQueryHandler(IDbConnectionFactory connectionFactory)
    : IQueryHandler<GetPerformanceReviewsQuery, IReadOnlyList<PerformanceReviewDto>>
{
    public async Task<IReadOnlyList<PerformanceReviewDto>> HandleAsync(
        GetPerformanceReviewsQuery query,
        CancellationToken cancellationToken = default)
    {
        var useScope = query.ScopedEmployeeIds is not null ? 1 : 0;
        var scopedIds = (query.ScopedEmployeeIds is { Count: > 0 } ? query.ScopedEmployeeIds : [Guid.Empty]).ToArray();

        const string sql = """
            SELECT
                r.Id,
                r.EmployeeId,
                e.EmployeeCode,
                e.FullName AS EmployeeFullName,
                e.Role AS EmployeeRole,
                d.Name AS DepartmentName,
                e.BaseSalary AS CurrentBaseSalary,
                r.ReviewerEmployeeId,
                rev.FullName AS ReviewerName,
                r.CycleLabel,
                r.SelfRating,
                r.ManagerRating,
                r.SelfSummary,
                r.ManagerFeedback,
                CASE r.Status WHEN 1 THEN 'SelfSubmitted' WHEN 2 THEN 'Completed' ELSE 'Draft' END AS Status,
                r.ProposedSalaryIncreasePercent,
                r.SubmittedAtUtc,
                r.CompletedAtUtc,
                r.CreatedAtUtc
            FROM PerformanceReviews r
            INNER JOIN Employees e ON e.Id = r.EmployeeId
            INNER JOIN Departments d ON d.Id = e.DepartmentId
            LEFT JOIN Employees rev ON rev.Id = r.ReviewerEmployeeId
            WHERE (@EmployeeId IS NULL OR r.EmployeeId = @EmployeeId)
              AND (@UseScope = 0 OR r.EmployeeId IN @ScopedIds)
            ORDER BY r.CreatedAtUtc DESC;
            """;

        using var conn = connectionFactory.CreateConnection();
        var rows = await conn.QueryAsync<PerformanceReviewDto>(
            new CommandDefinition(
                sql,
                new { query.EmployeeId, UseScope = useScope, ScopedIds = scopedIds },
                cancellationToken: cancellationToken));
        return rows.AsList();
    }
}

public sealed record CreatePerformanceReviewCommand(
    Guid EmployeeId,
    string CycleLabel,
    Guid? ReviewerEmployeeId = null) : ICommand<Guid>;

public sealed class CreatePerformanceReviewCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<CreatePerformanceReviewCommand, Guid>
{
    public async Task<Guid> HandleAsync(CreatePerformanceReviewCommand command, CancellationToken cancellationToken = default)
    {
        var emp = await db.Employees.FirstOrDefaultAsync(e => e.Id == command.EmployeeId && e.IsActive, cancellationToken)
            ?? throw new NotFoundException($"Active employee '{command.EmployeeId}' was not found.");

        var review = new PerformanceReview
        {
            EmployeeId = emp.Id,
            ReviewerEmployeeId = command.ReviewerEmployeeId ?? emp.ManagerId,
            CycleLabel = string.IsNullOrWhiteSpace(command.CycleLabel) ? "FY 2026 Annual" : command.CycleLabel.Trim(),
            Status = ReviewStatus.Draft,
        };

        db.PerformanceReviews.Add(review);
        await db.SaveChangesAsync(cancellationToken);
        return review.Id;
    }
}

public sealed record SubmitSelfReviewCommand(
    Guid ReviewId,
    int SelfRating,
    string SelfSummary) : ICommand<bool>;

public sealed class SubmitSelfReviewCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<SubmitSelfReviewCommand, bool>
{
    public async Task<bool> HandleAsync(SubmitSelfReviewCommand command, CancellationToken cancellationToken = default)
    {
        var review = await db.PerformanceReviews.FirstOrDefaultAsync(r => r.Id == command.ReviewId, cancellationToken)
            ?? throw new NotFoundException($"Performance review '{command.ReviewId}' was not found.");

        if (command.SelfRating is < 1 or > 5)
        {
            throw new BusinessRuleException("Self rating must be between 1 and 5.");
        }
        if (string.IsNullOrWhiteSpace(command.SelfSummary))
        {
            throw new BusinessRuleException("Self assessment summary is required.");
        }

        review.SelfRating = command.SelfRating;
        review.SelfSummary = command.SelfSummary.Trim();
        review.Status = ReviewStatus.SelfSubmitted;
        review.SubmittedAtUtc = DateTime.UtcNow;
        review.UpdatedAtUtc = DateTime.UtcNow;

        await db.SaveChangesAsync(cancellationToken);
        return true;
    }
}

public sealed record CompleteManagerReviewCommand(
    Guid ReviewId,
    int ManagerRating,
    string ManagerFeedback,
    decimal? ProposedSalaryIncreasePercent,
    bool ApplySalaryIncrease,
    string CompletedByName) : ICommand<bool>;

public sealed class CompleteManagerReviewCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<CompleteManagerReviewCommand, bool>
{
    public async Task<bool> HandleAsync(CompleteManagerReviewCommand command, CancellationToken cancellationToken = default)
    {
        var review = await db.PerformanceReviews
            .Include(r => r.Employee)
            .FirstOrDefaultAsync(r => r.Id == command.ReviewId, cancellationToken)
            ?? throw new NotFoundException($"Performance review '{command.ReviewId}' was not found.");

        if (command.ManagerRating is < 1 or > 5)
        {
            throw new BusinessRuleException("Manager rating must be between 1 and 5.");
        }
        if (string.IsNullOrWhiteSpace(command.ManagerFeedback))
        {
            throw new BusinessRuleException("Manager feedback is required to finalize the review.");
        }

        review.ManagerRating = command.ManagerRating;
        review.ManagerFeedback = command.ManagerFeedback.Trim();
        review.ProposedSalaryIncreasePercent = command.ProposedSalaryIncreasePercent;
        review.Status = ReviewStatus.Completed;
        review.CompletedAtUtc = DateTime.UtcNow;
        review.UpdatedAtUtc = DateTime.UtcNow;

        if (command.ApplySalaryIncrease &&
            command.ProposedSalaryIncreasePercent.HasValue &&
            command.ProposedSalaryIncreasePercent.Value > 0 &&
            review.Employee is not null)
        {
            var prev = review.Employee.BaseSalary;
            var next = decimal.Round(prev * (1m + command.ProposedSalaryIncreasePercent.Value / 100m), 2);
            review.Employee.BaseSalary = next;
            review.Employee.UpdatedAtUtc = DateTime.UtcNow;

            db.SalaryRevisions.Add(new SalaryRevision
            {
                EmployeeId = review.Employee.Id,
                PreviousSalary = prev,
                NewSalary = next,
                EffectiveDate = DateOnly.FromDateTime(DateTime.UtcNow),
                Reason = $"Performance Calibration ({review.CycleLabel}: {command.ProposedSalaryIncreasePercent.Value:0.##}%)",
                ChangedBy = string.IsNullOrWhiteSpace(command.CompletedByName) ? "HR Reviewer" : command.CompletedByName.Trim(),
            });
        }

        await db.SaveChangesAsync(cancellationToken);
        return true;
    }
}

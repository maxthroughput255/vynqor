using Dapper;
using Hrms.Application.Abstractions.CQRS;
using Hrms.Application.Abstractions.Data;
using Hrms.Application.Common;
using Hrms.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace Hrms.Application.Features.Performance;

public sealed class OneOnOneMeetingDto
{
    public Guid Id { get; init; }
    public Guid EmployeeId { get; init; }
    public string EmployeeName { get; init; } = string.Empty;
    public Guid ManagerEmployeeId { get; init; }
    public string ManagerName { get; init; } = string.Empty;
    public DateTime MeetingDate { get; init; }
    public string Agenda { get; init; } = string.Empty;
    public string ActionItems { get; init; } = string.Empty;
    public int MoodRating { get; init; }
    public string Status { get; init; } = string.Empty;
}

public sealed class Feedback360Dto
{
    public Guid Id { get; init; }
    public Guid SubjectEmployeeId { get; init; }
    public string SubjectEmployeeName { get; init; } = string.Empty;
    public Guid ReviewerEmployeeId { get; init; }
    public string ReviewerEmployeeName { get; init; } = string.Empty;
    public string RelationshipType { get; init; } = string.Empty;
    public string CycleLabel { get; init; } = string.Empty;
    public int Rating { get; init; }
    public string Strengths { get; init; } = string.Empty;
    public string GrowthAreas { get; init; } = string.Empty;
    public bool IsAnonymous { get; init; }
    public DateTime CreatedAtUtc { get; init; }
}

public sealed record GetOneOnOneMeetingsQuery(Guid? EmployeeId = null) : IQuery<IReadOnlyList<OneOnOneMeetingDto>>;

public sealed class GetOneOnOneMeetingsQueryHandler(IDbConnectionFactory connectionFactory)
    : IQueryHandler<GetOneOnOneMeetingsQuery, IReadOnlyList<OneOnOneMeetingDto>>
{
    public async Task<IReadOnlyList<OneOnOneMeetingDto>> HandleAsync(GetOneOnOneMeetingsQuery query, CancellationToken ct = default)
    {
        using var conn = connectionFactory.CreateConnection();
        const string sql = """
            SELECT
                m.Id, m.EmployeeId, e.FullName AS EmployeeName,
                m.ManagerEmployeeId, mgr.FullName AS ManagerName,
                m.MeetingDate, m.Agenda, m.ActionItems, m.MoodRating, m.Status
            FROM OneOnOneMeetings m
            INNER JOIN Employees e ON e.Id = m.EmployeeId
            INNER JOIN Employees mgr ON mgr.Id = m.ManagerEmployeeId
            WHERE (@EmployeeId IS NULL OR m.EmployeeId = @EmployeeId OR m.ManagerEmployeeId = @EmployeeId)
            ORDER BY m.MeetingDate DESC;
            """;
        var rows = await conn.QueryAsync<OneOnOneMeetingDto>(new CommandDefinition(sql, new { query.EmployeeId }, cancellationToken: ct));
        return rows.ToList();
    }
}

public sealed record CreateOneOnOneCommand(
    Guid EmployeeId,
    Guid ManagerEmployeeId,
    DateOnly MeetingDate,
    string Agenda,
    string? ActionItems,
    int MoodRating
) : ICommand<Guid>;

public sealed class CreateOneOnOneCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<CreateOneOnOneCommand, Guid>
{
    public async Task<Guid> HandleAsync(CreateOneOnOneCommand cmd, CancellationToken ct = default)
    {
        if (cmd.EmployeeId == cmd.ManagerEmployeeId)
        {
            throw new BusinessRuleException("1-on-1 participant and coach must be different people.");
        }
        if (string.IsNullOrWhiteSpace(cmd.Agenda))
        {
            throw new BusinessRuleException("Provide an agenda for the 1-on-1 session.");
        }
        if (cmd.MoodRating is < 1 or > 5)
        {
            throw new BusinessRuleException("Sentiment rating must be between 1 and 5.");
        }

        var meeting = new OneOnOneMeeting
        {
            EmployeeId = cmd.EmployeeId,
            ManagerEmployeeId = cmd.ManagerEmployeeId,
            MeetingDate = cmd.MeetingDate,
            Agenda = cmd.Agenda.Trim(),
            ActionItems = (cmd.ActionItems ?? string.Empty).Trim(),
            MoodRating = cmd.MoodRating,
            Status = "Scheduled",
        };
        db.OneOnOneMeetings.Add(meeting);
        await db.SaveChangesAsync(ct);
        return meeting.Id;
    }
}

public sealed record CompleteOneOnOneCommand(Guid MeetingId, string? ActionItems, int MoodRating) : ICommand<string>;

public sealed class CompleteOneOnOneCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<CompleteOneOnOneCommand, string>
{
    public async Task<string> HandleAsync(CompleteOneOnOneCommand cmd, CancellationToken ct = default)
    {
        var row = await db.OneOnOneMeetings.FirstOrDefaultAsync(m => m.Id == cmd.MeetingId, ct)
            ?? throw new NotFoundException($"1-on-1 meeting '{cmd.MeetingId}' was not found.");
        row.Status = "Completed";
        if (!string.IsNullOrWhiteSpace(cmd.ActionItems))
        {
            row.ActionItems = cmd.ActionItems.Trim();
        }
        if (cmd.MoodRating is >= 1 and <= 5)
        {
            row.MoodRating = cmd.MoodRating;
        }
        row.UpdatedAtUtc = DateTime.UtcNow;
        await db.SaveChangesAsync(ct);
        return row.Status;
    }
}

public sealed record GetFeedback360Query(Guid? SubjectEmployeeId = null) : IQuery<IReadOnlyList<Feedback360Dto>>;

public sealed class GetFeedback360QueryHandler(IDbConnectionFactory connectionFactory)
    : IQueryHandler<GetFeedback360Query, IReadOnlyList<Feedback360Dto>>
{
    public async Task<IReadOnlyList<Feedback360Dto>> HandleAsync(GetFeedback360Query query, CancellationToken ct = default)
    {
        using var conn = connectionFactory.CreateConnection();
        const string sql = """
            SELECT
                f.Id, f.SubjectEmployeeId, s.FullName AS SubjectEmployeeName,
                f.ReviewerEmployeeId,
                CASE WHEN f.IsAnonymous = 1 THEN 'Confidential Peer' ELSE r.FullName END AS ReviewerEmployeeName,
                f.RelationshipType, f.CycleLabel, f.Rating, f.Strengths, f.GrowthAreas, f.IsAnonymous, f.CreatedAtUtc
            FROM Feedback360Entries f
            INNER JOIN Employees s ON s.Id = f.SubjectEmployeeId
            INNER JOIN Employees r ON r.Id = f.ReviewerEmployeeId
            WHERE (@SubjectEmployeeId IS NULL OR f.SubjectEmployeeId = @SubjectEmployeeId)
            ORDER BY f.CreatedAtUtc DESC;
            """;
        var rows = await conn.QueryAsync<Feedback360Dto>(new CommandDefinition(sql, new { query.SubjectEmployeeId }, cancellationToken: ct));
        return rows.ToList();
    }
}

public sealed record SubmitFeedback360Command(
    Guid SubjectEmployeeId,
    Guid ReviewerEmployeeId,
    string RelationshipType,
    string CycleLabel,
    int Rating,
    string Strengths,
    string? GrowthAreas,
    bool IsAnonymous
) : ICommand<Guid>;

public sealed class SubmitFeedback360CommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<SubmitFeedback360Command, Guid>
{
    public async Task<Guid> HandleAsync(SubmitFeedback360Command cmd, CancellationToken ct = default)
    {
        if (cmd.SubjectEmployeeId == cmd.ReviewerEmployeeId)
        {
            throw new BusinessRuleException("Self-nominations cannot be submitted as 360 peer feedback.");
        }
        if (cmd.Rating is < 1 or > 5)
        {
            throw new BusinessRuleException("Rating must be between 1 and 5.");
        }
        if (string.IsNullOrWhiteSpace(cmd.Strengths))
        {
            throw new BusinessRuleException("Highlight observed strengths for 360 feedback.");
        }

        var entry = new Feedback360Entry
        {
            SubjectEmployeeId = cmd.SubjectEmployeeId,
            ReviewerEmployeeId = cmd.ReviewerEmployeeId,
            RelationshipType = string.IsNullOrWhiteSpace(cmd.RelationshipType) ? "Peer" : cmd.RelationshipType.Trim(),
            CycleLabel = string.IsNullOrWhiteSpace(cmd.CycleLabel) ? "FY 2026 Q4" : cmd.CycleLabel.Trim(),
            Rating = cmd.Rating,
            Strengths = cmd.Strengths.Trim(),
            GrowthAreas = (cmd.GrowthAreas ?? string.Empty).Trim(),
            IsAnonymous = cmd.IsAnonymous,
        };
        db.Feedback360Entries.Add(entry);
        await db.SaveChangesAsync(ct);
        return entry.Id;
    }
}

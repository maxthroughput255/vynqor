using Dapper;
using Hrms.Application.Abstractions.CQRS;
using Hrms.Application.Abstractions.Data;
using Hrms.Application.Common;
using Hrms.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace Hrms.Application.Features.Engagement;

public sealed class PulseSurveySummaryDto
{
    public Guid Id { get; init; }
    public string Title { get; init; } = string.Empty;
    public string Question { get; init; } = string.Empty;
    public bool IsActive { get; init; }
    public string CreatedByName { get; init; } = string.Empty;
    public DateTime CreatedAtUtc { get; init; }
    public int ResponseCount { get; init; }
    public double AverageScore { get; init; }
    public int EnpsScore { get; init; }
    public int? MyScore { get; init; }
}

public sealed record GetPulseSurveysQuery(Guid? CurrentEmployeeId = null)
    : IQuery<IReadOnlyList<PulseSurveySummaryDto>>;

public sealed class GetPulseSurveysQueryHandler(IDbConnectionFactory connectionFactory)
    : IQueryHandler<GetPulseSurveysQuery, IReadOnlyList<PulseSurveySummaryDto>>
{
    private sealed class SurveyRawRow
    {
        public Guid Id { get; init; }
        public string Title { get; init; } = string.Empty;
        public string Question { get; init; } = string.Empty;
        public bool IsActive { get; init; }
        public string CreatedByName { get; init; } = string.Empty;
        public DateTime CreatedAtUtc { get; init; }
    }

    private sealed class SurveyResponseRawRow
    {
        public Guid SurveyId { get; init; }
        public Guid EmployeeId { get; init; }
        public int Score { get; init; }
    }

    public async Task<IReadOnlyList<PulseSurveySummaryDto>> HandleAsync(
        GetPulseSurveysQuery query,
        CancellationToken cancellationToken = default)
    {
        const string sql = """
            SELECT Id, Title, Question, IsActive, CreatedByName, CreatedAtUtc
            FROM PulseSurveys
            ORDER BY IsActive DESC, CreatedAtUtc DESC;

            SELECT SurveyId, EmployeeId, Score
            FROM PulseSurveyResponses;
            """;

        using var conn = connectionFactory.CreateConnection();
        using var multi = await conn.QueryMultipleAsync(new CommandDefinition(sql, cancellationToken: cancellationToken));

        var surveys = (await multi.ReadAsync<SurveyRawRow>()).AsList();
        var responses = (await multi.ReadAsync<SurveyResponseRawRow>()).AsList();

        return surveys.Select(s =>
        {
            var rel = responses.Where(r => r.SurveyId == s.Id).ToList();
            var count = rel.Count;
            var avg = count > 0 ? Math.Round(rel.Average(r => r.Score), 2) : 0;
            var promoters = count > 0 ? rel.Count(r => r.Score == 5) * 100.0 / count : 0;
            var detractors = count > 0 ? rel.Count(r => r.Score <= 3) * 100.0 / count : 0;
            var enps = count > 0 ? (int)Math.Round(promoters - detractors) : 0;
            var mine = query.CurrentEmployeeId.HasValue
                ? rel.FirstOrDefault(r => r.EmployeeId == query.CurrentEmployeeId.Value)?.Score
                : null;

            return new PulseSurveySummaryDto
            {
                Id = s.Id,
                Title = s.Title,
                Question = s.Question,
                IsActive = s.IsActive,
                CreatedByName = s.CreatedByName,
                CreatedAtUtc = s.CreatedAtUtc,
                ResponseCount = count,
                AverageScore = avg,
                EnpsScore = enps,
                MyScore = mine,
            };
        }).ToList();
    }
}

public sealed record CreatePulseSurveyCommand(string Title, string Question, string CreatedByName) : ICommand<Guid>;

public sealed class CreatePulseSurveyCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<CreatePulseSurveyCommand, Guid>
{
    public async Task<Guid> HandleAsync(CreatePulseSurveyCommand command, CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(command.Title) || string.IsNullOrWhiteSpace(command.Question))
        {
            throw new BusinessRuleException("Survey title and question are required.");
        }

        var survey = new PulseSurvey
        {
            Title = command.Title.Trim(),
            Question = command.Question.Trim(),
            IsActive = true,
            CreatedByName = command.CreatedByName,
        };
        db.PulseSurveys.Add(survey);
        await db.SaveChangesAsync(cancellationToken);
        return survey.Id;
    }
}

public sealed record SubmitPulseResponseCommand(Guid SurveyId, Guid EmployeeId, int Score, string? Comment) : ICommand<bool>;

public sealed class SubmitPulseResponseCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<SubmitPulseResponseCommand, bool>
{
    public async Task<bool> HandleAsync(SubmitPulseResponseCommand command, CancellationToken cancellationToken = default)
    {
        if (command.Score is < 1 or > 5)
        {
            throw new BusinessRuleException("Pulse score must be between 1 and 5.");
        }

        var survey = await db.PulseSurveys.FirstOrDefaultAsync(s => s.Id == command.SurveyId, cancellationToken)
            ?? throw new NotFoundException($"Survey '{command.SurveyId}' was not found.");
        if (!survey.IsActive)
        {
            throw new BusinessRuleException("This pulse survey is closed.");
        }

        var existing = await db.PulseSurveyResponses.FirstOrDefaultAsync(
            r => r.SurveyId == command.SurveyId && r.EmployeeId == command.EmployeeId,
            cancellationToken);

        if (existing is not null)
        {
            existing.Score = command.Score;
            existing.Comment = string.IsNullOrWhiteSpace(command.Comment) ? null : command.Comment.Trim();
            existing.UpdatedAtUtc = DateTime.UtcNow;
        }
        else
        {
            db.PulseSurveyResponses.Add(new PulseSurveyResponse
            {
                SurveyId = command.SurveyId,
                EmployeeId = command.EmployeeId,
                Score = command.Score,
                Comment = string.IsNullOrWhiteSpace(command.Comment) ? null : command.Comment.Trim(),
            });
        }

        await db.SaveChangesAsync(cancellationToken);
        return true;
    }
}

public sealed class PeerKudoDto
{
    public Guid Id { get; init; }
    public Guid FromEmployeeId { get; init; }
    public string FromEmployeeName { get; init; } = string.Empty;
    public Guid ToEmployeeId { get; init; }
    public string ToEmployeeName { get; init; } = string.Empty;
    public string ToDepartmentName { get; init; } = string.Empty;
    public string BadgeCategory { get; init; } = string.Empty;
    public string Message { get; init; } = string.Empty;
    public DateTime CreatedAtUtc { get; init; }
}

public sealed record GetPeerKudosQuery() : IQuery<IReadOnlyList<PeerKudoDto>>;

public sealed class GetPeerKudosQueryHandler(IDbConnectionFactory connectionFactory)
    : IQueryHandler<GetPeerKudosQuery, IReadOnlyList<PeerKudoDto>>
{
    public async Task<IReadOnlyList<PeerKudoDto>> HandleAsync(
        GetPeerKudosQuery query,
        CancellationToken cancellationToken = default)
    {
        const string sql = """
            SELECT
                k.Id,
                k.FromEmployeeId,
                fromEmp.FullName AS FromEmployeeName,
                k.ToEmployeeId,
                toEmp.FullName AS ToEmployeeName,
                d.Name AS ToDepartmentName,
                k.BadgeCategory,
                k.Message,
                k.CreatedAtUtc
            FROM PeerKudos k
            INNER JOIN Employees fromEmp ON fromEmp.Id = k.FromEmployeeId
            INNER JOIN Employees toEmp ON toEmp.Id = k.ToEmployeeId
            INNER JOIN Departments d ON d.Id = toEmp.DepartmentId
            ORDER BY k.CreatedAtUtc DESC;
            """;

        using var conn = connectionFactory.CreateConnection();
        var rows = await conn.QueryAsync<PeerKudoDto>(new CommandDefinition(sql, cancellationToken: cancellationToken));
        return rows.AsList();
    }
}

public sealed record SendPeerKudoCommand(
    Guid FromEmployeeId,
    Guid ToEmployeeId,
    string BadgeCategory,
    string Message) : ICommand<Guid>;

public sealed class SendPeerKudoCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<SendPeerKudoCommand, Guid>
{
    public async Task<Guid> HandleAsync(SendPeerKudoCommand command, CancellationToken cancellationToken = default)
    {
        if (command.FromEmployeeId == command.ToEmployeeId)
        {
            throw new BusinessRuleException("Select a teammate to recognize.");
        }

        if (string.IsNullOrWhiteSpace(command.Message))
        {
            throw new BusinessRuleException("Recognition message is required.");
        }

        var recipient = await db.Employees.FirstOrDefaultAsync(e => e.Id == command.ToEmployeeId && e.IsActive, cancellationToken)
            ?? throw new BusinessRuleException("Recipient employee must be active.");
        var senderEmp = await db.Employees.FirstOrDefaultAsync(e => e.Id == command.FromEmployeeId, cancellationToken)
            ?? throw new NotFoundException("Sender employee profile not found.");

        var kudo = new PeerKudo
        {
            FromEmployeeId = command.FromEmployeeId,
            ToEmployeeId = command.ToEmployeeId,
            BadgeCategory = string.IsNullOrWhiteSpace(command.BadgeCategory) ? "Team Player" : command.BadgeCategory.Trim(),
            Message = command.Message.Trim(),
        };
        db.PeerKudos.Add(kudo);

        var recipientUserId = await db.UserAccounts
            .Where(u => u.EmployeeId == command.ToEmployeeId && u.IsActive)
            .Select(u => (Guid?)u.Id)
            .FirstOrDefaultAsync(cancellationToken);
        if (recipientUserId.HasValue)
        {
            db.Notifications.Add(new WorkspaceNotification
            {
                RecipientUserId = recipientUserId.Value,
                Title = $"{senderEmp.FullName} sent you Kudos!",
                Message = $"[{kudo.BadgeCategory}] {kudo.Message}",
                Category = "Engagement",
                Severity = "Success",
                TargetSection = "engagement",
                TargetEntityId = kudo.Id.ToString(),
            });
        }

        await db.SaveChangesAsync(cancellationToken);
        return kudo.Id;
    }
}

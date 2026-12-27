using Dapper;
using Hrms.Application.Abstractions.CQRS;
using Hrms.Application.Abstractions.Data;
using Hrms.Application.Common;
using Hrms.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace Hrms.Application.Features.Engagement;

public sealed class SocialFeedItemDto
{
    public string TargetType { get; init; } = string.Empty;
    public string TargetKey { get; init; } = string.Empty;
    public string Title { get; init; } = string.Empty;
    public string Category { get; init; } = string.Empty;
    public string AuthorOrMeta { get; init; } = string.Empty;
    public string TimestampLabel { get; init; } = string.Empty;
    public string Body { get; init; } = string.Empty;
    public int CelebrateCount { get; init; }
    public int LikeCount { get; init; }
}

public sealed class HrWikiArticleDto
{
    public Guid Id { get; init; }
    public string Slug { get; init; } = string.Empty;
    public string Title { get; init; } = string.Empty;
    public string Category { get; init; } = string.Empty;
    public string Summary { get; init; } = string.Empty;
    public string ContentBody { get; init; } = string.Empty;
    public string AuthorName { get; init; } = string.Empty;
    public int HelpfulVotes { get; init; }
    public DateTime CreatedAtUtc { get; init; }
}

public sealed class DocumentESignPacketDto
{
    public Guid Id { get; init; }
    public Guid EmployeeId { get; init; }
    public string EmployeeName { get; init; } = string.Empty;
    public string Title { get; init; } = string.Empty;
    public string DocumentCategory { get; init; } = string.Empty;
    public string SignerName { get; init; } = string.Empty;
    public string SignerEmail { get; init; } = string.Empty;
    public string Status { get; init; } = "Pending Signature";
    public string? SignatureText { get; init; }
    public string? Notes { get; init; }
    public DateTime? SignedAtUtc { get; init; }
    public DateTime CreatedAtUtc { get; init; }
}

public sealed class SocialReactionCountRow
{
    public string TargetKey { get; init; } = string.Empty;
    public string ReactionType { get; init; } = string.Empty;
    public int Total { get; init; }
}

public sealed class EmployeeMilestoneRow
{
    public Guid Id { get; init; }
    public string FullName { get; init; } = string.Empty;
    public string Role { get; init; } = string.Empty;
    public string Location { get; init; } = string.Empty;
    public DateTime HireDate { get; init; }
}

public sealed class AnnouncementFeedRow
{
    public Guid Id { get; init; }
    public string Title { get; init; } = string.Empty;
    public string Body { get; init; } = string.Empty;
    public string Category { get; init; } = string.Empty;
    public string PublishedByName { get; init; } = string.Empty;
    public DateTime PublishedAtUtc { get; init; }
}

public sealed record GetSocialFeedQuery : IQuery<IReadOnlyList<SocialFeedItemDto>>;

public sealed class GetSocialFeedQueryHandler(IDbConnectionFactory connectionFactory)
    : IQueryHandler<GetSocialFeedQuery, IReadOnlyList<SocialFeedItemDto>>
{
    public async Task<IReadOnlyList<SocialFeedItemDto>> HandleAsync(
        GetSocialFeedQuery query,
        CancellationToken cancellationToken = default)
    {
        using var conn = connectionFactory.CreateConnection();
        var reactions = (await conn.QueryAsync<SocialReactionCountRow>(
            new CommandDefinition(
                "SELECT TargetKey, ReactionType, COUNT(*) AS Total FROM SocialFeedReactions GROUP BY TargetKey, ReactionType;",
                cancellationToken: cancellationToken))).AsList();

        var employees = (await conn.QueryAsync<EmployeeMilestoneRow>(
            new CommandDefinition(
                "SELECT Id, FullName, Role, Location, HireDate FROM Employees WHERE IsActive = 1 ORDER BY HireDate ASC;",
                cancellationToken: cancellationToken))).AsList();

        var announcements = (await conn.QueryAsync<AnnouncementFeedRow>(
            new CommandDefinition(
                "SELECT Id, Title, Body, Category, PublishedByName, PublishedAtUtc FROM CompanyAnnouncements ORDER BY PublishedAtUtc DESC;",
                cancellationToken: cancellationToken))).AsList();

        int CountFor(string key, string type) =>
            reactions.FirstOrDefault(r => r.TargetKey == key && r.ReactionType == type)?.Total ?? 0;

        var items = new List<SocialFeedItemDto>();
        foreach (var emp in employees.Take(4))
        {
            var years = Math.Max(1, DateTime.UtcNow.Year - emp.HireDate.Year);
            var key = $"milestone:{emp.Id}";
            items.Add(new SocialFeedItemDto
            {
                TargetType = "Milestone",
                TargetKey = key,
                Title = $"{emp.FullName} · {years} Year{(years == 1 ? "" : "s")} Tenure Celebration",
                Category = "Milestone",
                AuthorOrMeta = $"{emp.Role} · {emp.Location}",
                TimestampLabel = $"Joined {emp.HireDate:yyyy-MM-dd}",
                Body = $"Celebrate {emp.FullName}'s milestones and impact with OceanSlate!",
                CelebrateCount = CountFor(key, "Celebrate"),
                LikeCount = CountFor(key, "Like"),
            });
        }

        foreach (var ann in announcements.Take(4))
        {
            var key = $"announcement:{ann.Id}";
            items.Add(new SocialFeedItemDto
            {
                TargetType = "Announcement",
                TargetKey = key,
                Title = ann.Title,
                Category = ann.Category,
                AuthorOrMeta = $"Posted by {ann.PublishedByName}",
                TimestampLabel = ann.PublishedAtUtc.ToString("yyyy-MM-dd"),
                Body = ann.Body,
                CelebrateCount = CountFor(key, "Celebrate"),
                LikeCount = CountFor(key, "Like"),
            });
        }

        return items;
    }
}

public sealed record AddSocialReactionCommand(
    Guid EmployeeId,
    string TargetType,
    string TargetKey,
    string ReactionType,
    string? CommentText = null) : ICommand<Guid>;

public sealed class AddSocialReactionCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<AddSocialReactionCommand, Guid>
{
    private static readonly HashSet<string> AllowedTypes = ["Celebrate", "Like", "Insightful"];

    public async Task<Guid> HandleAsync(AddSocialReactionCommand command, CancellationToken cancellationToken = default)
    {
        if (!AllowedTypes.Contains(command.ReactionType))
        {
            throw new BusinessRuleException("Reaction must be Celebrate, Like, or Insightful.");
        }
        if (string.IsNullOrWhiteSpace(command.TargetKey))
        {
            throw new BusinessRuleException("Target post key is required.");
        }

        var row = new SocialFeedReaction
        {
            EmployeeId = command.EmployeeId,
            TargetType = command.TargetType.Trim(),
            TargetKey = command.TargetKey.Trim(),
            ReactionType = command.ReactionType,
            CommentText = command.CommentText?.Trim(),
        };
        db.SocialFeedReactions.Add(row);
        await db.SaveChangesAsync(cancellationToken);
        return row.Id;
    }
}

public sealed record GetHrWikiArticlesQuery(string? Search = null, string? Category = null)
    : IQuery<IReadOnlyList<HrWikiArticleDto>>;

public sealed class GetHrWikiArticlesQueryHandler(IDbConnectionFactory connectionFactory)
    : IQueryHandler<GetHrWikiArticlesQuery, IReadOnlyList<HrWikiArticleDto>>
{
    public async Task<IReadOnlyList<HrWikiArticleDto>> HandleAsync(
        GetHrWikiArticlesQuery query,
        CancellationToken cancellationToken = default)
    {
        const string sql = """
            SELECT Id, Slug, Title, Category, Summary, ContentBody, AuthorName, HelpfulVotes, CreatedAtUtc
            FROM HrWikiArticles
            WHERE IsPublished = 1
              AND (@Category IS NULL OR Category = @Category)
              AND (
                    @Search IS NULL
                    OR Title LIKE @SearchPattern
                    OR Summary LIKE @SearchPattern
                    OR ContentBody LIKE @SearchPattern
                  )
            ORDER BY HelpfulVotes DESC, CreatedAtUtc DESC;
            """;

        var trimmedSearch = string.IsNullOrWhiteSpace(query.Search) ? null : query.Search.Trim();
        var cat = string.IsNullOrWhiteSpace(query.Category) || query.Category == "All" ? null : query.Category.Trim();
        using var conn = connectionFactory.CreateConnection();
        var rows = await conn.QueryAsync<HrWikiArticleDto>(
            new CommandDefinition(
                sql,
                new { Search = trimmedSearch, SearchPattern = $"%{trimmedSearch}%", Category = cat },
                cancellationToken: cancellationToken));
        return rows.AsList();
    }
}

public sealed record CreateHrWikiArticleCommand(
    string Title,
    string Category,
    string Summary,
    string ContentBody,
    string AuthorName) : ICommand<Guid>;

public sealed class CreateHrWikiArticleCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<CreateHrWikiArticleCommand, Guid>
{
    public async Task<Guid> HandleAsync(CreateHrWikiArticleCommand command, CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(command.Title) || string.IsNullOrWhiteSpace(command.ContentBody))
        {
            throw new BusinessRuleException("Wiki title and article content are required.");
        }

        var slugBase = string.Join("-", command.Title.Trim().ToLowerInvariant()
            .Split([' ', '/', '&'], StringSplitOptions.RemoveEmptyEntries));
        var article = new HrWikiArticle
        {
            Slug = slugBase.Length > 120 ? slugBase[..120] : slugBase,
            Title = command.Title.Trim(),
            Category = string.IsNullOrWhiteSpace(command.Category) ? "General HR" : command.Category.Trim(),
            Summary = string.IsNullOrWhiteSpace(command.Summary) ? command.Title.Trim() : command.Summary.Trim(),
            ContentBody = command.ContentBody.Trim(),
            AuthorName = command.AuthorName,
            HelpfulVotes = 0,
            IsPublished = true,
        };
        db.HrWikiArticles.Add(article);
        await db.SaveChangesAsync(cancellationToken);
        return article.Id;
    }
}

public sealed record VoteWikiHelpfulCommand(Guid ArticleId) : ICommand<int>;

public sealed class VoteWikiHelpfulCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<VoteWikiHelpfulCommand, int>
{
    public async Task<int> HandleAsync(VoteWikiHelpfulCommand command, CancellationToken cancellationToken = default)
    {
        var article = await db.HrWikiArticles.FirstOrDefaultAsync(a => a.Id == command.ArticleId, cancellationToken)
            ?? throw new NotFoundException($"Wiki article '{command.ArticleId}' was not found.");
        article.HelpfulVotes += 1;
        article.UpdatedAtUtc = DateTime.UtcNow;
        await db.SaveChangesAsync(cancellationToken);
        return article.HelpfulVotes;
    }
}

public sealed record GetDocumentESignPacketsQuery(Guid? EmployeeId = null)
    : IQuery<IReadOnlyList<DocumentESignPacketDto>>;

public sealed class GetDocumentESignPacketsQueryHandler(IDbConnectionFactory connectionFactory)
    : IQueryHandler<GetDocumentESignPacketsQuery, IReadOnlyList<DocumentESignPacketDto>>
{
    public async Task<IReadOnlyList<DocumentESignPacketDto>> HandleAsync(
        GetDocumentESignPacketsQuery query,
        CancellationToken cancellationToken = default)
    {
        const string sql = """
            SELECT
                p.Id,
                p.EmployeeId,
                e.FullName AS EmployeeName,
                p.Title,
                p.DocumentCategory,
                p.SignerName,
                p.SignerEmail,
                p.Status,
                p.SignatureText,
                p.Notes,
                p.SignedAtUtc,
                p.CreatedAtUtc
            FROM DocumentESignPackets p
            INNER JOIN Employees e ON e.Id = p.EmployeeId
            WHERE (@EmployeeId IS NULL OR p.EmployeeId = @EmployeeId)
            ORDER BY p.CreatedAtUtc DESC;
            """;

        using var conn = connectionFactory.CreateConnection();
        var rows = await conn.QueryAsync<DocumentESignPacketDto>(
            new CommandDefinition(sql, new { query.EmployeeId }, cancellationToken: cancellationToken));
        return rows.AsList();
    }
}

public sealed record CreateDocumentESignPacketCommand(
    Guid EmployeeId,
    string Title,
    string DocumentCategory,
    string? Notes = null) : ICommand<Guid>;

public sealed class CreateDocumentESignPacketCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<CreateDocumentESignPacketCommand, Guid>
{
    public async Task<Guid> HandleAsync(CreateDocumentESignPacketCommand command, CancellationToken cancellationToken = default)
    {
        var employee = await db.Employees.FirstOrDefaultAsync(e => e.Id == command.EmployeeId, cancellationToken)
            ?? throw new NotFoundException($"Employee '{command.EmployeeId}' was not found.");

        if (string.IsNullOrWhiteSpace(command.Title))
        {
            throw new BusinessRuleException("Document packet title is required.");
        }

        var packet = new DocumentESignPacket
        {
            EmployeeId = employee.Id,
            Title = command.Title.Trim(),
            DocumentCategory = string.IsNullOrWhiteSpace(command.DocumentCategory) ? "Policy Agreement" : command.DocumentCategory.Trim(),
            SignerName = employee.FullName,
            SignerEmail = employee.Email,
            Status = "Pending Signature",
            Notes = command.Notes?.Trim(),
        };
        db.DocumentESignPackets.Add(packet);
        await db.SaveChangesAsync(cancellationToken);
        return packet.Id;
    }
}

public sealed record SignDocumentPacketCommand(
    Guid PacketId,
    bool Accept,
    string SignatureText) : ICommand<string>;

public sealed class SignDocumentPacketCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<SignDocumentPacketCommand, string>
{
    public async Task<string> HandleAsync(SignDocumentPacketCommand command, CancellationToken cancellationToken = default)
    {
        var packet = await db.DocumentESignPackets.FirstOrDefaultAsync(p => p.Id == command.PacketId, cancellationToken)
            ?? throw new NotFoundException($"E-Sign packet '{command.PacketId}' was not found.");

        packet.Status = command.Accept ? "Signed" : "Declined";
        packet.SignatureText = command.Accept
            ? (string.IsNullOrWhiteSpace(command.SignatureText) ? packet.SignerName : command.SignatureText.Trim())
            : null;
        packet.SignedAtUtc = DateTime.UtcNow;
        packet.UpdatedAtUtc = DateTime.UtcNow;

        await db.SaveChangesAsync(cancellationToken);
        return packet.Status;
    }
}

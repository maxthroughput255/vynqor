using System.Text.Json;
using Dapper;
using Hrms.Application.Abstractions.CQRS;
using Hrms.Application.Abstractions.Data;
using Hrms.Domain.Entities;

namespace Hrms.Application.Features.Audit;

public sealed class AuditLogDto
{
    public Guid Id { get; init; }
    public Guid? ActorUserId { get; init; }
    public string ActorName { get; init; } = string.Empty;
    public string ActorRole { get; init; } = string.Empty;
    public string Category { get; init; } = string.Empty;
    public string Action { get; init; } = string.Empty;
    public string TargetType { get; init; } = string.Empty;
    public string? TargetId { get; init; }
    public string? TargetLabel { get; init; }
    public string Summary { get; init; } = string.Empty;
    public string Severity { get; init; } = "Info";
    public string? BeforeJson { get; init; }
    public string? AfterJson { get; init; }
    public DateTime CreatedAtUtc { get; init; }
}

public sealed record GetAuditLogsQuery(
    string? Category = null,
    string? Severity = null,
    string? Search = null,
    int Limit = 200) : IQuery<IReadOnlyList<AuditLogDto>>;

public sealed class GetAuditLogsQueryHandler(IDbConnectionFactory connectionFactory)
    : IQueryHandler<GetAuditLogsQuery, IReadOnlyList<AuditLogDto>>
{
    public async Task<IReadOnlyList<AuditLogDto>> HandleAsync(
        GetAuditLogsQuery query,
        CancellationToken cancellationToken = default)
    {
        var category = string.IsNullOrWhiteSpace(query.Category) || query.Category.Equals("All", StringComparison.OrdinalIgnoreCase)
            ? null
            : query.Category.Trim();

        var severity = string.IsNullOrWhiteSpace(query.Severity) || query.Severity.Equals("All", StringComparison.OrdinalIgnoreCase)
            ? null
            : query.Severity.Trim();

        var searchPattern = string.IsNullOrWhiteSpace(query.Search)
            ? null
            : $"%{query.Search.Trim().ToLowerInvariant()}%";

        const string sql = """
            SELECT
                Id,
                ActorUserId,
                ActorName,
                ActorRole,
                Category,
                Action,
                TargetType,
                TargetId,
                TargetLabel,
                Summary,
                Severity,
                BeforeJson,
                AfterJson,
                CreatedAtUtc
            FROM AuditLogs
            WHERE (@Category IS NULL OR Category = @Category)
              AND (@Severity IS NULL OR Severity = @Severity)
              AND (@SearchPattern IS NULL OR (
                    LOWER(Summary) LIKE @SearchPattern
                    OR LOWER(ActorName) LIKE @SearchPattern
                    OR LOWER(Action) LIKE @SearchPattern
                    OR LOWER(TargetType) LIKE @SearchPattern
                    OR LOWER(COALESCE(TargetLabel, '')) LIKE @SearchPattern
              ))
            ORDER BY CreatedAtUtc DESC;
            """;

        using var conn = connectionFactory.CreateConnection();
        var rows = await conn.QueryAsync<AuditLogDto>(
            new CommandDefinition(
                sql,
                new { Category = category, Severity = severity, SearchPattern = searchPattern },
                cancellationToken: cancellationToken));

        var limit = Math.Clamp(query.Limit, 1, 500);
        return rows.Take(limit).ToList();
    }
}

public sealed record RecordAuditLogCommand(
    Guid? ActorUserId,
    string ActorName,
    string ActorRole,
    string Category,
    string Action,
    string TargetType,
    string? TargetId,
    string? TargetLabel,
    string Summary,
    string Severity = "Info",
    object? BeforeState = null,
    object? AfterState = null) : ICommand<Guid>;

public sealed class RecordAuditLogCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<RecordAuditLogCommand, Guid>
{
    public async Task<Guid> HandleAsync(
        RecordAuditLogCommand command,
        CancellationToken cancellationToken = default)
    {
        var summary = command.Summary.Trim();
        if (summary.Length > 500)
        {
            summary = summary[..500];
        }

        var entry = new AuditLog
        {
            ActorUserId = command.ActorUserId,
            ActorName = string.IsNullOrWhiteSpace(command.ActorName) ? "System" : command.ActorName.Trim(),
            ActorRole = string.IsNullOrWhiteSpace(command.ActorRole) ? "System" : command.ActorRole.Trim(),
            Category = command.Category.Trim(),
            Action = command.Action.Trim(),
            TargetType = command.TargetType.Trim(),
            TargetId = command.TargetId?.Trim(),
            TargetLabel = command.TargetLabel?.Trim(),
            Summary = summary,
            Severity = string.IsNullOrWhiteSpace(command.Severity) ? "Info" : command.Severity.Trim(),
            BeforeJson = command.BeforeState is null ? null : JsonSerializer.Serialize(command.BeforeState),
            AfterJson = command.AfterState is null ? null : JsonSerializer.Serialize(command.AfterState),
        };

        db.AuditLogs.Add(entry);
        await db.SaveChangesAsync(cancellationToken);
        return entry.Id;
    }
}

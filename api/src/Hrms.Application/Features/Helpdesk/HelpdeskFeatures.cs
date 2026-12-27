using Dapper;
using Hrms.Application.Abstractions.CQRS;
using Hrms.Application.Abstractions.Data;
using Hrms.Application.Common;
using Hrms.Domain.Entities;
using Hrms.Domain.Enums;
using Microsoft.EntityFrameworkCore;

namespace Hrms.Application.Features.Helpdesk;

public sealed class HrTicketDto
{
    public Guid Id { get; init; }
    public string TicketNumber { get; init; } = string.Empty;
    public Guid EmployeeId { get; init; }
    public string RequesterName { get; init; } = string.Empty;
    public string RequesterCode { get; init; } = string.Empty;
    public string Title { get; init; } = string.Empty;
    public string Category { get; init; } = string.Empty;
    public string Priority { get; init; } = string.Empty;
    public string Status { get; init; } = string.Empty;
    public string Description { get; init; } = string.Empty;
    public string? ResolutionNote { get; init; }
    public DateTime? ResolvedAtUtc { get; init; }
    public DateTime CreatedAtUtc { get; init; }
}

public sealed record GetHrTicketsQuery(Guid? EmployeeId = null) : IQuery<IReadOnlyList<HrTicketDto>>;

public sealed class GetHrTicketsQueryHandler(IDbConnectionFactory connectionFactory)
    : IQueryHandler<GetHrTicketsQuery, IReadOnlyList<HrTicketDto>>
{
    public async Task<IReadOnlyList<HrTicketDto>> HandleAsync(
        GetHrTicketsQuery query,
        CancellationToken cancellationToken = default)
    {
        const string sql = """
            SELECT
                t.Id,
                t.TicketNumber,
                t.EmployeeId,
                e.FullName AS RequesterName,
                e.EmployeeCode AS RequesterCode,
                t.Title,
                t.Category,
                CASE t.Priority
                    WHEN 0 THEN 'Low'
                    WHEN 1 THEN 'Normal'
                    WHEN 2 THEN 'High'
                    ELSE 'Urgent'
                END AS Priority,
                CASE t.Status
                    WHEN 0 THEN 'Open'
                    WHEN 1 THEN 'InProgress'
                    WHEN 2 THEN 'Resolved'
                    ELSE 'Closed'
                END AS Status,
                t.Description,
                t.ResolutionNote,
                t.ResolvedAtUtc,
                t.CreatedAtUtc
            FROM HrTickets t
            INNER JOIN Employees e ON e.Id = t.EmployeeId
            WHERE (@EmployeeId IS NULL OR t.EmployeeId = @EmployeeId)
            ORDER BY t.CreatedAtUtc DESC;
            """;

        using var conn = connectionFactory.CreateConnection();
        var rows = await conn.QueryAsync<HrTicketDto>(
            new CommandDefinition(sql, new { query.EmployeeId }, cancellationToken: cancellationToken));
        return rows.AsList();
    }
}

public sealed record CreateHrTicketCommand(
    Guid EmployeeId,
    string Title,
    string Category,
    TicketPriority Priority,
    string Description) : ICommand<Guid>;

public sealed class CreateHrTicketCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<CreateHrTicketCommand, Guid>
{
    public async Task<Guid> HandleAsync(CreateHrTicketCommand command, CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(command.Title) || string.IsNullOrWhiteSpace(command.Description))
        {
            throw new BusinessRuleException("Ticket title and description are required.");
        }

        var exists = await db.Employees.AnyAsync(e => e.Id == command.EmployeeId, cancellationToken);
        if (!exists)
        {
            throw new NotFoundException($"Employee '{command.EmployeeId}' was not found.");
        }

        var count = await db.HrTickets.CountAsync(cancellationToken);
        var ticketNumber = $"TKT-{1001 + count}";
        while (await db.HrTickets.AnyAsync(t => t.TicketNumber == ticketNumber, cancellationToken))
        {
            count += 1;
            ticketNumber = $"TKT-{1001 + count}";
        }

        var ticket = new HrTicket
        {
            TicketNumber = ticketNumber,
            EmployeeId = command.EmployeeId,
            Title = command.Title.Trim(),
            Category = string.IsNullOrWhiteSpace(command.Category) ? "General HR" : command.Category.Trim(),
            Priority = command.Priority,
            Status = TicketStatus.Open,
            Description = command.Description.Trim(),
        };

        db.HrTickets.Add(ticket);
        await db.SaveChangesAsync(cancellationToken);
        return ticket.Id;
    }
}

public sealed record UpdateHrTicketCommand(Guid TicketId, TicketStatus Status, string? ResolutionNote) : ICommand<bool>;

public sealed class UpdateHrTicketCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<UpdateHrTicketCommand, bool>
{
    public async Task<bool> HandleAsync(UpdateHrTicketCommand command, CancellationToken cancellationToken = default)
    {
        var ticket = await db.HrTickets.FirstOrDefaultAsync(t => t.Id == command.TicketId, cancellationToken)
            ?? throw new NotFoundException($"Ticket '{command.TicketId}' was not found.");

        ticket.Status = command.Status;
        ticket.ResolutionNote = string.IsNullOrWhiteSpace(command.ResolutionNote)
            ? ticket.ResolutionNote
            : command.ResolutionNote.Trim();

        if (command.Status is TicketStatus.Resolved or TicketStatus.Closed)
        {
            ticket.ResolvedAtUtc ??= DateTime.UtcNow;
        }
        ticket.UpdatedAtUtc = DateTime.UtcNow;

        var recipientUserId = await db.UserAccounts
            .Where(u => u.EmployeeId == ticket.EmployeeId && u.IsActive)
            .Select(u => (Guid?)u.Id)
            .FirstOrDefaultAsync(cancellationToken);

        if (recipientUserId.HasValue)
        {
            db.Notifications.Add(new WorkspaceNotification
            {
                RecipientUserId = recipientUserId.Value,
                Title = $"Helpdesk Ticket {ticket.TicketNumber} Updated",
                Message = $"Status changed to {command.Status}: {ticket.Title}",
                Category = "Helpdesk",
                Severity = command.Status == TicketStatus.Resolved ? "Success" : "Info",
                TargetSection = "helpdesk",
                TargetEntityId = ticket.Id.ToString(),
            });
        }

        await db.SaveChangesAsync(cancellationToken);
        return true;
    }
}

public sealed class CompanyAnnouncementDto
{
    public Guid Id { get; init; }
    public string Title { get; init; } = string.Empty;
    public string Body { get; init; } = string.Empty;
    public string Category { get; init; } = string.Empty;
    public bool IsPinned { get; init; }
    public string PublishedByName { get; init; } = string.Empty;
    public DateTime PublishedAtUtc { get; init; }
}

public sealed record GetAnnouncementsQuery() : IQuery<IReadOnlyList<CompanyAnnouncementDto>>;

public sealed class GetAnnouncementsQueryHandler(IDbConnectionFactory connectionFactory)
    : IQueryHandler<GetAnnouncementsQuery, IReadOnlyList<CompanyAnnouncementDto>>
{
    public async Task<IReadOnlyList<CompanyAnnouncementDto>> HandleAsync(
        GetAnnouncementsQuery query,
        CancellationToken cancellationToken = default)
    {
        const string sql = """
            SELECT
                Id,
                Title,
                Body,
                Category,
                IsPinned,
                PublishedByName,
                PublishedAtUtc
            FROM CompanyAnnouncements
            ORDER BY IsPinned DESC, PublishedAtUtc DESC;
            """;

        using var conn = connectionFactory.CreateConnection();
        var rows = await conn.QueryAsync<CompanyAnnouncementDto>(
            new CommandDefinition(sql, cancellationToken: cancellationToken));
        return rows.AsList();
    }
}

public sealed record CreateAnnouncementCommand(
    string Title,
    string Body,
    string Category,
    bool IsPinned,
    string PublishedByName) : ICommand<Guid>;

public sealed class CreateAnnouncementCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<CreateAnnouncementCommand, Guid>
{
    public async Task<Guid> HandleAsync(CreateAnnouncementCommand command, CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(command.Title) || string.IsNullOrWhiteSpace(command.Body))
        {
            throw new BusinessRuleException("Announcement title and body are required.");
        }

        var item = new CompanyAnnouncement
        {
            Title = command.Title.Trim(),
            Body = command.Body.Trim(),
            Category = string.IsNullOrWhiteSpace(command.Category) ? "Company News" : command.Category.Trim(),
            IsPinned = command.IsPinned,
            PublishedByName = command.PublishedByName,
            PublishedAtUtc = DateTime.UtcNow,
        };

        db.CompanyAnnouncements.Add(item);
        await db.SaveChangesAsync(cancellationToken);
        return item.Id;
    }
}

public sealed record DeleteAnnouncementCommand(Guid Id) : ICommand<bool>;

public sealed class DeleteAnnouncementCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<DeleteAnnouncementCommand, bool>
{
    public async Task<bool> HandleAsync(DeleteAnnouncementCommand command, CancellationToken cancellationToken = default)
    {
        var item = await db.CompanyAnnouncements.FirstOrDefaultAsync(a => a.Id == command.Id, cancellationToken)
            ?? throw new NotFoundException($"Announcement '{command.Id}' was not found.");

        db.CompanyAnnouncements.Remove(item);
        await db.SaveChangesAsync(cancellationToken);
        return true;
    }
}

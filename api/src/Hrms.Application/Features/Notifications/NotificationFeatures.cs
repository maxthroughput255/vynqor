using System.Text.Json;
using Dapper;
using Hrms.Application.Abstractions.CQRS;
using Hrms.Application.Abstractions.Data;
using Hrms.Application.Common;
using Hrms.Domain.Entities;
using Hrms.Domain.Enums;
using Microsoft.EntityFrameworkCore;

namespace Hrms.Application.Features.Notifications;

public sealed class NotificationDto
{
    public Guid Id { get; init; }
    public Guid RecipientUserId { get; init; }
    public string Title { get; init; } = string.Empty;
    public string Message { get; init; } = string.Empty;
    public string Category { get; init; } = string.Empty;
    public string Severity { get; init; } = "Info";
    public string? TargetSection { get; init; }
    public string? TargetEntityId { get; init; }
    public bool IsRead { get; init; }
    public DateTime? ReadAtUtc { get; init; }
    public DateTime CreatedAtUtc { get; init; }
}

public sealed record NotificationFeedResponseDto(
    IReadOnlyList<NotificationDto> Items,
    int UnreadCount);

public sealed record ComplianceSweepResultDto(
    int AlertsGenerated,
    int DocumentsChecked,
    int LeaveRequestsChecked,
    int OnboardingChecked,
    DateTime ExecutedAtUtc);

public sealed record GetMyNotificationsQuery(
    Guid UserId,
    bool UnreadOnly = false,
    string? Category = null) : IQuery<NotificationFeedResponseDto>;

public sealed class GetMyNotificationsQueryHandler(IDbConnectionFactory connectionFactory)
    : IQueryHandler<GetMyNotificationsQuery, NotificationFeedResponseDto>
{
    public async Task<NotificationFeedResponseDto> HandleAsync(
        GetMyNotificationsQuery query,
        CancellationToken cancellationToken = default)
    {
        var categoryFilter = string.IsNullOrWhiteSpace(query.Category) || query.Category.Equals("All", StringComparison.OrdinalIgnoreCase)
            ? null
            : query.Category.Trim();

        const string sql = """
            SELECT
                Id,
                RecipientUserId,
                Title,
                Message,
                Category,
                Severity,
                TargetSection,
                TargetEntityId,
                IsRead,
                ReadAtUtc,
                CreatedAtUtc
            FROM Notifications
            WHERE RecipientUserId = @UserId
              AND (@Category IS NULL OR Category = @Category)
            ORDER BY CreatedAtUtc DESC;
            """;

        using var conn = connectionFactory.CreateConnection();
        var all = (await conn.QueryAsync<NotificationDto>(
            new CommandDefinition(
                sql,
                new { query.UserId, Category = categoryFilter },
                cancellationToken: cancellationToken))).AsList();

        var unreadCount = all.Count(n => !n.IsRead);
        var items = (query.UnreadOnly ? all.Where(n => !n.IsRead) : all)
            .Take(100)
            .ToList();

        return new NotificationFeedResponseDto(items, unreadCount);
    }
}

public sealed record MarkNotificationReadCommand(
    Guid UserId,
    Guid NotificationId) : ICommand<bool>;

public sealed class MarkNotificationReadCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<MarkNotificationReadCommand, bool>
{
    public async Task<bool> HandleAsync(
        MarkNotificationReadCommand command,
        CancellationToken cancellationToken = default)
    {
        var item = await db.Notifications.FirstOrDefaultAsync(
            n => n.Id == command.NotificationId && n.RecipientUserId == command.UserId,
            cancellationToken)
            ?? throw new NotFoundException($"Notification '{command.NotificationId}' was not found.");

        if (!item.IsRead)
        {
            item.IsRead = true;
            item.ReadAtUtc = DateTime.UtcNow;
            item.UpdatedAtUtc = DateTime.UtcNow;
            await db.SaveChangesAsync(cancellationToken);
        }

        return true;
    }
}

public sealed record MarkAllNotificationsReadCommand(Guid UserId) : ICommand<int>;

public sealed class MarkAllNotificationsReadCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<MarkAllNotificationsReadCommand, int>
{
    public async Task<int> HandleAsync(
        MarkAllNotificationsReadCommand command,
        CancellationToken cancellationToken = default)
    {
        var unread = await db.Notifications
            .Where(n => n.RecipientUserId == command.UserId && !n.IsRead)
            .ToListAsync(cancellationToken);

        var now = DateTime.UtcNow;
        foreach (var item in unread)
        {
            item.IsRead = true;
            item.ReadAtUtc = now;
            item.UpdatedAtUtc = now;
        }

        if (unread.Count > 0)
        {
            await db.SaveChangesAsync(cancellationToken);
        }

        return unread.Count;
    }
}

public sealed record DismissNotificationCommand(
    Guid UserId,
    Guid NotificationId) : ICommand<bool>;

public sealed class DismissNotificationCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<DismissNotificationCommand, bool>
{
    public async Task<bool> HandleAsync(
        DismissNotificationCommand command,
        CancellationToken cancellationToken = default)
    {
        var item = await db.Notifications.FirstOrDefaultAsync(
            n => n.Id == command.NotificationId && n.RecipientUserId == command.UserId,
            cancellationToken)
            ?? throw new NotFoundException($"Notification '{command.NotificationId}' was not found.");

        db.Notifications.Remove(item);
        await db.SaveChangesAsync(cancellationToken);
        return true;
    }
}

public sealed record EmitWorkflowNotificationCommand(
    string Title,
    string Message,
    string Category,
    string Severity = "Info",
    string? TargetSection = null,
    string? TargetEntityId = null,
    IReadOnlyList<Guid>? TargetEmployeeIds = null,
    IReadOnlyList<Guid>? ManagerOfEmployeeIds = null,
    IReadOnlyList<string>? TargetPermissions = null,
    string? DedupeKey = null,
    Guid? ExcludeUserId = null) : ICommand<int>;

public sealed class EmitWorkflowNotificationCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<EmitWorkflowNotificationCommand, int>
{
    public async Task<int> HandleAsync(
        EmitWorkflowNotificationCommand command,
        CancellationToken cancellationToken = default)
    {
        var activeUsers = await db.UserAccounts
            .Include(u => u.Role)
            .Where(u => u.IsActive)
            .ToListAsync(cancellationToken);

        if (activeUsers.Count == 0) return 0;

        var targetEmployeeSet = new HashSet<Guid>(command.TargetEmployeeIds ?? []);
        if (command.ManagerOfEmployeeIds is { Count: > 0 })
        {
            var mgrIds = await db.Employees
                .Where(e => command.ManagerOfEmployeeIds.Contains(e.Id) && e.ManagerId.HasValue)
                .Select(e => e.ManagerId!.Value)
                .ToListAsync(cancellationToken);
            foreach (var mgrId in mgrIds)
            {
                targetEmployeeSet.Add(mgrId);
            }
        }

        var permissionSet = new HashSet<string>(
            command.TargetPermissions ?? [],
            StringComparer.OrdinalIgnoreCase);

        var recipientIds = new HashSet<Guid>();
        foreach (var user in activeUsers)
        {
            if (command.ExcludeUserId.HasValue && user.Id == command.ExcludeUserId.Value)
            {
                continue;
            }

            if (user.EmployeeId.HasValue && targetEmployeeSet.Contains(user.EmployeeId.Value))
            {
                recipientIds.Add(user.Id);
                continue;
            }

            if (permissionSet.Count > 0 && user.Role is not null)
            {
                var perms = ParsePermissions(user.Role.PermissionsJson);
                if (perms.Any(p => permissionSet.Contains(p)))
                {
                    recipientIds.Add(user.Id);
                }
            }
        }

        if (recipientIds.Count == 0) return 0;

        HashSet<Guid> alreadyDeduped = [];
        if (!string.IsNullOrWhiteSpace(command.DedupeKey))
        {
            var existingRecipients = await db.Notifications
                .Where(n => n.DedupeKey == command.DedupeKey && recipientIds.Contains(n.RecipientUserId))
                .Select(n => n.RecipientUserId)
                .ToListAsync(cancellationToken);
            alreadyDeduped = [.. existingRecipients];
        }

        var created = 0;
        var title = command.Title.Trim();
        if (title.Length > 160) title = title[..160];
        var message = command.Message.Trim();
        if (message.Length > 500) message = message[..500];

        foreach (var recipientId in recipientIds)
        {
            if (alreadyDeduped.Contains(recipientId)) continue;

            db.Notifications.Add(new WorkspaceNotification
            {
                RecipientUserId = recipientId,
                Title = title,
                Message = message,
                Category = command.Category,
                Severity = command.Severity,
                TargetSection = command.TargetSection,
                TargetEntityId = command.TargetEntityId,
                DedupeKey = command.DedupeKey,
                IsRead = false,
            });
            created++;
        }

        if (created > 0)
        {
            await db.SaveChangesAsync(cancellationToken);
        }

        return created;
    }

    internal static IReadOnlyList<string> ParsePermissions(string permissionsJson)
    {
        try
        {
            return JsonSerializer.Deserialize<string[]>(permissionsJson) ?? [];
        }
        catch
        {
            return [];
        }
    }
}

public sealed record RunComplianceSweepCommand : ICommand<ComplianceSweepResultDto>;

public sealed class RunComplianceSweepCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<RunComplianceSweepCommand, ComplianceSweepResultDto>
{
    public async Task<ComplianceSweepResultDto> HandleAsync(
        RunComplianceSweepCommand command,
        CancellationToken cancellationToken = default)
    {
        var now = DateTime.UtcNow;
        var today = DateOnly.FromDateTime(now);
        var soonCutoff = today.AddDays(30);

        var activeUsers = await db.UserAccounts
            .Include(u => u.Role)
            .Where(u => u.IsActive)
            .ToListAsync(cancellationToken);

        var userIdsByEmpId = activeUsers
            .Where(u => u.EmployeeId.HasValue)
            .GroupBy(u => u.EmployeeId!.Value)
            .ToDictionary(g => g.Key, g => g.Select(u => u.Id).ToList());

        List<Guid> GetUsersWithPermission(string permCode) =>
            activeUsers
                .Where(u => u.Role is not null &&
                    EmitWorkflowNotificationCommandHandler
                        .ParsePermissions(u.Role.PermissionsJson)
                        .Contains(permCode, StringComparer.OrdinalIgnoreCase))
                .Select(u => u.Id)
                .Distinct()
                .ToList();

        var hrAdminUserIds = GetUsersWithPermission("employees.manage");
        var leaveApproverUserIds = GetUsersWithPermission("leaves.approve");

        var existingKeys = (await db.Notifications
            .Where(n => n.DedupeKey != null)
            .Select(n => new { n.RecipientUserId, DedupeKey = n.DedupeKey! })
            .ToListAsync(cancellationToken))
            .Select(x => (x.RecipientUserId, x.DedupeKey))
            .ToHashSet();

        var generated = 0;

        void QueueNotification(
            IEnumerable<Guid> recipients,
            string title,
            string message,
            string category,
            string severity,
            string targetSection,
            string? targetEntityId,
            string dedupeKey)
        {
            var trimmedTitle = title.Length > 160 ? title[..160] : title;
            var trimmedMessage = message.Length > 500 ? message[..500] : message;

            foreach (var recipientId in recipients.Distinct())
            {
                if (!existingKeys.Add((recipientId, dedupeKey))) continue;

                db.Notifications.Add(new WorkspaceNotification
                {
                    RecipientUserId = recipientId,
                    Title = trimmedTitle,
                    Message = trimmedMessage,
                    Category = category,
                    Severity = severity,
                    TargetSection = targetSection,
                    TargetEntityId = targetEntityId,
                    DedupeKey = dedupeKey,
                    IsRead = false,
                });
                generated++;
            }
        }

        // 1. Document Compliance Checks (Expiring / Expired / Pending Review)
        var docs = await db.EmployeeDocuments
            .Include(d => d.Employee)
            .ToListAsync(cancellationToken);

        foreach (var doc in docs)
        {
            var empName = doc.Employee?.FullName ?? "Team Member";
            var recipients = new List<Guid>(hrAdminUserIds);
            if (userIdsByEmpId.TryGetValue(doc.EmployeeId, out var ownerUsers))
            {
                recipients.AddRange(ownerUsers);
            }
            if (doc.Employee?.ManagerId is Guid mgrId && userIdsByEmpId.TryGetValue(mgrId, out var mgrUsers))
            {
                recipients.AddRange(mgrUsers);
            }

            if (doc.ExpiresOn.HasValue)
            {
                if (doc.ExpiresOn.Value < today)
                {
                    QueueNotification(
                        recipients,
                        "Expired Compliance Document",
                        $"{doc.Title} for {empName} expired on {doc.ExpiresOn.Value:yyyy-MM-dd}. Upload a renewed copy.",
                        "Compliance",
                        "Critical",
                        "documents",
                        doc.Id.ToString(),
                        $"doc-expired:{doc.Id:N}:{today:yyyy-MM}");
                }
                else if (doc.ExpiresOn.Value <= soonCutoff)
                {
                    var daysLeft = doc.ExpiresOn.Value.DayNumber - today.DayNumber;
                    QueueNotification(
                        recipients,
                        "Document Expiring Soon",
                        $"{doc.Title} for {empName} expires in {daysLeft} day(s) on {doc.ExpiresOn.Value:yyyy-MM-dd}.",
                        "Compliance",
                        "Warning",
                        "documents",
                        doc.Id.ToString(),
                        $"doc-expiring:{doc.Id:N}:{today:yyyy-MM}");
                }
            }

            if (doc.Status == DocumentVerificationStatus.Pending)
            {
                var reviewerRecipients = new List<Guid>(hrAdminUserIds);
                if (doc.Employee?.ManagerId is Guid docMgrId && userIdsByEmpId.TryGetValue(docMgrId, out var docMgrUsers))
                {
                    reviewerRecipients.AddRange(docMgrUsers);
                }
                QueueNotification(
                    reviewerRecipients,
                    "Document Pending Verification",
                    $"{doc.Title} uploaded for {empName} is waiting for compliance sign-off.",
                    "Documents",
                    "Info",
                    "documents",
                    doc.Id.ToString(),
                    $"doc-pending:{doc.Id:N}:{today:yyyy-MM-dd}");
            }
        }

        // 2. Leave Request SLA Reminders (Pending >= 24h or starting within 3 days)
        var pendingLeaves = await db.LeaveRequests
            .Include(l => l.Employee)
            .Where(l => l.Status == LeaveStatus.Pending)
            .ToListAsync(cancellationToken);

        foreach (var leave in pendingLeaves)
        {
            var isUrgent = leave.CreatedAtUtc <= now.AddHours(-24) || leave.StartDate <= today.AddDays(3);
            if (!isUrgent) continue;

            var approvers = new List<Guid>(leaveApproverUserIds);
            if (leave.Employee?.ManagerId is Guid mgrId && userIdsByEmpId.TryGetValue(mgrId, out var mgrUsers))
            {
                approvers.AddRange(mgrUsers);
            }

            var empName = leave.Employee?.FullName ?? "Team Member";
            QueueNotification(
                approvers,
                "Leave Approval SLA Reminder",
                $"{empName}'s {leave.LeaveType} request ({leave.StartDate:yyyy-MM-dd} to {leave.EndDate:yyyy-MM-dd}) requires review.",
                "Leave",
                "Warning",
                "leaves",
                leave.Id.ToString(),
                $"leave-sla:{leave.Id:N}:{today:yyyy-MM-dd}");
        }

        // 3. Overdue Onboarding Milestones (> 7 days since hire)
        var incompleteTasks = await db.OnboardingTasks
            .Include(t => t.Employee)
            .Where(t => !t.IsCompleted && t.Employee != null && t.Employee.IsActive)
            .ToListAsync(cancellationToken);

        var overdueByEmployee = incompleteTasks
            .Where(t => t.Employee!.HireDate <= today.AddDays(-7))
            .GroupBy(t => t.EmployeeId)
            .ToList();

        foreach (var group in overdueByEmployee)
        {
            var emp = group.First().Employee!;
            var recipients = new List<Guid>(hrAdminUserIds);
            if (userIdsByEmpId.TryGetValue(emp.Id, out var empUsers))
            {
                recipients.AddRange(empUsers);
            }

            QueueNotification(
                recipients,
                "Onboarding Milestones Overdue",
                $"{emp.FullName} still has {group.Count()} open onboarding milestone(s).",
                "Compliance",
                "Info",
                "employees",
                emp.Id.ToString(),
                $"onboarding-due:{emp.Id:N}:{today:yyyy-MM}");
        }

        if (generated > 0)
        {
            db.AuditLogs.Add(new AuditLog
            {
                ActorName = "Compliance Monitor",
                ActorRole = "Automation",
                Category = "Security",
                Action = "ComplianceSweepExecuted",
                TargetType = "WorkspaceNotification",
                Summary = $"Compliance sweep checked {docs.Count} documents, {pendingLeaves.Count} pending leaves, and {overdueByEmployee.Count} onboarding tracks; generated {generated} notification(s).",
                Severity = "Info",
            });
            await db.SaveChangesAsync(cancellationToken);
        }

        return new ComplianceSweepResultDto(
            generated,
            docs.Count,
            pendingLeaves.Count,
            overdueByEmployee.Count,
            now);
    }
}

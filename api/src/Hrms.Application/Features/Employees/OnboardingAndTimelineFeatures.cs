using Dapper;
using Hrms.Application.Abstractions.CQRS;
using Hrms.Application.Abstractions.Data;
using Hrms.Application.Common;
using Microsoft.EntityFrameworkCore;

namespace Hrms.Application.Features.Employees;

public sealed class OnboardingTaskDto
{
    public Guid Id { get; init; }
    public Guid EmployeeId { get; init; }
    public string Title { get; init; } = string.Empty;
    public string Category { get; init; } = string.Empty;
    public int SortOrder { get; init; }
    public bool IsCompleted { get; init; }
    public DateTime? CompletedAtUtc { get; init; }
}

public sealed record GetEmployeeOnboardingQuery(Guid EmployeeId) : IQuery<IReadOnlyList<OnboardingTaskDto>>;

public sealed class GetEmployeeOnboardingQueryHandler(IDbConnectionFactory connectionFactory)
    : IQueryHandler<GetEmployeeOnboardingQuery, IReadOnlyList<OnboardingTaskDto>>
{
    public async Task<IReadOnlyList<OnboardingTaskDto>> HandleAsync(GetEmployeeOnboardingQuery query, CancellationToken cancellationToken = default)
    {
        const string sql = """
            SELECT
                Id,
                EmployeeId,
                Title,
                Category,
                SortOrder,
                IsCompleted,
                CompletedAtUtc
            FROM OnboardingTasks
            WHERE EmployeeId = @EmployeeId
            ORDER BY SortOrder;
            """;

        using var conn = connectionFactory.CreateConnection();
        var rows = await conn.QueryAsync<OnboardingTaskDto>(
            new CommandDefinition(sql, new { query.EmployeeId }, cancellationToken: cancellationToken));

        return rows.AsList();
    }
}

public sealed record ToggleOnboardingTaskCommand(Guid EmployeeId, Guid TaskId) : ICommand<bool>;

public sealed class ToggleOnboardingTaskCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<ToggleOnboardingTaskCommand, bool>
{
    public async Task<bool> HandleAsync(ToggleOnboardingTaskCommand command, CancellationToken cancellationToken = default)
    {
        var task = await db.OnboardingTasks
            .FirstOrDefaultAsync(t => t.Id == command.TaskId && t.EmployeeId == command.EmployeeId, cancellationToken)
            ?? throw new NotFoundException($"Onboarding task '{command.TaskId}' was not found.");

        task.IsCompleted = !task.IsCompleted;
        task.CompletedAtUtc = task.IsCompleted ? DateTime.UtcNow : null;
        task.UpdatedAtUtc = DateTime.UtcNow;

        await db.SaveChangesAsync(cancellationToken);
        return task.IsCompleted;
    }
}

public sealed class EmployeeTimelineEventDto
{
    public string Id { get; init; } = string.Empty;
    public string Title { get; init; } = string.Empty;
    public string Description { get; init; } = string.Empty;
    public string Timestamp { get; init; } = string.Empty;
    public string Tone { get; init; } = "primary";
    public DateTime SortDate { get; init; }
}

public sealed record GetEmployeeTimelineQuery(Guid EmployeeId) : IQuery<IReadOnlyList<EmployeeTimelineEventDto>>;

public sealed class GetEmployeeTimelineQueryHandler(IDbConnectionFactory connectionFactory)
    : IQueryHandler<GetEmployeeTimelineQuery, IReadOnlyList<EmployeeTimelineEventDto>>
{
    private sealed class EmployeeHireRow
    {
        public string FullName { get; init; } = string.Empty;
        public string Role { get; init; } = string.Empty;
        public DateTime HireDate { get; init; }
    }

    private sealed class LeaveRow
    {
        public Guid Id { get; init; }
        public string LeaveType { get; init; } = string.Empty;
        public string Status { get; init; } = string.Empty;
        public int DaysCount { get; init; }
        public DateTime StartDate { get; init; }
        public DateTime CreatedAtUtc { get; init; }
    }

    private sealed class PayrollRow
    {
        public Guid Id { get; init; }
        public int Year { get; init; }
        public int Month { get; init; }
        public decimal NetPay { get; init; }
        public bool IsDisbursed { get; init; }
        public DateTime PayDate { get; init; }
    }

    public async Task<IReadOnlyList<EmployeeTimelineEventDto>> HandleAsync(GetEmployeeTimelineQuery query, CancellationToken cancellationToken = default)
    {
        const string sql = """
            SELECT FullName, Role, HireDate
            FROM Employees
            WHERE Id = @EmployeeId;

            SELECT Id, EmployeeId, Title, Category, SortOrder, IsCompleted, CompletedAtUtc
            FROM OnboardingTasks
            WHERE EmployeeId = @EmployeeId AND IsCompleted = 1;

            SELECT Id, LeaveType, Status, DaysCount, StartDate, CreatedAtUtc
            FROM LeaveRequests
            WHERE EmployeeId = @EmployeeId;

            SELECT Id, Year, Month, NetPay, IsDisbursed, PayDate
            FROM PayrollRecords
            WHERE EmployeeId = @EmployeeId;
            """;

        using var conn = connectionFactory.CreateConnection();
        using var multi = await conn.QueryMultipleAsync(
            new CommandDefinition(sql, new { query.EmployeeId }, cancellationToken: cancellationToken));

        var emp = await multi.ReadFirstOrDefaultAsync<EmployeeHireRow>();
        if (emp is null) return [];

        var tasks = (await multi.ReadAsync<OnboardingTaskDto>()).AsList();
        var leaves = (await multi.ReadAsync<LeaveRow>()).AsList();
        var payrolls = (await multi.ReadAsync<PayrollRow>()).AsList();

        var events = new List<EmployeeTimelineEventDto>
        {
            new()
            {
                Id = $"hire-{query.EmployeeId}",
                Title = "Joined Organization",
                Description = $"Started as {emp.Role}",
                Timestamp = emp.HireDate.ToString("yyyy-MM-dd"),
                Tone = "primary",
                SortDate = emp.HireDate,
            }
        };

        foreach (var t in tasks)
        {
            var dt = t.CompletedAtUtc ?? emp.HireDate;
            events.Add(new EmployeeTimelineEventDto
            {
                Id = $"task-{t.Id}",
                Title = $"Completed: {t.Title}",
                Description = $"{t.Category} milestone verified",
                Timestamp = dt.ToString("yyyy-MM-dd"),
                Tone = "success",
                SortDate = dt,
            });
        }

        foreach (var l in leaves)
        {
            events.Add(new EmployeeTimelineEventDto
            {
                Id = $"leave-{l.Id}",
                Title = $"{l.LeaveType} Leave ({l.Status})",
                Description = $"{l.DaysCount} day(s) starting {l.StartDate:yyyy-MM-dd}",
                Timestamp = l.CreatedAtUtc.ToString("yyyy-MM-dd"),
                Tone = l.Status == "Approved" ? "success" : l.Status == "Rejected" ? "danger" : "info",
                SortDate = l.CreatedAtUtc,
            });
        }

        foreach (var p in payrolls)
        {
            events.Add(new EmployeeTimelineEventDto
            {
                Id = $"pay-{p.Id}",
                Title = p.IsDisbursed ? "Payslip Disbursed" : "Payslip Generated",
                Description = $"Period {p.Year}-{p.Month:D2} · Net ${p.NetPay:N2}",
                Timestamp = p.PayDate.ToString("yyyy-MM-dd"),
                Tone = p.IsDisbursed ? "success" : "secondary",
                SortDate = p.PayDate,
            });
        }

        return events.OrderByDescending(e => e.SortDate).ToList();
    }
}

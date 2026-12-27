using Dapper;
using Hrms.Application.Abstractions.CQRS;
using Hrms.Application.Abstractions.Data;
using Hrms.Application.Common;
using Hrms.Domain.Entities;
using Hrms.Domain.Enums;
using Microsoft.EntityFrameworkCore;

namespace Hrms.Application.Features.Attendance;

public sealed class AttendanceLogDto
{
    public Guid Id { get; init; }
    public Guid EmployeeId { get; init; }
    public string EmployeeCode { get; init; } = string.Empty;
    public string EmployeeName { get; init; } = string.Empty;
    public string DepartmentName { get; init; } = string.Empty;
    public DateTime WorkDate { get; init; }
    public DateTime CheckInUtc { get; init; }
    public DateTime? CheckOutUtc { get; init; }
    public decimal TotalHours { get; init; }
    public decimal OvertimeHours { get; init; }
    public string WorkMode { get; init; } = string.Empty;
    public string? Notes { get; init; }
    public string LocationLabel { get; init; } = string.Empty;
    public string ClientIp { get; init; } = string.Empty;
    public bool GeoVerified { get; init; }
}

public sealed record GetAttendanceLogsQuery(
    Guid? EmployeeId = null,
    DateOnly? FromDate = null,
    IReadOnlyList<Guid>? ScopedEmployeeIds = null) : IQuery<IReadOnlyList<AttendanceLogDto>>;

public sealed class GetAttendanceLogsQueryHandler(IDbConnectionFactory connectionFactory)
    : IQueryHandler<GetAttendanceLogsQuery, IReadOnlyList<AttendanceLogDto>>
{
    public async Task<IReadOnlyList<AttendanceLogDto>> HandleAsync(
        GetAttendanceLogsQuery query,
        CancellationToken cancellationToken = default)
    {
        var useScope = query.ScopedEmployeeIds is not null ? 1 : 0;
        var scopedIds = (query.ScopedEmployeeIds is { Count: > 0 } ? query.ScopedEmployeeIds : [Guid.Empty]).ToArray();

        const string sql = """
            SELECT
                a.Id,
                a.EmployeeId,
                e.EmployeeCode,
                e.FullName AS EmployeeName,
                d.Name AS DepartmentName,
                a.WorkDate,
                a.CheckInUtc,
                a.CheckOutUtc,
                a.TotalHours,
                a.OvertimeHours,
                a.WorkMode,
                a.Notes,
                a.LocationLabel,
                a.ClientIp,
                a.GeoVerified
            FROM AttendanceLogs a
            INNER JOIN Employees e ON e.Id = a.EmployeeId
            INNER JOIN Departments d ON d.Id = e.DepartmentId
            WHERE (@EmployeeId IS NULL OR a.EmployeeId = @EmployeeId)
              AND (@FromDate IS NULL OR a.WorkDate >= @FromDate)
              AND (@UseScope = 0 OR a.EmployeeId IN @ScopedIds)
            ORDER BY a.WorkDate DESC, a.CheckInUtc DESC;
            """;

        using var conn = connectionFactory.CreateConnection();
        var rows = await conn.QueryAsync<AttendanceLogDto>(
            new CommandDefinition(
                sql,
                new
                {
                    query.EmployeeId,
                    FromDate = query.FromDate?.ToDateTime(TimeOnly.MinValue),
                    UseScope = useScope,
                    ScopedIds = scopedIds,
                },
                cancellationToken: cancellationToken));
        return rows.AsList();
    }
}

public sealed record ClockInCommand(
    Guid EmployeeId,
    string WorkMode = "Office",
    string? Notes = null,
    string? LocationLabel = null,
    string? ClientIp = null,
    bool GeoVerified = true) : ICommand<Guid>;

public sealed class ClockInCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<ClockInCommand, Guid>
{
    public async Task<Guid> HandleAsync(ClockInCommand command, CancellationToken cancellationToken = default)
    {
        var employee = await db.Employees
            .FirstOrDefaultAsync(e => e.Id == command.EmployeeId && e.IsActive, cancellationToken)
            ?? throw new NotFoundException($"Active employee '{command.EmployeeId}' was not found.");

        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var existing = await db.AttendanceLogs
            .FirstOrDefaultAsync(a => a.EmployeeId == employee.Id && a.WorkDate == today, cancellationToken);

        if (existing is not null)
        {
            throw new BusinessRuleException("Already clocked in for today.");
        }

        var mode = string.Equals(command.WorkMode, "Remote", StringComparison.OrdinalIgnoreCase)
            ? "Remote"
            : string.Equals(command.WorkMode, "HalfDay", StringComparison.OrdinalIgnoreCase)
                ? "HalfDay"
                : "Office";

        var log = new AttendanceLog
        {
            EmployeeId = employee.Id,
            WorkDate = today,
            CheckInUtc = DateTime.UtcNow,
            TotalHours = 0m,
            OvertimeHours = 0m,
            WorkMode = mode,
            Notes = command.Notes?.Trim(),
            LocationLabel = string.IsNullOrWhiteSpace(command.LocationLabel)
                ? (mode == "Remote" ? "Remote / Home" : "HQ Office")
                : command.LocationLabel.Trim(),
            ClientIp = (command.ClientIp ?? string.Empty).Trim(),
            GeoVerified = command.GeoVerified,
        };

        employee.AttendanceStatus = mode switch
        {
            "Remote" => AttendanceStatus.Remote,
            "HalfDay" => AttendanceStatus.HalfDay,
            _ => AttendanceStatus.Present,
        };
        employee.UpdatedAtUtc = DateTime.UtcNow;

        db.AttendanceLogs.Add(log);
        await db.SaveChangesAsync(cancellationToken);
        return log.Id;
    }
}

public sealed record ClockOutCommand(
    Guid EmployeeId,
    string? Notes = null) : ICommand<decimal>;

public sealed class ClockOutCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<ClockOutCommand, decimal>
{
    public async Task<decimal> HandleAsync(ClockOutCommand command, CancellationToken cancellationToken = default)
    {
        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var log = await db.AttendanceLogs
            .FirstOrDefaultAsync(a => a.EmployeeId == command.EmployeeId && a.WorkDate == today, cancellationToken)
            ?? throw new BusinessRuleException("No active clock-in entry found for today.");

        if (log.CheckOutUtc.HasValue)
        {
            throw new BusinessRuleException("Already clocked out for today.");
        }

        var now = DateTime.UtcNow;
        var hours = Math.Max(0.25m, decimal.Round((decimal)(now - log.CheckInUtc).TotalHours, 2));
        log.CheckOutUtc = now;
        log.TotalHours = hours;
        log.OvertimeHours = hours > 8m ? decimal.Round(hours - 8m, 2) : 0m;
        if (!string.IsNullOrWhiteSpace(command.Notes))
        {
            log.Notes = command.Notes.Trim();
        }
        log.UpdatedAtUtc = now;

        await db.SaveChangesAsync(cancellationToken);
        return hours;
    }
}

public sealed record LogTimesheetCommand(
    Guid EmployeeId,
    DateOnly WorkDate,
    decimal TotalHours,
    string WorkMode = "Office",
    string? Notes = null) : ICommand<Guid>;

public sealed class LogTimesheetCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<LogTimesheetCommand, Guid>
{
    public async Task<Guid> HandleAsync(LogTimesheetCommand command, CancellationToken cancellationToken = default)
    {
        if (command.TotalHours <= 0 || command.TotalHours > 24)
        {
            throw new BusinessRuleException("Logged hours must be between 0.25 and 24 hours.");
        }

        var employeeExists = await db.Employees
            .AnyAsync(e => e.Id == command.EmployeeId && e.IsActive, cancellationToken);
        if (!employeeExists)
        {
            throw new NotFoundException($"Active employee '{command.EmployeeId}' was not found.");
        }

        var rounded = decimal.Round(command.TotalHours, 2);
        var overtime = rounded > 8m ? decimal.Round(rounded - 8m, 2) : 0m;
        var mode = string.IsNullOrWhiteSpace(command.WorkMode) ? "Office" : command.WorkMode.Trim();

        var existing = await db.AttendanceLogs
            .FirstOrDefaultAsync(a => a.EmployeeId == command.EmployeeId && a.WorkDate == command.WorkDate, cancellationToken);

        if (existing is not null)
        {
            existing.TotalHours = rounded;
            existing.OvertimeHours = overtime;
            existing.WorkMode = mode;
            existing.Notes = command.Notes?.Trim();
            existing.CheckOutUtc = existing.CheckInUtc.AddHours((double)rounded);
            existing.UpdatedAtUtc = DateTime.UtcNow;
            await db.SaveChangesAsync(cancellationToken);
            return existing.Id;
        }

        var start = command.WorkDate.ToDateTime(new TimeOnly(9, 0), DateTimeKind.Utc);
        var log = new AttendanceLog
        {
            EmployeeId = command.EmployeeId,
            WorkDate = command.WorkDate,
            CheckInUtc = start,
            CheckOutUtc = start.AddHours((double)rounded),
            TotalHours = rounded,
            OvertimeHours = overtime,
            WorkMode = mode,
            Notes = command.Notes?.Trim(),
        };

        db.AttendanceLogs.Add(log);
        await db.SaveChangesAsync(cancellationToken);
        return log.Id;
    }
}

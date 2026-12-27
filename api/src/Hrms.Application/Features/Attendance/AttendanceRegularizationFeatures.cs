using Dapper;
using Hrms.Application.Abstractions.CQRS;
using Hrms.Application.Abstractions.Data;
using Hrms.Application.Common;
using Hrms.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace Hrms.Application.Features.Attendance;

public sealed class AttendanceRegularizationDto
{
    public Guid Id { get; init; }
    public Guid EmployeeId { get; init; }
    public string EmployeeCode { get; init; } = string.Empty;
    public string EmployeeName { get; init; } = string.Empty;
    public string DepartmentName { get; init; } = string.Empty;
    public DateTime WorkDate { get; init; }
    public string RequestType { get; init; } = string.Empty;
    public string RequestedCheckIn { get; init; } = string.Empty;
    public string RequestedCheckOut { get; init; } = string.Empty;
    public decimal RequestedHours { get; init; }
    public string LocationLabel { get; init; } = string.Empty;
    public string Reason { get; init; } = string.Empty;
    public string Status { get; init; } = string.Empty;
    public string ReviewerNotes { get; init; } = string.Empty;
    public DateTime CreatedAtUtc { get; init; }
}

public sealed class CompOffCreditDto
{
    public Guid Id { get; init; }
    public Guid EmployeeId { get; init; }
    public string EmployeeCode { get; init; } = string.Empty;
    public string EmployeeName { get; init; } = string.Empty;
    public string DepartmentName { get; init; } = string.Empty;
    public DateTime WorkedDate { get; init; }
    public decimal HoursWorked { get; init; }
    public int DaysCredited { get; init; }
    public string Reason { get; init; } = string.Empty;
    public string Status { get; init; } = string.Empty;
    public DateTime ExpiresOn { get; init; }
    public string ReviewerNotes { get; init; } = string.Empty;
    public DateTime CreatedAtUtc { get; init; }
}

public sealed record GetRegularizationsQuery(
    Guid? EmployeeId = null,
    IReadOnlyList<Guid>? ScopedEmployeeIds = null
) : IQuery<IReadOnlyList<AttendanceRegularizationDto>>;

public sealed class GetRegularizationsQueryHandler(IDbConnectionFactory connectionFactory)
    : IQueryHandler<GetRegularizationsQuery, IReadOnlyList<AttendanceRegularizationDto>>
{
    public async Task<IReadOnlyList<AttendanceRegularizationDto>> HandleAsync(
        GetRegularizationsQuery query,
        CancellationToken ct = default)
    {
        using var conn = connectionFactory.CreateConnection();
        const string sql = """
            SELECT
                r.Id,
                r.EmployeeId,
                e.EmployeeCode,
                e.FullName AS EmployeeName,
                d.Name AS DepartmentName,
                r.WorkDate,
                r.RequestType,
                r.RequestedCheckIn,
                r.RequestedCheckOut,
                r.RequestedHours,
                r.LocationLabel,
                r.Reason,
                r.Status,
                r.ReviewerNotes,
                r.CreatedAtUtc
            FROM AttendanceRegularizations r
            INNER JOIN Employees e ON e.Id = r.EmployeeId
            INNER JOIN Departments d ON d.Id = e.DepartmentId
            WHERE (@EmployeeId IS NULL OR r.EmployeeId = @EmployeeId)
            ORDER BY r.WorkDate DESC, r.CreatedAtUtc DESC;
            """;

        var rows = (await conn.QueryAsync<AttendanceRegularizationDto>(
            new CommandDefinition(sql, new { query.EmployeeId }, cancellationToken: ct))).ToList();

        if (query.ScopedEmployeeIds is { Count: > 0 })
        {
            var set = query.ScopedEmployeeIds.ToHashSet();
            rows = rows.Where(r => set.Contains(r.EmployeeId)).ToList();
        }
        return rows;
    }
}

public sealed record GetCompOffCreditsQuery(
    Guid? EmployeeId = null,
    IReadOnlyList<Guid>? ScopedEmployeeIds = null
) : IQuery<IReadOnlyList<CompOffCreditDto>>;

public sealed class GetCompOffCreditsQueryHandler(IDbConnectionFactory connectionFactory)
    : IQueryHandler<GetCompOffCreditsQuery, IReadOnlyList<CompOffCreditDto>>
{
    public async Task<IReadOnlyList<CompOffCreditDto>> HandleAsync(
        GetCompOffCreditsQuery query,
        CancellationToken ct = default)
    {
        using var conn = connectionFactory.CreateConnection();
        const string sql = """
            SELECT
                c.Id,
                c.EmployeeId,
                e.EmployeeCode,
                e.FullName AS EmployeeName,
                d.Name AS DepartmentName,
                c.WorkedDate,
                c.HoursWorked,
                c.DaysCredited,
                c.Reason,
                c.Status,
                c.ExpiresOn,
                c.ReviewerNotes,
                c.CreatedAtUtc
            FROM CompOffCredits c
            INNER JOIN Employees e ON e.Id = c.EmployeeId
            INNER JOIN Departments d ON d.Id = e.DepartmentId
            WHERE (@EmployeeId IS NULL OR c.EmployeeId = @EmployeeId)
            ORDER BY c.WorkedDate DESC, c.CreatedAtUtc DESC;
            """;

        var rows = (await conn.QueryAsync<CompOffCreditDto>(
            new CommandDefinition(sql, new { query.EmployeeId }, cancellationToken: ct))).ToList();

        if (query.ScopedEmployeeIds is { Count: > 0 })
        {
            var set = query.ScopedEmployeeIds.ToHashSet();
            rows = rows.Where(c => set.Contains(c.EmployeeId)).ToList();
        }
        return rows;
    }
}

public sealed record SubmitRegularizationCommand(
    Guid EmployeeId,
    DateOnly WorkDate,
    string RequestType,
    string RequestedCheckIn,
    string RequestedCheckOut,
    decimal RequestedHours,
    string LocationLabel,
    string Reason
) : ICommand<Guid>;

public sealed class SubmitRegularizationCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<SubmitRegularizationCommand, Guid>
{
    public async Task<Guid> HandleAsync(SubmitRegularizationCommand cmd, CancellationToken ct = default)
    {
        if (cmd.RequestedHours is <= 0m or > 24m)
        {
            throw new BusinessRuleException("Requested daily hours must be between 0.5 and 24.");
        }

        if (string.IsNullOrWhiteSpace(cmd.Reason))
        {
            throw new BusinessRuleException("Please provide a reason for attendance regularization.");
        }

        var empExists = await db.Employees.AnyAsync(e => e.Id == cmd.EmployeeId && e.IsActive, ct);
        if (!empExists)
        {
            throw new NotFoundException($"Employee '{cmd.EmployeeId}' was not found.");
        }

        var req = new AttendanceRegularization
        {
            EmployeeId = cmd.EmployeeId,
            WorkDate = cmd.WorkDate,
            RequestType = string.IsNullOrWhiteSpace(cmd.RequestType) ? "MissedPunch" : cmd.RequestType.Trim(),
            RequestedCheckIn = (cmd.RequestedCheckIn ?? "09:00").Trim(),
            RequestedCheckOut = (cmd.RequestedCheckOut ?? "18:00").Trim(),
            RequestedHours = cmd.RequestedHours,
            LocationLabel = string.IsNullOrWhiteSpace(cmd.LocationLabel) ? "HQ Office" : cmd.LocationLabel.Trim(),
            Reason = cmd.Reason.Trim(),
            Status = "Pending",
        };

        db.AttendanceRegularizations.Add(req);
        await db.SaveChangesAsync(ct);
        return req.Id;
    }
}

public sealed record DecideRegularizationCommand(
    Guid RequestId,
    bool Approve,
    string? ReviewerNotes
) : ICommand<string>;

public sealed class DecideRegularizationCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<DecideRegularizationCommand, string>
{
    public async Task<string> HandleAsync(DecideRegularizationCommand cmd, CancellationToken ct = default)
    {
        var req = await db.AttendanceRegularizations.FirstOrDefaultAsync(r => r.Id == cmd.RequestId, ct)
            ?? throw new NotFoundException($"Regularization request '{cmd.RequestId}' was not found.");

        if (req.Status != "Pending")
        {
            throw new BusinessRuleException("Only pending regularization requests can be decided.");
        }

        req.Status = cmd.Approve ? "Approved" : "Rejected";
        req.ReviewerNotes = (cmd.ReviewerNotes ?? (cmd.Approve ? "Verified and corrected attendance record" : "Declined")).Trim();
        req.DecidedAtUtc = DateTime.UtcNow;
        req.UpdatedAtUtc = DateTime.UtcNow;

        if (cmd.Approve)
        {
            var log = await db.AttendanceLogs.FirstOrDefaultAsync(
                a => a.EmployeeId == req.EmployeeId && a.WorkDate == req.WorkDate,
                ct);
            var overtime = req.RequestedHours > 8m ? decimal.Round(req.RequestedHours - 8m, 2) : 0m;
            var checkInDt = req.WorkDate.ToDateTime(TimeOnly.TryParse(req.RequestedCheckIn, out var ci) ? ci : new TimeOnly(9, 0));
            var checkOutDt = req.WorkDate.ToDateTime(TimeOnly.TryParse(req.RequestedCheckOut, out var co) ? co : new TimeOnly(18, 0));

            if (log is null)
            {
                db.AttendanceLogs.Add(new AttendanceLog
                {
                    EmployeeId = req.EmployeeId,
                    WorkDate = req.WorkDate,
                    CheckInUtc = DateTime.SpecifyKind(checkInDt, DateTimeKind.Utc),
                    CheckOutUtc = DateTime.SpecifyKind(checkOutDt, DateTimeKind.Utc),
                    TotalHours = req.RequestedHours,
                    OvertimeHours = overtime,
                    WorkMode = req.LocationLabel.Contains("Remote", StringComparison.OrdinalIgnoreCase) ? "Remote" : "Office",
                    LocationLabel = req.LocationLabel,
                    GeoVerified = true,
                    Notes = $"Regularized: {req.Reason}",
                });
            }
            else
            {
                log.CheckOutUtc ??= DateTime.SpecifyKind(checkOutDt, DateTimeKind.Utc);
                log.TotalHours = req.RequestedHours;
                log.OvertimeHours = overtime;
                log.LocationLabel = req.LocationLabel;
                log.GeoVerified = true;
                log.Notes = $"Regularized: {req.Reason}";
                log.UpdatedAtUtc = DateTime.UtcNow;
            }
        }

        await db.SaveChangesAsync(ct);
        return req.Status;
    }
}

public sealed record SubmitCompOffCommand(
    Guid EmployeeId,
    DateOnly WorkedDate,
    decimal HoursWorked,
    string Reason
) : ICommand<Guid>;

public sealed class SubmitCompOffCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<SubmitCompOffCommand, Guid>
{
    public async Task<Guid> HandleAsync(SubmitCompOffCommand cmd, CancellationToken ct = default)
    {
        if (cmd.HoursWorked < 4m || cmd.HoursWorked > 24m)
        {
            throw new BusinessRuleException("Minimum 4 hours required on a weekend or holiday to claim a Comp-Off credit.");
        }

        if (string.IsNullOrWhiteSpace(cmd.Reason))
        {
            throw new BusinessRuleException("Please provide the weekend/holiday work reason.");
        }

        var empExists = await db.Employees.AnyAsync(e => e.Id == cmd.EmployeeId && e.IsActive, ct);
        if (!empExists)
        {
            throw new NotFoundException($"Employee '{cmd.EmployeeId}' was not found.");
        }

        var credit = new CompOffCredit
        {
            EmployeeId = cmd.EmployeeId,
            WorkedDate = cmd.WorkedDate,
            HoursWorked = cmd.HoursWorked,
            DaysCredited = 1,
            Reason = cmd.Reason.Trim(),
            Status = "Pending",
            ExpiresOn = cmd.WorkedDate.AddDays(90),
        };

        db.CompOffCredits.Add(credit);
        await db.SaveChangesAsync(ct);
        return credit.Id;
    }
}

public sealed record DecideCompOffCommand(
    Guid CreditId,
    bool Approve,
    string? ReviewerNotes
) : ICommand<string>;

public sealed class DecideCompOffCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<DecideCompOffCommand, string>
{
    public async Task<string> HandleAsync(DecideCompOffCommand cmd, CancellationToken ct = default)
    {
        var credit = await db.CompOffCredits.FirstOrDefaultAsync(c => c.Id == cmd.CreditId, ct)
            ?? throw new NotFoundException($"Comp-Off request '{cmd.CreditId}' was not found.");

        if (credit.Status != "Pending")
        {
            throw new BusinessRuleException("Only pending Comp-Off requests can be decided.");
        }

        credit.Status = cmd.Approve ? "Approved" : "Rejected";
        credit.ReviewerNotes = (cmd.ReviewerNotes ?? (cmd.Approve ? "Added 1 day Comp-Off to annual leave balance" : "Declined")).Trim();
        credit.DecidedAtUtc = DateTime.UtcNow;
        credit.UpdatedAtUtc = DateTime.UtcNow;

        if (cmd.Approve)
        {
            var emp = await db.Employees.FirstOrDefaultAsync(e => e.Id == credit.EmployeeId, ct)
                ?? throw new NotFoundException($"Employee '{credit.EmployeeId}' was not found.");
            emp.AnnualLeaveBalance += credit.DaysCredited;
            emp.UpdatedAtUtc = DateTime.UtcNow;
        }

        await db.SaveChangesAsync(ct);
        return credit.Status;
    }
}

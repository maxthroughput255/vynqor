using Dapper;
using Hrms.Application.Abstractions.CQRS;
using Hrms.Application.Abstractions.Data;
using Hrms.Application.Common;
using Hrms.Domain.Entities;
using Hrms.Domain.Enums;
using Microsoft.EntityFrameworkCore;

namespace Hrms.Application.Features.Scheduling;

public sealed class ShiftAssignmentDto
{
    public Guid Id { get; init; }
    public Guid EmployeeId { get; init; }
    public string EmployeeName { get; init; } = string.Empty;
    public string EmployeeCode { get; init; } = string.Empty;
    public string DepartmentName { get; init; } = string.Empty;
    public DateTime ShiftDate { get; init; }
    public string ShiftType { get; init; } = string.Empty;
    public string StartTime { get; init; } = string.Empty;
    public string EndTime { get; init; } = string.Empty;
    public string WorkLocation { get; init; } = string.Empty;
    public string? Notes { get; init; }
}

public sealed record GetShiftsQuery(Guid? EmployeeId = null) : IQuery<IReadOnlyList<ShiftAssignmentDto>>;

public sealed class GetShiftsQueryHandler(IDbConnectionFactory connectionFactory)
    : IQueryHandler<GetShiftsQuery, IReadOnlyList<ShiftAssignmentDto>>
{
    public async Task<IReadOnlyList<ShiftAssignmentDto>> HandleAsync(
        GetShiftsQuery query,
        CancellationToken cancellationToken = default)
    {
        const string sql = """
            SELECT
                s.Id,
                s.EmployeeId,
                e.FullName AS EmployeeName,
                e.EmployeeCode,
                d.Name AS DepartmentName,
                s.ShiftDate,
                s.ShiftType,
                s.StartTime,
                s.EndTime,
                s.WorkLocation,
                s.Notes
            FROM WorkShiftAssignments s
            INNER JOIN Employees e ON e.Id = s.EmployeeId
            INNER JOIN Departments d ON d.Id = e.DepartmentId
            WHERE (@EmployeeId IS NULL OR s.EmployeeId = @EmployeeId)
            ORDER BY s.ShiftDate ASC, s.StartTime ASC;
            """;

        using var conn = connectionFactory.CreateConnection();
        var rows = await conn.QueryAsync<ShiftAssignmentDto>(
            new CommandDefinition(sql, new { query.EmployeeId }, cancellationToken: cancellationToken));
        return rows.AsList();
    }
}

public sealed record CreateShiftAssignmentCommand(
    Guid EmployeeId,
    DateOnly ShiftDate,
    string ShiftType,
    string StartTime,
    string EndTime,
    string WorkLocation,
    string? Notes) : ICommand<Guid>;

public sealed class CreateShiftAssignmentCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<CreateShiftAssignmentCommand, Guid>
{
    public async Task<Guid> HandleAsync(CreateShiftAssignmentCommand command, CancellationToken cancellationToken = default)
    {
        var empExists = await db.Employees.AnyAsync(e => e.Id == command.EmployeeId && e.IsActive, cancellationToken);
        if (!empExists)
        {
            throw new BusinessRuleException("Target employee must be active.");
        }

        var duplicate = await db.WorkShiftAssignments.AnyAsync(
            s => s.EmployeeId == command.EmployeeId && s.ShiftDate == command.ShiftDate,
            cancellationToken);
        if (duplicate)
        {
            throw new BusinessRuleException($"Employee already has a shift assigned on {command.ShiftDate:yyyy-MM-dd}.");
        }

        var shift = new WorkShiftAssignment
        {
            EmployeeId = command.EmployeeId,
            ShiftDate = command.ShiftDate,
            ShiftType = string.IsNullOrWhiteSpace(command.ShiftType) ? "Day" : command.ShiftType.Trim(),
            StartTime = string.IsNullOrWhiteSpace(command.StartTime) ? "09:00" : command.StartTime.Trim(),
            EndTime = string.IsNullOrWhiteSpace(command.EndTime) ? "17:00" : command.EndTime.Trim(),
            WorkLocation = string.IsNullOrWhiteSpace(command.WorkLocation) ? "HQ" : command.WorkLocation.Trim(),
            Notes = string.IsNullOrWhiteSpace(command.Notes) ? null : command.Notes.Trim(),
        };

        db.WorkShiftAssignments.Add(shift);
        await db.SaveChangesAsync(cancellationToken);
        return shift.Id;
    }
}

public sealed class ShiftSwapRequestDto
{
    public Guid Id { get; init; }
    public Guid ShiftAssignmentId { get; init; }
    public DateTime ShiftDate { get; init; }
    public string ShiftType { get; init; } = string.Empty;
    public Guid RequestedByEmployeeId { get; init; }
    public string RequestedByName { get; init; } = string.Empty;
    public Guid TargetEmployeeId { get; init; }
    public string TargetEmployeeName { get; init; } = string.Empty;
    public string Reason { get; init; } = string.Empty;
    public string Status { get; init; } = string.Empty;
    public string? DecisionNote { get; init; }
}

public sealed record GetShiftSwapsQuery(Guid? EmployeeId = null) : IQuery<IReadOnlyList<ShiftSwapRequestDto>>;

public sealed class GetShiftSwapsQueryHandler(IDbConnectionFactory connectionFactory)
    : IQueryHandler<GetShiftSwapsQuery, IReadOnlyList<ShiftSwapRequestDto>>
{
    public async Task<IReadOnlyList<ShiftSwapRequestDto>> HandleAsync(
        GetShiftSwapsQuery query,
        CancellationToken cancellationToken = default)
    {
        const string sql = """
            SELECT
                r.Id,
                r.ShiftAssignmentId,
                s.ShiftDate,
                s.ShiftType,
                r.RequestedByEmployeeId,
                reqEmp.FullName AS RequestedByName,
                r.TargetEmployeeId,
                tgtEmp.FullName AS TargetEmployeeName,
                r.Reason,
                CASE r.Status WHEN 0 THEN 'Pending' WHEN 1 THEN 'Approved' ELSE 'Rejected' END AS Status,
                r.DecisionNote
            FROM ShiftSwapRequests r
            INNER JOIN WorkShiftAssignments s ON s.Id = r.ShiftAssignmentId
            INNER JOIN Employees reqEmp ON reqEmp.Id = r.RequestedByEmployeeId
            INNER JOIN Employees tgtEmp ON tgtEmp.Id = r.TargetEmployeeId
            WHERE (@EmployeeId IS NULL OR r.RequestedByEmployeeId = @EmployeeId OR r.TargetEmployeeId = @EmployeeId)
            ORDER BY r.CreatedAtUtc DESC;
            """;

        using var conn = connectionFactory.CreateConnection();
        var rows = await conn.QueryAsync<ShiftSwapRequestDto>(
            new CommandDefinition(sql, new { query.EmployeeId }, cancellationToken: cancellationToken));
        return rows.AsList();
    }
}

public sealed record RequestShiftSwapCommand(
    Guid ShiftAssignmentId,
    Guid RequestedByEmployeeId,
    Guid TargetEmployeeId,
    string Reason) : ICommand<Guid>;

public sealed class RequestShiftSwapCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<RequestShiftSwapCommand, Guid>
{
    public async Task<Guid> HandleAsync(RequestShiftSwapCommand command, CancellationToken cancellationToken = default)
    {
        if (command.RequestedByEmployeeId == command.TargetEmployeeId)
        {
            throw new BusinessRuleException("Select a different colleague as the swap recipient.");
        }

        var shift = await db.WorkShiftAssignments
            .FirstOrDefaultAsync(s => s.Id == command.ShiftAssignmentId, cancellationToken)
            ?? throw new NotFoundException($"Shift '{command.ShiftAssignmentId}' was not found.");

        if (shift.EmployeeId != command.RequestedByEmployeeId)
        {
            throw new ForbiddenException("You can only request swaps for your own assigned shifts.");
        }

        var targetActive = await db.Employees.AnyAsync(e => e.Id == command.TargetEmployeeId && e.IsActive, cancellationToken);
        if (!targetActive)
        {
            throw new BusinessRuleException("Target swap colleague must be active.");
        }

        var swap = new ShiftSwapRequest
        {
            ShiftAssignmentId = shift.Id,
            RequestedByEmployeeId = command.RequestedByEmployeeId,
            TargetEmployeeId = command.TargetEmployeeId,
            Reason = string.IsNullOrWhiteSpace(command.Reason) ? "Schedule conflict" : command.Reason.Trim(),
            Status = ShiftSwapStatus.Pending,
        };
        db.ShiftSwapRequests.Add(swap);
        await db.SaveChangesAsync(cancellationToken);
        return swap.Id;
    }
}

public sealed record DecideShiftSwapCommand(Guid SwapId, bool Approve, string? DecisionNote) : ICommand<bool>;

public sealed class DecideShiftSwapCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<DecideShiftSwapCommand, bool>
{
    public async Task<bool> HandleAsync(DecideShiftSwapCommand command, CancellationToken cancellationToken = default)
    {
        var swap = await db.ShiftSwapRequests
            .Include(r => r.ShiftAssignment)
            .FirstOrDefaultAsync(r => r.Id == command.SwapId, cancellationToken)
            ?? throw new NotFoundException($"Shift swap '{command.SwapId}' was not found.");

        if (swap.Status != ShiftSwapStatus.Pending)
        {
            throw new BusinessRuleException("Only pending shift swap requests can be decided.");
        }

        swap.Status = command.Approve ? ShiftSwapStatus.Approved : ShiftSwapStatus.Rejected;
        swap.DecisionNote = string.IsNullOrWhiteSpace(command.DecisionNote) ? null : command.DecisionNote.Trim();
        swap.UpdatedAtUtc = DateTime.UtcNow;

        if (command.Approve && swap.ShiftAssignment is not null)
        {
            swap.ShiftAssignment.EmployeeId = swap.TargetEmployeeId;
            swap.ShiftAssignment.UpdatedAtUtc = DateTime.UtcNow;
        }

        await db.SaveChangesAsync(cancellationToken);
        return true;
    }
}

using Dapper;
using Hrms.Application.Abstractions.CQRS;
using Hrms.Application.Abstractions.Data;
using Hrms.Application.Common;
using Hrms.Application.Features.Workspace;
using Hrms.Domain.Entities;
using Hrms.Domain.Enums;
using Microsoft.EntityFrameworkCore;

namespace Hrms.Application.Features.LeaveRequests;

public sealed record SubmitLeaveRequestCommand(
    Guid EmployeeId,
    LeaveType LeaveType,
    DateOnly StartDate,
    DateOnly EndDate,
    string? Reason) : ICommand<Guid>;

public sealed class SubmitLeaveRequestCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<SubmitLeaveRequestCommand, Guid>
{
    public async Task<Guid> HandleAsync(SubmitLeaveRequestCommand command, CancellationToken cancellationToken = default)
    {
        if (command.EndDate < command.StartDate)
        {
            throw new BusinessRuleException("EndDate cannot be earlier than StartDate.");
        }

        var employee = await db.Employees
            .Include(e => e.Department)
            .FirstOrDefaultAsync(e => e.Id == command.EmployeeId && e.IsActive, cancellationToken)
            ?? throw new NotFoundException($"Active employee '{command.EmployeeId}' was not found.");

        var days = command.EndDate.DayNumber - command.StartDate.DayNumber + 1;

        var policy = await db.OrganizationPolicies.FirstOrDefaultAsync(cancellationToken);
        var tenureYears = Math.Max(0, DateOnly.FromDateTime(DateTime.UtcNow).Year - employee.HireDate.Year);
        var ruleOutcome = await HrmsPolicyRulesService.EvaluateLeaveEntitlementsAsync(
            policy?.RulesWorkflowJson,
            new LeaveRuleInput(
                employee.Role,
                employee.Department?.Code ?? "GEN",
                tenureYears,
                employee.IsActive,
                command.LeaveType.ToString(),
                days));

        if (!ruleOutcome.RequestAllowed)
        {
            throw new BusinessRuleException(ruleOutcome.ValidationError ?? "Leave request violates organization policy.");
        }

        if (command.LeaveType == LeaveType.Annual && employee.AnnualLeaveBalance < days)
        {
            throw new BusinessRuleException($"Insufficient annual leave balance ({employee.AnnualLeaveBalance} days left, requested {days}).");
        }

        if (command.LeaveType == LeaveType.Sick && employee.SickLeaveBalance < days)
        {
            throw new BusinessRuleException($"Insufficient sick leave balance ({employee.SickLeaveBalance} days left, requested {days}).");
        }

        var leave = new LeaveRequest
        {
            EmployeeId = employee.Id,
            LeaveType = command.LeaveType,
            StartDate = command.StartDate,
            EndDate = command.EndDate,
            DaysCount = days,
            Reason = command.Reason?.Trim(),
            Status = LeaveStatus.Pending,
        };

        db.LeaveRequests.Add(leave);
        await db.SaveChangesAsync(cancellationToken);
        return leave.Id;
    }
}

public sealed record DecideLeaveRequestCommand(
    Guid LeaveRequestId,
    bool Approve,
    string ReviewerName,
    string? DecisionNote) : ICommand<bool>;

public sealed class DecideLeaveRequestCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<DecideLeaveRequestCommand, bool>
{
    public async Task<bool> HandleAsync(DecideLeaveRequestCommand command, CancellationToken cancellationToken = default)
    {
        var leave = await db.LeaveRequests
            .Include(l => l.Employee)
            .ThenInclude(e => e!.Department)
            .FirstOrDefaultAsync(l => l.Id == command.LeaveRequestId, cancellationToken)
            ?? throw new NotFoundException($"Leave request '{command.LeaveRequestId}' was not found.");

        if (leave.Status != LeaveStatus.Pending)
        {
            throw new BusinessRuleException($"Leave request is already '{leave.Status}'.");
        }

        if (leave.Employee is not null)
        {
            var policy = await db.OrganizationPolicies.FirstOrDefaultAsync(cancellationToken);
            var decisionOutcome = await HrmsPolicyRulesService.EvaluateLeaveApprovalPolicyAsync(
                policy?.RulesWorkflowJson,
                new LeaveApprovalInput(
                    leave.LeaveType.ToString(),
                    leave.DaysCount,
                    leave.Employee.AnnualLeaveBalance,
                    leave.Employee.SickLeaveBalance,
                    leave.Employee.Department?.Code ?? "GEN",
                    leave.Employee.Role,
                    command.Approve,
                    command.ReviewerName.Trim(),
                    !string.IsNullOrWhiteSpace(command.DecisionNote)));

            if (!decisionOutcome.Allowed)
            {
                throw new BusinessRuleException(decisionOutcome.ErrorMessage ?? "Leave decision violates approval policy.");
            }
        }

        leave.Status = command.Approve ? LeaveStatus.Approved : LeaveStatus.Rejected;
        leave.ReviewerName = command.ReviewerName.Trim();
        leave.DecisionNote = command.DecisionNote?.Trim();
        leave.DecidedAtUtc = DateTime.UtcNow;
        leave.UpdatedAtUtc = DateTime.UtcNow;

        if (command.Approve && leave.Employee is not null)
        {
            if (leave.LeaveType == LeaveType.Annual)
            {
                leave.Employee.AnnualLeaveBalance = Math.Max(0, leave.Employee.AnnualLeaveBalance - leave.DaysCount);
            }
            else if (leave.LeaveType == LeaveType.Sick)
            {
                leave.Employee.SickLeaveBalance = Math.Max(0, leave.Employee.SickLeaveBalance - leave.DaysCount);
            }
        }

        await db.SaveChangesAsync(cancellationToken);
        return true;
    }
}

public sealed class LeaveRequestDto
{
    public Guid Id { get; init; }
    public Guid EmployeeId { get; init; }
    public string EmployeeCode { get; init; } = string.Empty;
    public string EmployeeName { get; init; } = string.Empty;
    public string DepartmentName { get; init; } = string.Empty;
    public string LeaveType { get; init; } = string.Empty;
    public DateTime StartDate { get; init; }
    public DateTime EndDate { get; init; }
    public int DaysCount { get; init; }
    public string? Reason { get; init; }
    public string Status { get; init; } = string.Empty;
    public string? ReviewerName { get; init; }
    public string? DecisionNote { get; init; }
    public DateTime CreatedAtUtc { get; init; }
}

public sealed record GetLeaveRequestsQuery(
    LeaveStatus? Status = null,
    Guid? EmployeeId = null,
    IReadOnlyList<Guid>? ScopedEmployeeIds = null) : IQuery<IReadOnlyList<LeaveRequestDto>>;

public sealed class GetLeaveRequestsQueryHandler(IDbConnectionFactory connectionFactory)
    : IQueryHandler<GetLeaveRequestsQuery, IReadOnlyList<LeaveRequestDto>>
{
    public async Task<IReadOnlyList<LeaveRequestDto>> HandleAsync(GetLeaveRequestsQuery query, CancellationToken cancellationToken = default)
    {
        var useScope = query.ScopedEmployeeIds is not null ? 1 : 0;
        var scopedIds = (query.ScopedEmployeeIds is { Count: > 0 } ? query.ScopedEmployeeIds : [Guid.Empty]).ToArray();

        const string sql = """
            SELECT
                l.Id,
                l.EmployeeId,
                e.EmployeeCode,
                e.FullName AS EmployeeName,
                d.Name AS DepartmentName,
                l.LeaveType,
                l.StartDate,
                l.EndDate,
                l.DaysCount,
                l.Reason,
                l.Status,
                l.ReviewerName,
                l.DecisionNote,
                l.CreatedAtUtc
            FROM LeaveRequests l
            INNER JOIN Employees e ON e.Id = l.EmployeeId
            INNER JOIN Departments d ON d.Id = e.DepartmentId
            WHERE (@Status IS NULL OR l.Status = @Status)
              AND (@EmployeeId IS NULL OR l.EmployeeId = @EmployeeId)
              AND (@UseScope = 0 OR l.EmployeeId IN @ScopedIds)
            ORDER BY l.CreatedAtUtc DESC;
            """;

        using var conn = connectionFactory.CreateConnection();
        var result = await conn.QueryAsync<LeaveRequestDto>(new CommandDefinition(
            sql,
            new
            {
                Status = query.Status?.ToString(),
                query.EmployeeId,
                UseScope = useScope,
                ScopedIds = scopedIds,
            },
            cancellationToken: cancellationToken));

        return result.AsList();
    }
}

public sealed record GetLeaveRequestOwnerQuery(Guid LeaveRequestId) : IQuery<Guid?>;

public sealed class GetLeaveRequestOwnerQueryHandler(IDbConnectionFactory connectionFactory)
    : IQueryHandler<GetLeaveRequestOwnerQuery, Guid?>
{
    public async Task<Guid?> HandleAsync(GetLeaveRequestOwnerQuery query, CancellationToken cancellationToken = default)
    {
        const string sql = "SELECT EmployeeId FROM LeaveRequests WHERE Id = @LeaveRequestId;";
        using var conn = connectionFactory.CreateConnection();
        return await conn.QuerySingleOrDefaultAsync<Guid?>(
            new CommandDefinition(sql, new { query.LeaveRequestId }, cancellationToken: cancellationToken));
    }
}

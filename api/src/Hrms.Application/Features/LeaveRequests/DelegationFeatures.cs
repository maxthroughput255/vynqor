using Dapper;
using Hrms.Application.Abstractions.CQRS;
using Hrms.Application.Abstractions.Data;
using Hrms.Application.Common;
using Hrms.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace Hrms.Application.Features.LeaveRequests;

public sealed class ApprovalDelegationDto
{
    public Guid Id { get; init; }
    public Guid DelegatorEmployeeId { get; init; }
    public string DelegatorName { get; init; } = string.Empty;
    public Guid DelegateEmployeeId { get; init; }
    public string DelegateName { get; init; } = string.Empty;
    public string Scope { get; init; } = string.Empty;
    public DateTime StartDate { get; init; }
    public DateTime EndDate { get; init; }
    public string Reason { get; init; } = string.Empty;
    public bool IsActive { get; init; }
}

public sealed record GetApprovalDelegationsQuery(Guid? EmployeeId = null) : IQuery<IReadOnlyList<ApprovalDelegationDto>>;

public sealed class GetApprovalDelegationsQueryHandler(IDbConnectionFactory connectionFactory)
    : IQueryHandler<GetApprovalDelegationsQuery, IReadOnlyList<ApprovalDelegationDto>>
{
    public async Task<IReadOnlyList<ApprovalDelegationDto>> HandleAsync(
        GetApprovalDelegationsQuery query,
        CancellationToken ct = default)
    {
        using var conn = connectionFactory.CreateConnection();
        const string sql = """
            SELECT
                ad.Id,
                ad.DelegatorEmployeeId,
                d1.FullName AS DelegatorName,
                ad.DelegateEmployeeId,
                d2.FullName AS DelegateName,
                ad.Scope,
                ad.StartDate,
                ad.EndDate,
                ad.Reason,
                ad.IsActive
            FROM ApprovalDelegations ad
            INNER JOIN Employees d1 ON d1.Id = ad.DelegatorEmployeeId
            INNER JOIN Employees d2 ON d2.Id = ad.DelegateEmployeeId
            WHERE (@EmployeeId IS NULL OR ad.DelegatorEmployeeId = @EmployeeId OR ad.DelegateEmployeeId = @EmployeeId)
            ORDER BY ad.IsActive DESC, ad.StartDate DESC;
            """;
        var rows = await conn.QueryAsync<ApprovalDelegationDto>(
            new CommandDefinition(sql, new { query.EmployeeId }, cancellationToken: ct));
        return rows.ToList();
    }
}

public sealed record GetActiveDelegatorsForDelegateQuery(
    Guid DelegateEmployeeId,
    DateOnly AsOfDate
) : IQuery<IReadOnlyList<Guid>>;

public sealed class GetActiveDelegatorsForDelegateQueryHandler(IDbConnectionFactory connectionFactory)
    : IQueryHandler<GetActiveDelegatorsForDelegateQuery, IReadOnlyList<Guid>>
{
    public async Task<IReadOnlyList<Guid>> HandleAsync(
        GetActiveDelegatorsForDelegateQuery query,
        CancellationToken ct = default)
    {
        using var conn = connectionFactory.CreateConnection();
        const string sql = """
            SELECT DelegatorEmployeeId
            FROM ApprovalDelegations
            WHERE DelegateEmployeeId = @DelegateEmployeeId
              AND IsActive = 1
              AND StartDate <= @AsOfDate
              AND EndDate >= @AsOfDate;
            """;
        var rows = await conn.QueryAsync<Guid>(
            new CommandDefinition(
                sql,
                new { query.DelegateEmployeeId, AsOfDate = query.AsOfDate.ToDateTime(TimeOnly.MinValue) },
                cancellationToken: ct));
        return rows.ToList();
    }
}

public sealed record CreateApprovalDelegationCommand(
    Guid DelegatorEmployeeId,
    Guid DelegateEmployeeId,
    string Scope,
    DateOnly StartDate,
    DateOnly EndDate,
    string? Reason
) : ICommand<Guid>;

public sealed class CreateApprovalDelegationCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<CreateApprovalDelegationCommand, Guid>
{
    public async Task<Guid> HandleAsync(CreateApprovalDelegationCommand cmd, CancellationToken ct = default)
    {
        if (cmd.DelegatorEmployeeId == cmd.DelegateEmployeeId)
        {
            throw new BusinessRuleException("Cannot delegate approval authority to yourself.");
        }
        if (cmd.EndDate < cmd.StartDate)
        {
            throw new BusinessRuleException("Delegation end date must be on or after the start date.");
        }

        var row = new ApprovalDelegation
        {
            DelegatorEmployeeId = cmd.DelegatorEmployeeId,
            DelegateEmployeeId = cmd.DelegateEmployeeId,
            Scope = string.IsNullOrWhiteSpace(cmd.Scope) ? "All Approvals" : cmd.Scope.Trim(),
            StartDate = cmd.StartDate,
            EndDate = cmd.EndDate,
            Reason = (cmd.Reason ?? string.Empty).Trim(),
            IsActive = true,
        };
        db.ApprovalDelegations.Add(row);
        await db.SaveChangesAsync(ct);
        return row.Id;
    }
}

public sealed record RevokeApprovalDelegationCommand(Guid DelegationId) : ICommand<bool>;

public sealed class RevokeApprovalDelegationCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<RevokeApprovalDelegationCommand, bool>
{
    public async Task<bool> HandleAsync(RevokeApprovalDelegationCommand cmd, CancellationToken ct = default)
    {
        var row = await db.ApprovalDelegations.FirstOrDefaultAsync(d => d.Id == cmd.DelegationId, ct)
            ?? throw new NotFoundException($"Approval delegation '{cmd.DelegationId}' was not found.");
        row.IsActive = false;
        row.UpdatedAtUtc = DateTime.UtcNow;
        await db.SaveChangesAsync(ct);
        return true;
    }
}

public sealed record LeaveRolloverResultDto(
    int EmployeesProcessed,
    int TotalCarriedForwardDays,
    int TotalEncashedDays,
    decimal EstimatedEncashmentPayout);

public sealed record RunLeaveYearEndRolloverCommand(
    int MaxCarryForwardDays = 10,
    int BaseAnnualGrant = 20,
    bool EncashExcess = true
) : ICommand<LeaveRolloverResultDto>;

public sealed class RunLeaveYearEndRolloverCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<RunLeaveYearEndRolloverCommand, LeaveRolloverResultDto>
{
    public async Task<LeaveRolloverResultDto> HandleAsync(
        RunLeaveYearEndRolloverCommand cmd,
        CancellationToken ct = default)
    {
        if (cmd.MaxCarryForwardDays is < 0 or > 30 || cmd.BaseAnnualGrant is < 10 or > 40)
        {
            throw new BusinessRuleException("Carry-forward cap must be 0–30 days and new year grant must be 10–40 days.");
        }

        var activeEmployees = await db.Employees.Where(e => e.IsActive).ToListAsync(ct);
        var carriedTotal = 0;
        var encashedTotal = 0;
        var encashAmount = 0m;

        foreach (var emp in activeEmployees)
        {
            var current = Math.Max(0, emp.AnnualLeaveBalance);
            var carried = Math.Min(current, cmd.MaxCarryForwardDays);
            var excess = Math.Max(0, current - cmd.MaxCarryForwardDays);

            carriedTotal += carried;
            if (cmd.EncashExcess && excess > 0)
            {
                encashedTotal += excess;
                encashAmount += decimal.Round((emp.BaseSalary / 260m) * excess, 2);
            }

            emp.AnnualLeaveBalance = cmd.BaseAnnualGrant + carried;
            emp.UpdatedAtUtc = DateTime.UtcNow;
        }

        await db.SaveChangesAsync(ct);
        return new LeaveRolloverResultDto(activeEmployees.Count, carriedTotal, encashedTotal, encashAmount);
    }
}

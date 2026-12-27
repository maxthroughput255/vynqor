using Dapper;
using Hrms.Application.Abstractions.CQRS;
using Hrms.Application.Abstractions.Data;
using Hrms.Application.Common;
using Hrms.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace Hrms.Application.Features.Budgets;

public sealed class DepartmentBudgetOverviewDto
{
    public Guid? BudgetId { get; init; }
    public Guid DepartmentId { get; init; }
    public string DepartmentCode { get; init; } = string.Empty;
    public string DepartmentName { get; init; } = string.Empty;
    public int FiscalYear { get; init; }
    public int HeadcountCap { get; init; }
    public int ActiveHeadcount { get; init; }
    public int OpenRequisitions { get; init; }
    public decimal AnnualCompensationBudget { get; init; }
    public decimal CommittedAnnualPayroll { get; init; }
    public decimal FiscalYearActualPayroll { get; init; }
    public decimal VarianceAmount { get; init; }
    public decimal UtilizationPercent { get; init; }
    public string StatusFlag { get; init; } = "Unallocated";
    public string Notes { get; init; } = string.Empty;
}

internal sealed class DepartmentBudgetRawRow
{
    public Guid? BudgetId { get; init; }
    public Guid DepartmentId { get; init; }
    public string DepartmentCode { get; init; } = string.Empty;
    public string DepartmentName { get; init; } = string.Empty;
    public int HeadcountCap { get; init; }
    public int ActiveHeadcount { get; init; }
    public int OpenRequisitions { get; init; }
    public decimal AnnualCompensationBudget { get; init; }
    public decimal CommittedAnnualPayroll { get; init; }
    public decimal FiscalYearActualPayroll { get; init; }
    public string? Notes { get; init; }
}

public sealed record GetDepartmentBudgetsQuery(int FiscalYear = 2026)
    : IQuery<IReadOnlyList<DepartmentBudgetOverviewDto>>;

public sealed class GetDepartmentBudgetsQueryHandler(IDbConnectionFactory connectionFactory)
    : IQueryHandler<GetDepartmentBudgetsQuery, IReadOnlyList<DepartmentBudgetOverviewDto>>
{
    public async Task<IReadOnlyList<DepartmentBudgetOverviewDto>> HandleAsync(
        GetDepartmentBudgetsQuery query,
        CancellationToken cancellationToken = default)
    {
        using var conn = connectionFactory.CreateConnection();
        const string sql = """
            SELECT
                b.Id AS BudgetId,
                d.Id AS DepartmentId,
                d.Code AS DepartmentCode,
                d.Name AS DepartmentName,
                COALESCE(b.HeadcountCap, 0) AS HeadcountCap,
                COALESCE((
                    SELECT COUNT(*)
                    FROM Employees e
                    WHERE e.DepartmentId = d.Id AND e.IsActive = 1
                ), 0) AS ActiveHeadcount,
                COALESCE((
                    SELECT SUM(r.Openings)
                    FROM JobRequisitions r
                    WHERE r.DepartmentId = d.Id AND r.Status = 0
                ), 0) AS OpenRequisitions,
                COALESCE(b.AnnualCompensationBudget, 0) AS AnnualCompensationBudget,
                COALESCE((
                    SELECT SUM(e.BaseSalary)
                    FROM Employees e
                    WHERE e.DepartmentId = d.Id AND e.IsActive = 1
                ), 0) AS CommittedAnnualPayroll,
                COALESCE((
                    SELECT SUM(p.GrossPay)
                    FROM PayrollRecords p
                    INNER JOIN Employees pe ON pe.Id = p.EmployeeId
                    WHERE pe.DepartmentId = d.Id AND p.Year = @FiscalYear
                ), 0) AS FiscalYearActualPayroll,
                b.Notes AS Notes
            FROM Departments d
            LEFT JOIN DepartmentBudgets b
                ON b.DepartmentId = d.Id AND b.FiscalYear = @FiscalYear
            ORDER BY d.Name;
            """;

        var rows = await conn.QueryAsync<DepartmentBudgetRawRow>(
            new CommandDefinition(sql, new { query.FiscalYear }, cancellationToken: cancellationToken));

        return rows
            .Select(r =>
            {
                var utilization = r.AnnualCompensationBudget > 0m
                    ? Math.Round((r.CommittedAnnualPayroll / r.AnnualCompensationBudget) * 100m, 1)
                    : 0m;
                var variance = r.AnnualCompensationBudget - r.CommittedAnnualPayroll;
                var status = r.AnnualCompensationBudget <= 0m && r.HeadcountCap <= 0
                    ? "Unallocated"
                    : r.CommittedAnnualPayroll > r.AnnualCompensationBudget ||
                      (r.HeadcountCap > 0 && r.ActiveHeadcount > r.HeadcountCap)
                        ? "Over Budget"
                        : utilization >= 85m || (r.HeadcountCap > 0 && r.ActiveHeadcount + r.OpenRequisitions > r.HeadcountCap)
                            ? "Near Cap"
                            : "On Track";

                return new DepartmentBudgetOverviewDto
                {
                    BudgetId = r.BudgetId,
                    DepartmentId = r.DepartmentId,
                    DepartmentCode = r.DepartmentCode,
                    DepartmentName = r.DepartmentName,
                    FiscalYear = query.FiscalYear,
                    HeadcountCap = r.HeadcountCap,
                    ActiveHeadcount = r.ActiveHeadcount,
                    OpenRequisitions = r.OpenRequisitions,
                    AnnualCompensationBudget = r.AnnualCompensationBudget,
                    CommittedAnnualPayroll = r.CommittedAnnualPayroll,
                    FiscalYearActualPayroll = r.FiscalYearActualPayroll,
                    VarianceAmount = variance,
                    UtilizationPercent = utilization,
                    StatusFlag = status,
                    Notes = r.Notes ?? string.Empty,
                };
            })
            .ToList();
    }
}

public sealed record UpsertDepartmentBudgetCommand(
    Guid DepartmentId,
    int FiscalYear,
    int HeadcountCap,
    decimal AnnualCompensationBudget,
    string? Notes) : ICommand<Guid>;

public sealed class UpsertDepartmentBudgetCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<UpsertDepartmentBudgetCommand, Guid>
{
    public async Task<Guid> HandleAsync(
        UpsertDepartmentBudgetCommand cmd,
        CancellationToken cancellationToken = default)
    {
        if (cmd.FiscalYear is < 2020 or > 2100)
        {
            throw new BusinessRuleException("Fiscal year must be between 2020 and 2100.");
        }
        if (cmd.HeadcountCap < 0)
        {
            throw new BusinessRuleException("Headcount cap cannot be negative.");
        }
        if (cmd.AnnualCompensationBudget < 0m)
        {
            throw new BusinessRuleException("Annual compensation budget cannot be negative.");
        }

        var departmentExists = await db.Departments.AnyAsync(d => d.Id == cmd.DepartmentId, cancellationToken);
        if (!departmentExists)
        {
            throw new NotFoundException($"Department '{cmd.DepartmentId}' was not found.");
        }

        var existing = await db.DepartmentBudgets.FirstOrDefaultAsync(
            b => b.DepartmentId == cmd.DepartmentId && b.FiscalYear == cmd.FiscalYear,
            cancellationToken);

        if (existing is null)
        {
            existing = new DepartmentBudget
            {
                DepartmentId = cmd.DepartmentId,
                FiscalYear = cmd.FiscalYear,
                HeadcountCap = cmd.HeadcountCap,
                AnnualCompensationBudget = cmd.AnnualCompensationBudget,
                Notes = cmd.Notes?.Trim() ?? string.Empty,
            };
            db.DepartmentBudgets.Add(existing);
        }
        else
        {
            existing.HeadcountCap = cmd.HeadcountCap;
            existing.AnnualCompensationBudget = cmd.AnnualCompensationBudget;
            existing.Notes = cmd.Notes?.Trim() ?? string.Empty;
            existing.UpdatedAtUtc = DateTime.UtcNow;
        }

        await db.SaveChangesAsync(cancellationToken);
        return existing.Id;
    }
}

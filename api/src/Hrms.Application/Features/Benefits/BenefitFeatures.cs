using Dapper;
using Hrms.Application.Abstractions.CQRS;
using Hrms.Application.Abstractions.Data;
using Hrms.Application.Common;
using Hrms.Domain.Entities;
using Hrms.Domain.Enums;
using Microsoft.EntityFrameworkCore;

namespace Hrms.Application.Features.Benefits;

public sealed class BenefitPlanDto
{
    public Guid Id { get; init; }
    public string Code { get; init; } = string.Empty;
    public string Name { get; init; } = string.Empty;
    public string Category { get; init; } = string.Empty;
    public string Provider { get; init; } = string.Empty;
    public string Description { get; init; } = string.Empty;
    public decimal EmployerMonthlyContribution { get; init; }
    public decimal EmployeeMonthlyContribution { get; init; }
    public bool IsActive { get; init; }
    public int EnrolledCount { get; init; }
}

public sealed record GetBenefitPlansQuery() : IQuery<IReadOnlyList<BenefitPlanDto>>;

public sealed class GetBenefitPlansQueryHandler(IDbConnectionFactory connectionFactory)
    : IQueryHandler<GetBenefitPlansQuery, IReadOnlyList<BenefitPlanDto>>
{
    public async Task<IReadOnlyList<BenefitPlanDto>> HandleAsync(
        GetBenefitPlansQuery query,
        CancellationToken cancellationToken = default)
    {
        const string sql = """
            SELECT
                p.Id,
                p.Code,
                p.Name,
                p.Category,
                p.Provider,
                p.Description,
                p.EmployerMonthlyContribution,
                p.EmployeeMonthlyContribution,
                p.IsActive,
                COUNT(CASE WHEN e.Status = 0 THEN 1 END) AS EnrolledCount
            FROM BenefitPlans p
            LEFT JOIN BenefitEnrollments e ON e.BenefitPlanId = p.Id
            GROUP BY
                p.Id, p.Code, p.Name, p.Category, p.Provider, p.Description,
                p.EmployerMonthlyContribution, p.EmployeeMonthlyContribution, p.IsActive
            ORDER BY p.Category, p.Name;
            """;

        using var conn = connectionFactory.CreateConnection();
        var rows = await conn.QueryAsync<BenefitPlanDto>(
            new CommandDefinition(sql, cancellationToken: cancellationToken));
        return rows.AsList();
    }
}

public sealed record CreateBenefitPlanCommand(
    string Code,
    string Name,
    string Category,
    string Provider,
    string Description,
    decimal EmployerMonthlyContribution,
    decimal EmployeeMonthlyContribution) : ICommand<Guid>;

public sealed class CreateBenefitPlanCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<CreateBenefitPlanCommand, Guid>
{
    public async Task<Guid> HandleAsync(CreateBenefitPlanCommand command, CancellationToken cancellationToken = default)
    {
        var code = command.Code.Trim().ToUpperInvariant();
        if (string.IsNullOrWhiteSpace(code) || string.IsNullOrWhiteSpace(command.Name) || string.IsNullOrWhiteSpace(command.Provider))
        {
            throw new BusinessRuleException("Plan code, name, and provider are required.");
        }

        if (command.EmployerMonthlyContribution < 0 || command.EmployeeMonthlyContribution < 0)
        {
            throw new BusinessRuleException("Monthly contributions cannot be negative.");
        }

        if (await db.BenefitPlans.AnyAsync(p => p.Code.ToUpper() == code, cancellationToken))
        {
            throw new BusinessRuleException($"Benefit plan code '{code}' already exists.");
        }

        var plan = new BenefitPlan
        {
            Code = code,
            Name = command.Name.Trim(),
            Category = string.IsNullOrWhiteSpace(command.Category) ? "Health" : command.Category.Trim(),
            Provider = command.Provider.Trim(),
            Description = command.Description.Trim(),
            EmployerMonthlyContribution = command.EmployerMonthlyContribution,
            EmployeeMonthlyContribution = command.EmployeeMonthlyContribution,
            IsActive = true,
        };

        db.BenefitPlans.Add(plan);
        await db.SaveChangesAsync(cancellationToken);
        return plan.Id;
    }
}

public sealed class BenefitEnrollmentDto
{
    public Guid Id { get; init; }
    public Guid EmployeeId { get; init; }
    public string EmployeeName { get; init; } = string.Empty;
    public string EmployeeCode { get; init; } = string.Empty;
    public Guid BenefitPlanId { get; init; }
    public string PlanCode { get; init; } = string.Empty;
    public string PlanName { get; init; } = string.Empty;
    public string PlanCategory { get; init; } = string.Empty;
    public string CoverageTier { get; init; } = string.Empty;
    public string Status { get; init; } = string.Empty;
    public decimal EmployerMonthlyContribution { get; init; }
    public decimal EmployeeMonthlyContribution { get; init; }
    public DateTime EnrolledAtUtc { get; init; }
}

public sealed record GetBenefitEnrollmentsQuery(Guid? EmployeeId = null) : IQuery<IReadOnlyList<BenefitEnrollmentDto>>;

public sealed class GetBenefitEnrollmentsQueryHandler(IDbConnectionFactory connectionFactory)
    : IQueryHandler<GetBenefitEnrollmentsQuery, IReadOnlyList<BenefitEnrollmentDto>>
{
    public async Task<IReadOnlyList<BenefitEnrollmentDto>> HandleAsync(
        GetBenefitEnrollmentsQuery query,
        CancellationToken cancellationToken = default)
    {
        const string sql = """
            SELECT
                be.Id,
                be.EmployeeId,
                emp.FullName AS EmployeeName,
                emp.EmployeeCode,
                be.BenefitPlanId,
                p.Code AS PlanCode,
                p.Name AS PlanName,
                p.Category AS PlanCategory,
                CASE be.CoverageTier
                    WHEN 0 THEN 'Employee'
                    WHEN 1 THEN 'EmployeeAndSpouse'
                    ELSE 'Family'
                END AS CoverageTier,
                CASE be.Status
                    WHEN 0 THEN 'Active'
                    ELSE 'Waived'
                END AS Status,
                p.EmployerMonthlyContribution,
                p.EmployeeMonthlyContribution,
                be.EnrolledAtUtc
            FROM BenefitEnrollments be
            INNER JOIN Employees emp ON emp.Id = be.EmployeeId
            INNER JOIN BenefitPlans p ON p.Id = be.BenefitPlanId
            WHERE (@EmployeeId IS NULL OR be.EmployeeId = @EmployeeId)
            ORDER BY emp.FullName, p.Category;
            """;

        using var conn = connectionFactory.CreateConnection();
        var rows = await conn.QueryAsync<BenefitEnrollmentDto>(
            new CommandDefinition(sql, new { query.EmployeeId }, cancellationToken: cancellationToken));
        return rows.AsList();
    }
}

public sealed record EnrollBenefitCommand(
    Guid EmployeeId,
    Guid BenefitPlanId,
    CoverageTier CoverageTier,
    BenefitEnrollmentStatus Status) : ICommand<Guid>;

public sealed class EnrollBenefitCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<EnrollBenefitCommand, Guid>
{
    public async Task<Guid> HandleAsync(EnrollBenefitCommand command, CancellationToken cancellationToken = default)
    {
        var empExists = await db.Employees.AnyAsync(e => e.Id == command.EmployeeId, cancellationToken);
        if (!empExists)
        {
            throw new NotFoundException($"Employee '{command.EmployeeId}' was not found.");
        }

        var plan = await db.BenefitPlans.FirstOrDefaultAsync(p => p.Id == command.BenefitPlanId, cancellationToken)
            ?? throw new NotFoundException($"Benefit plan '{command.BenefitPlanId}' was not found.");

        if (!plan.IsActive && command.Status == BenefitEnrollmentStatus.Active)
        {
            throw new BusinessRuleException("Cannot enroll in an inactive benefit plan.");
        }

        var existing = await db.BenefitEnrollments.FirstOrDefaultAsync(
            e => e.EmployeeId == command.EmployeeId && e.BenefitPlanId == command.BenefitPlanId,
            cancellationToken);

        if (existing is not null)
        {
            existing.CoverageTier = command.CoverageTier;
            existing.Status = command.Status;
            existing.EnrolledAtUtc = DateTime.UtcNow;
            existing.UpdatedAtUtc = DateTime.UtcNow;
            await db.SaveChangesAsync(cancellationToken);
            return existing.Id;
        }

        var enrollment = new BenefitEnrollment
        {
            EmployeeId = command.EmployeeId,
            BenefitPlanId = command.BenefitPlanId,
            CoverageTier = command.CoverageTier,
            Status = command.Status,
            EnrolledAtUtc = DateTime.UtcNow,
        };
        db.BenefitEnrollments.Add(enrollment);
        await db.SaveChangesAsync(cancellationToken);
        return enrollment.Id;
    }
}

public sealed class CompensationTimelineItemDto
{
    public Guid Id { get; init; }
    public Guid EmployeeId { get; init; }
    public string EmployeeName { get; init; } = string.Empty;
    public string EmployeeCode { get; init; } = string.Empty;
    public string DepartmentName { get; init; } = string.Empty;
    public decimal PreviousSalary { get; init; }
    public decimal NewSalary { get; init; }
    public DateTime EffectiveDate { get; init; }
    public string Reason { get; init; } = string.Empty;
    public string ChangedBy { get; init; } = string.Empty;
}

public sealed record GetCompensationTimelineQuery(Guid? EmployeeId = null) : IQuery<IReadOnlyList<CompensationTimelineItemDto>>;

public sealed class GetCompensationTimelineQueryHandler(IDbConnectionFactory connectionFactory)
    : IQueryHandler<GetCompensationTimelineQuery, IReadOnlyList<CompensationTimelineItemDto>>
{
    public async Task<IReadOnlyList<CompensationTimelineItemDto>> HandleAsync(
        GetCompensationTimelineQuery query,
        CancellationToken cancellationToken = default)
    {
        const string sql = """
            SELECT
                s.Id,
                s.EmployeeId,
                e.FullName AS EmployeeName,
                e.EmployeeCode,
                d.Name AS DepartmentName,
                s.PreviousSalary,
                s.NewSalary,
                s.EffectiveDate,
                s.Reason,
                s.ChangedBy
            FROM SalaryRevisions s
            INNER JOIN Employees e ON e.Id = s.EmployeeId
            INNER JOIN Departments d ON d.Id = e.DepartmentId
            WHERE (@EmployeeId IS NULL OR s.EmployeeId = @EmployeeId)
            ORDER BY s.EffectiveDate DESC, s.CreatedAtUtc DESC;
            """;

        using var conn = connectionFactory.CreateConnection();
        var rows = await conn.QueryAsync<CompensationTimelineItemDto>(
            new CommandDefinition(sql, new { query.EmployeeId }, cancellationToken: cancellationToken));
        return rows.AsList();
    }
}

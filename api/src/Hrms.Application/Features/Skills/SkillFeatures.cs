using Dapper;
using Hrms.Application.Abstractions.CQRS;
using Hrms.Application.Abstractions.Data;
using Hrms.Application.Common;
using Hrms.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace Hrms.Application.Features.Skills;

public sealed class EmployeeSkillDto
{
    public Guid Id { get; init; }
    public Guid EmployeeId { get; init; }
    public string EmployeeCode { get; init; } = string.Empty;
    public string EmployeeName { get; init; } = string.Empty;
    public string DepartmentName { get; init; } = string.Empty;
    public string RoleTitle { get; init; } = string.Empty;
    public string SkillName { get; init; } = string.Empty;
    public string Category { get; init; } = string.Empty;
    public int ProficiencyLevel { get; init; }
    public string ProficiencyLabel => ProficiencyLevel switch
    {
        4 => "Expert",
        3 => "Advanced",
        2 => "Intermediate",
        _ => "Beginner",
    };
    public decimal YearsExperience { get; init; }
    public bool IsVerified { get; init; }
    public string VerifiedBy { get; init; } = string.Empty;
    public string CertificationName { get; init; } = string.Empty;
}

public sealed class BenchSkillMatchDto
{
    public Guid EmployeeId { get; init; }
    public string EmployeeCode { get; init; } = string.Empty;
    public string FullName { get; init; } = string.Empty;
    public string RoleTitle { get; init; } = string.Empty;
    public string DepartmentName { get; init; } = string.Empty;
    public string Location { get; init; } = string.Empty;
    public int AllocatedPercent { get; init; }
    public int AvailablePercent { get; init; }
    public int MatchPercent { get; init; }
    public decimal FitScore { get; init; }
    public IReadOnlyList<string> MatchedSkills { get; init; } = [];
    public IReadOnlyList<string> MissingSkills { get; init; } = [];
    public IReadOnlyList<EmployeeSkillDto> Skills { get; init; } = [];
}

public sealed record GetEmployeeSkillsQuery(
    Guid? EmployeeId = null,
    string? Category = null,
    string? Search = null
) : IQuery<IReadOnlyList<EmployeeSkillDto>>;

public sealed class GetEmployeeSkillsQueryHandler(IDbConnectionFactory connectionFactory)
    : IQueryHandler<GetEmployeeSkillsQuery, IReadOnlyList<EmployeeSkillDto>>
{
    public async Task<IReadOnlyList<EmployeeSkillDto>> HandleAsync(
        GetEmployeeSkillsQuery query,
        CancellationToken ct = default)
    {
        using var conn = connectionFactory.CreateConnection();
        const string sql = """
            SELECT
                s.Id,
                s.EmployeeId,
                e.EmployeeCode,
                e.FullName AS EmployeeName,
                d.Name AS DepartmentName,
                e.Role AS RoleTitle,
                s.SkillName,
                s.Category,
                s.ProficiencyLevel,
                s.YearsExperience,
                s.IsVerified,
                s.VerifiedBy,
                s.CertificationName
            FROM EmployeeSkills s
            INNER JOIN Employees e ON e.Id = s.EmployeeId
            INNER JOIN Departments d ON d.Id = e.DepartmentId
            WHERE e.IsActive = 1
              AND (@EmployeeId IS NULL OR s.EmployeeId = @EmployeeId)
              AND (@Category IS NULL OR @Category = '' OR s.Category = @Category)
            ORDER BY e.FullName, s.ProficiencyLevel DESC, s.SkillName;
            """;

        var rows = (await conn.QueryAsync<EmployeeSkillDto>(
            new CommandDefinition(sql, new { query.EmployeeId, query.Category }, cancellationToken: ct))).ToList();

        if (!string.IsNullOrWhiteSpace(query.Search))
        {
            var term = query.Search.Trim();
            rows = rows.Where(r =>
                r.SkillName.Contains(term, StringComparison.OrdinalIgnoreCase) ||
                r.EmployeeName.Contains(term, StringComparison.OrdinalIgnoreCase) ||
                r.Category.Contains(term, StringComparison.OrdinalIgnoreCase) ||
                r.CertificationName.Contains(term, StringComparison.OrdinalIgnoreCase)).ToList();
        }

        return rows;
    }
}

public sealed record GetBenchSkillMatchesQuery(
    string? RequiredSkillsCsv = null,
    int MinProficiency = 1,
    string? DepartmentName = null,
    bool OnlyWithCapacity = false
) : IQuery<IReadOnlyList<BenchSkillMatchDto>>;

internal sealed class SkillPoolEmployeeRow
{
    public Guid EmployeeId { get; init; }
    public string EmployeeCode { get; init; } = string.Empty;
    public string FullName { get; init; } = string.Empty;
    public string RoleTitle { get; init; } = string.Empty;
    public string DepartmentName { get; init; } = string.Empty;
    public string Location { get; init; } = string.Empty;
    public int AllocatedPercent { get; init; }
}

public sealed class GetBenchSkillMatchesQueryHandler(IDbConnectionFactory connectionFactory)
    : IQueryHandler<GetBenchSkillMatchesQuery, IReadOnlyList<BenchSkillMatchDto>>
{
    public async Task<IReadOnlyList<BenchSkillMatchDto>> HandleAsync(
        GetBenchSkillMatchesQuery query,
        CancellationToken ct = default)
    {
        using var conn = connectionFactory.CreateConnection();
        const string empSql = """
            SELECT
                e.Id AS EmployeeId,
                e.EmployeeCode,
                e.FullName,
                e.Role AS RoleTitle,
                d.Name AS DepartmentName,
                e.Location,
                COALESCE(SUM(CASE WHEN pa.IsActive = 1 THEN pa.AllocationPercent ELSE 0 END), 0) AS AllocatedPercent
            FROM Employees e
            INNER JOIN Departments d ON d.Id = e.DepartmentId
            LEFT JOIN ProjectAllocations pa ON pa.EmployeeId = e.Id
            WHERE e.IsActive = 1
            GROUP BY e.Id, e.EmployeeCode, e.FullName, e.Role, d.Name, e.Location
            ORDER BY e.FullName;
            """;

        const string skillSql = """
            SELECT
                s.Id,
                s.EmployeeId,
                e.EmployeeCode,
                e.FullName AS EmployeeName,
                d.Name AS DepartmentName,
                e.Role AS RoleTitle,
                s.SkillName,
                s.Category,
                s.ProficiencyLevel,
                s.YearsExperience,
                s.IsVerified,
                s.VerifiedBy,
                s.CertificationName
            FROM EmployeeSkills s
            INNER JOIN Employees e ON e.Id = s.EmployeeId
            INNER JOIN Departments d ON d.Id = e.DepartmentId
            WHERE e.IsActive = 1;
            """;

        var emps = (await conn.QueryAsync<SkillPoolEmployeeRow>(
            new CommandDefinition(empSql, cancellationToken: ct))).ToList();
        var skillsByEmp = (await conn.QueryAsync<EmployeeSkillDto>(
            new CommandDefinition(skillSql, cancellationToken: ct)))
            .GroupBy(s => s.EmployeeId)
            .ToDictionary(g => g.Key, g => (IReadOnlyList<EmployeeSkillDto>)g.OrderByDescending(x => x.ProficiencyLevel).ToList());

        var requiredSkills = (query.RequiredSkillsCsv ?? string.Empty)
            .Split([',', ';'], StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .ToList();

        var results = new List<BenchSkillMatchDto>();
        foreach (var emp in emps)
        {
            if (!string.IsNullOrWhiteSpace(query.DepartmentName) &&
                !emp.DepartmentName.Equals(query.DepartmentName, StringComparison.OrdinalIgnoreCase))
            {
                continue;
            }

            var free = Math.Max(0, 100 - emp.AllocatedPercent);
            if (query.OnlyWithCapacity && free <= 0)
            {
                continue;
            }

            var empSkills = skillsByEmp.GetValueOrDefault(emp.EmployeeId, []);
            var qualified = empSkills.Where(s => s.ProficiencyLevel >= query.MinProficiency).ToList();

            List<string> matched;
            List<string> missing;
            int matchPct;

            if (requiredSkills.Count == 0)
            {
                matched = qualified.Select(s => s.SkillName).Take(5).ToList();
                missing = [];
                matchPct = qualified.Count > 0 ? 100 : 0;
            }
            else
            {
                matched = requiredSkills
                    .Where(req => qualified.Any(s =>
                        s.SkillName.Contains(req, StringComparison.OrdinalIgnoreCase) ||
                        req.Contains(s.SkillName, StringComparison.OrdinalIgnoreCase)))
                    .ToList();
                missing = requiredSkills.Except(matched, StringComparer.OrdinalIgnoreCase).ToList();
                matchPct = (int)Math.Round((double)matched.Count / requiredSkills.Count * 100.0);
            }

            // Weighted ranking: 65% skill coverage + 35% bench availability
            var fitScore = Math.Round(matchPct * 0.65m + free * 0.35m, 1);

            results.Add(new BenchSkillMatchDto
            {
                EmployeeId = emp.EmployeeId,
                EmployeeCode = emp.EmployeeCode,
                FullName = emp.FullName,
                RoleTitle = emp.RoleTitle,
                DepartmentName = emp.DepartmentName,
                Location = emp.Location,
                AllocatedPercent = emp.AllocatedPercent,
                AvailablePercent = free,
                MatchPercent = matchPct,
                FitScore = fitScore,
                MatchedSkills = matched,
                MissingSkills = missing,
                Skills = empSkills,
            });
        }

        return results
            .OrderByDescending(r => r.MatchPercent)
            .ThenByDescending(r => r.AvailablePercent)
            .ThenBy(r => r.FullName)
            .ToList();
    }
}

public sealed record UpsertEmployeeSkillCommand(
    Guid EmployeeId,
    string SkillName,
    string Category,
    int ProficiencyLevel,
    decimal YearsExperience,
    string? CertificationName
) : ICommand<Guid>;

public sealed class UpsertEmployeeSkillCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<UpsertEmployeeSkillCommand, Guid>
{
    public async Task<Guid> HandleAsync(UpsertEmployeeSkillCommand cmd, CancellationToken ct = default)
    {
        var skillName = (cmd.SkillName ?? string.Empty).Trim();
        if (string.IsNullOrWhiteSpace(skillName))
        {
            throw new BusinessRuleException("Skill name is required.");
        }

        if (cmd.ProficiencyLevel is < 1 or > 4)
        {
            throw new BusinessRuleException("Proficiency level must be between 1 (Beginner) and 4 (Expert).");
        }

        if (cmd.YearsExperience < 0m || cmd.YearsExperience > 60m)
        {
            throw new BusinessRuleException("Years of experience must be between 0 and 60.");
        }

        var empExists = await db.Employees.AnyAsync(e => e.Id == cmd.EmployeeId && e.IsActive, ct);
        if (!empExists)
        {
            throw new NotFoundException($"Employee '{cmd.EmployeeId}' was not found.");
        }

        var existing = await db.EmployeeSkills.FirstOrDefaultAsync(
            s => s.EmployeeId == cmd.EmployeeId && s.SkillName.ToLower() == skillName.ToLower(),
            ct);

        if (existing is null)
        {
            existing = new EmployeeSkill
            {
                EmployeeId = cmd.EmployeeId,
                SkillName = skillName,
                Category = string.IsNullOrWhiteSpace(cmd.Category) ? "Engineering" : cmd.Category.Trim(),
                ProficiencyLevel = cmd.ProficiencyLevel,
                YearsExperience = cmd.YearsExperience,
                CertificationName = (cmd.CertificationName ?? string.Empty).Trim(),
            };
            db.EmployeeSkills.Add(existing);
        }
        else
        {
            existing.Category = string.IsNullOrWhiteSpace(cmd.Category) ? existing.Category : cmd.Category.Trim();
            existing.ProficiencyLevel = cmd.ProficiencyLevel;
            existing.YearsExperience = cmd.YearsExperience;
            existing.CertificationName = (cmd.CertificationName ?? string.Empty).Trim();
            existing.UpdatedAtUtc = DateTime.UtcNow;
        }

        await db.SaveChangesAsync(ct);
        return existing.Id;
    }
}

public sealed record VerifyEmployeeSkillCommand(
    Guid SkillId,
    bool IsVerified,
    string? VerifiedBy
) : ICommand<bool>;

public sealed class VerifyEmployeeSkillCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<VerifyEmployeeSkillCommand, bool>
{
    public async Task<bool> HandleAsync(VerifyEmployeeSkillCommand cmd, CancellationToken ct = default)
    {
        var skill = await db.EmployeeSkills.FirstOrDefaultAsync(s => s.Id == cmd.SkillId, ct)
            ?? throw new NotFoundException($"Skill entry '{cmd.SkillId}' was not found.");

        skill.IsVerified = cmd.IsVerified;
        skill.VerifiedBy = cmd.IsVerified ? (cmd.VerifiedBy ?? "HR & Delivery Lead").Trim() : string.Empty;
        skill.UpdatedAtUtc = DateTime.UtcNow;

        await db.SaveChangesAsync(ct);
        return skill.IsVerified;
    }
}

public sealed record DeleteEmployeeSkillCommand(Guid SkillId) : ICommand<bool>;

public sealed class DeleteEmployeeSkillCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<DeleteEmployeeSkillCommand, bool>
{
    public async Task<bool> HandleAsync(DeleteEmployeeSkillCommand cmd, CancellationToken ct = default)
    {
        var skill = await db.EmployeeSkills.FirstOrDefaultAsync(s => s.Id == cmd.SkillId, ct)
            ?? throw new NotFoundException($"Skill entry '{cmd.SkillId}' was not found.");
        db.EmployeeSkills.Remove(skill);
        await db.SaveChangesAsync(ct);
        return true;
    }
}

using Dapper;
using Hrms.Application.Abstractions.CQRS;
using Hrms.Application.Abstractions.Data;
using Hrms.Application.Common;
using Hrms.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace Hrms.Application.Features.Analytics;

public sealed class FlightRiskFactorDto
{
    public string Factor { get; init; } = string.Empty;
    public int ImpactPoints { get; init; }
    public string Detail { get; init; } = string.Empty;
}

public sealed class EmployeeFlightRiskDto
{
    public Guid EmployeeId { get; init; }
    public string EmployeeCode { get; init; } = string.Empty;
    public string EmployeeName { get; init; } = string.Empty;
    public string RoleTitle { get; init; } = string.Empty;
    public string DepartmentName { get; init; } = string.Empty;
    public int TenureMonths { get; init; }
    public int RiskScore { get; init; }
    public string RiskTier { get; init; } = "Low";
    public string PrimaryDriver { get; init; } = string.Empty;
    public IReadOnlyList<FlightRiskFactorDto> RiskFactors { get; init; } = [];
    public string RecommendedAction { get; init; } = string.Empty;
    public Guid? ActiveInterventionId { get; init; }
    public string? ActiveInterventionSummary { get; init; }
    public string? ActiveInterventionStatus { get; init; }
}

public sealed class DepartmentFlightRiskDto
{
    public string DepartmentName { get; init; } = string.Empty;
    public int Headcount { get; init; }
    public int HighOrCriticalCount { get; init; }
    public double AverageRiskScore { get; init; }
}

public sealed class FlightRiskReportDto
{
    public int TotalEvaluated { get; init; }
    public int CriticalCount { get; init; }
    public int HighCount { get; init; }
    public int ModerateCount { get; init; }
    public int LowCount { get; init; }
    public int ActiveInterventionsCount { get; init; }
    public double PredictedTurnoverRatePercent { get; init; }
    public IReadOnlyList<DepartmentFlightRiskDto> ByDepartment { get; init; } = [];
    public IReadOnlyList<EmployeeFlightRiskDto> Employees { get; init; } = [];
}

public sealed class FlightRiskEmpRow
{
    public Guid Id { get; init; }
    public string EmployeeCode { get; init; } = string.Empty;
    public string FullName { get; init; } = string.Empty;
    public string Role { get; init; } = string.Empty;
    public string DepartmentName { get; init; } = string.Empty;
    public decimal BaseSalary { get; init; }
    public DateTime HireDate { get; init; }
}

public sealed class FlightRiskRevRow
{
    public Guid EmployeeId { get; init; }
    public DateTime EffectiveDate { get; init; }
    public decimal PreviousSalary { get; init; }
    public decimal NewSalary { get; init; }
}

public sealed class FlightRiskAttendanceRow
{
    public Guid EmployeeId { get; init; }
    public DateTime WorkDate { get; init; }
    public decimal OvertimeHours { get; init; }
}

public sealed class FlightRiskSuccessionRow
{
    public Guid EmployeeId { get; init; }
    public string RetentionRisk { get; init; } = string.Empty;
}

public sealed class FlightRiskReviewRow
{
    public Guid EmployeeId { get; init; }
    public int? ManagerRating { get; init; }
    public int? SelfRating { get; init; }
}

public sealed class FlightRiskPipRow
{
    public Guid EmployeeId { get; init; }
    public string Status { get; init; } = string.Empty;
}

public sealed class FlightRiskOneOnOneRow
{
    public Guid EmployeeId { get; init; }
    public DateTime MeetingDate { get; init; }
    public int MoodRating { get; init; }
}

public sealed class FlightRiskAllocationRow
{
    public Guid EmployeeId { get; init; }
    public int AllocationPercent { get; init; }
}

public sealed class FlightRiskInterventionRow
{
    public Guid Id { get; init; }
    public Guid EmployeeId { get; init; }
    public string ActionType { get; init; } = string.Empty;
    public string Notes { get; init; } = string.Empty;
    public string Status { get; init; } = string.Empty;
    public DateTime CreatedAtUtc { get; init; }
}

public sealed record GetFlightRiskReportQuery(string? DepartmentName = null) : IQuery<FlightRiskReportDto>;

public sealed class GetFlightRiskReportQueryHandler(IDbConnectionFactory connectionFactory)
    : IQueryHandler<GetFlightRiskReportQuery, FlightRiskReportDto>
{
    public async Task<FlightRiskReportDto> HandleAsync(
        GetFlightRiskReportQuery query,
        CancellationToken cancellationToken = default)
    {
        const string sql = """
            SELECT e.Id, e.EmployeeCode, e.FullName, e.Role, d.Name AS DepartmentName, e.BaseSalary, e.HireDate
            FROM Employees e
            INNER JOIN Departments d ON d.Id = e.DepartmentId
            WHERE e.IsActive = 1;

            SELECT EmployeeId, EffectiveDate, PreviousSalary, NewSalary
            FROM SalaryRevisions;

            SELECT EmployeeId, WorkDate, OvertimeHours
            FROM AttendanceLogs;

            SELECT EmployeeId, RetentionRisk
            FROM SuccessionPlans;

            SELECT EmployeeId, ManagerRating, SelfRating
            FROM PerformanceReviews;

            SELECT EmployeeId, Status
            FROM PerformanceImprovementPlans;

            SELECT EmployeeId, MeetingDate, MoodRating
            FROM OneOnOneMeetings;

            SELECT EmployeeId, AllocationPercent
            FROM ProjectAllocations
            WHERE IsActive = 1;

            SELECT Id, EmployeeId, ActionType, Notes, Status, CreatedAtUtc
            FROM AttritionInterventions
            ORDER BY CreatedAtUtc DESC;
            """;

        using var conn = connectionFactory.CreateConnection();
        using var multi = await conn.QueryMultipleAsync(new CommandDefinition(sql, cancellationToken: cancellationToken));

        var employees = (await multi.ReadAsync<FlightRiskEmpRow>()).AsList();
        var revisions = (await multi.ReadAsync<FlightRiskRevRow>()).AsList();
        var attendance = (await multi.ReadAsync<FlightRiskAttendanceRow>()).AsList();
        var successions = (await multi.ReadAsync<FlightRiskSuccessionRow>()).AsList();
        var reviews = (await multi.ReadAsync<FlightRiskReviewRow>()).AsList();
        var pips = (await multi.ReadAsync<FlightRiskPipRow>()).AsList();
        var oneOnOnes = (await multi.ReadAsync<FlightRiskOneOnOneRow>()).AsList();
        var allocations = (await multi.ReadAsync<FlightRiskAllocationRow>()).AsList();
        var interventions = (await multi.ReadAsync<FlightRiskInterventionRow>()).AsList();

        var now = DateTime.UtcNow;
        var deptAverages = employees
            .GroupBy(e => e.DepartmentName)
            .ToDictionary(g => g.Key, g => g.Average(x => x.BaseSalary), StringComparer.OrdinalIgnoreCase);

        var scored = new List<EmployeeFlightRiskDto>(employees.Count);

        foreach (var emp in employees)
        {
            if (!string.IsNullOrWhiteSpace(query.DepartmentName)
                && !string.Equals(query.DepartmentName, "All", StringComparison.OrdinalIgnoreCase)
                && !string.Equals(query.DepartmentName, emp.DepartmentName, StringComparison.OrdinalIgnoreCase))
            {
                continue;
            }

            var tenureMonths = Math.Max(1, (int)Math.Round((now - emp.HireDate).TotalDays / 30.4));
            var factors = new List<FlightRiskFactorDto>();
            var score = 10; // Baseline natural mobility

            // 1. Compensation stagnation (>12 months since last real increase) or below department average
            var latestRaise = revisions
                .Where(r => r.EmployeeId == emp.Id && r.NewSalary > r.PreviousSalary)
                .OrderByDescending(r => r.EffectiveDate)
                .FirstOrDefault();
            var monthsSincePayChange = latestRaise is not null
                ? Math.Max(0, (int)Math.Round((now - latestRaise.EffectiveDate).TotalDays / 30.4))
                : tenureMonths;

            if (monthsSincePayChange >= 14)
            {
                factors.Add(new FlightRiskFactorDto
                {
                    Factor = "Compensation Review Lag",
                    ImpactPoints = 24,
                    Detail = $"{monthsSincePayChange} months since last base compensation change",
                });
                score += 24;
            }

            if (deptAverages.TryGetValue(emp.DepartmentName, out var deptAvg) && deptAvg > 0 && emp.BaseSalary < deptAvg * 0.88m)
            {
                factors.Add(new FlightRiskFactorDto
                {
                    Factor = "Below Peer Pay Band",
                    ImpactPoints = 16,
                    Detail = $"Base salary sits below {emp.DepartmentName} peer median",
                });
                score += 16;
            }

            // 2. Overtime & project workload burnout
            var recentOvertime = attendance
                .Where(a => a.EmployeeId == emp.Id && (now - a.WorkDate).TotalDays <= 35)
                .Sum(a => a.OvertimeHours);
            if (recentOvertime >= 10m)
            {
                factors.Add(new FlightRiskFactorDto
                {
                    Factor = "Elevated Overtime Load",
                    ImpactPoints = 20,
                    Detail = $"{recentOvertime:0.#} overtime hours recorded recently",
                });
                score += 20;
            }

            var allocTotal = allocations.Where(a => a.EmployeeId == emp.Id).Sum(a => a.AllocationPercent);
            if (allocTotal >= 95)
            {
                factors.Add(new FlightRiskFactorDto
                {
                    Factor = "High Project Utilization",
                    ImpactPoints = 14,
                    Detail = $"{allocTotal}% active capacity allocated across projects",
                });
                score += 14;
            }

            // 3. Succession retention flag / PIP / low coaching sentiment
            var succ = successions.FirstOrDefault(s => s.EmployeeId == emp.Id);
            if (succ is not null && string.Equals(succ.RetentionRisk, "High", StringComparison.OrdinalIgnoreCase))
            {
                factors.Add(new FlightRiskFactorDto
                {
                    Factor = "High Retention Risk Flag",
                    ImpactPoints = 24,
                    Detail = "Flagged as high retention sensitivity in talent calibration",
                });
                score += 24;
            }
            else if (succ is not null && string.Equals(succ.RetentionRisk, "Medium", StringComparison.OrdinalIgnoreCase))
            {
                factors.Add(new FlightRiskFactorDto
                {
                    Factor = "Moderate Retention Watch",
                    ImpactPoints = 12,
                    Detail = "Marked medium retention risk in succession planning",
                });
                score += 12;
            }

            var activePip = pips.FirstOrDefault(p => p.EmployeeId == emp.Id && p.Status is "Active" or "Escalated");
            if (activePip is not null)
            {
                factors.Add(new FlightRiskFactorDto
                {
                    Factor = "Active Performance Coaching Plan",
                    ImpactPoints = 22,
                    Detail = $"Currently enrolled in {activePip.Status} PIP workflow",
                });
                score += 22;
            }

            var latest1on1 = oneOnOnes
                .Where(m => m.EmployeeId == emp.Id)
                .OrderByDescending(m => m.MeetingDate)
                .FirstOrDefault();
            if (latest1on1 is null)
            {
                factors.Add(new FlightRiskFactorDto
                {
                    Factor = "Missing 1-on-1 Coaching Cadence",
                    ImpactPoints = 12,
                    Detail = "No recent structured 1-on-1 manager check-in recorded",
                });
                score += 12;
            }
            else if (latest1on1.MoodRating <= 2)
            {
                factors.Add(new FlightRiskFactorDto
                {
                    Factor = "Low 1-on-1 Sentiment Score",
                    ImpactPoints = 18,
                    Detail = $"Recent coaching check-in sentiment rated {latest1on1.MoodRating}/5",
                });
                score += 18;
            }

            var latestReview = reviews.FirstOrDefault(r => r.EmployeeId == emp.Id);
            if (latestReview?.ManagerRating is >= 5 && monthsSincePayChange >= 12)
            {
                factors.Add(new FlightRiskFactorDto
                {
                    Factor = "Top Performer Seeking Progression",
                    ImpactPoints = 14,
                    Detail = "5/5 rating without recent promotion or merit cycle update",
                });
                score += 14;
            }

            // 4. Tenure cliff window (6-12m ramp dropoff or 24-36m plateau)
            if (tenureMonths is >= 6 and <= 12 or >= 24 and <= 36)
            {
                factors.Add(new FlightRiskFactorDto
                {
                    Factor = "Milestone Tenure Window",
                    ImpactPoints = 10,
                    Detail = $"{tenureMonths} months tenure falls in classic career-evaluation window",
                });
                score += 10;
            }

            // 5. Retention intervention mitigation
            var latestIntervention = interventions.FirstOrDefault(i => i.EmployeeId == emp.Id);
            if (latestIntervention is not null && latestIntervention.Status is "Planned" or "InProgress" or "Retained")
            {
                score = Math.Max(8, score - (latestIntervention.Status == "Retained" ? 22 : 12));
            }

            var finalScore = Math.Clamp(score, 5, 96);
            var tier = finalScore >= 70 ? "Critical" : finalScore >= 50 ? "High" : finalScore >= 30 ? "Moderate" : "Low";
            var orderedFactors = factors.OrderByDescending(f => f.ImpactPoints).ToList();
            var topFactor = orderedFactors.FirstOrDefault()?.Factor ?? "Balanced Engagement";
            var recommendation = tier switch
            {
                "Critical" => "Immediate executive stay interview + fast-track compensation or mobility review within 7 days.",
                "High" => "Schedule manager stay interview, audit workload balance, and align next merit cycle target.",
                "Moderate" => "Conduct structured career growth check-in during upcoming 1-on-1 meeting.",
                _ => "Maintain quarterly engagement and recognition cadence.",
            };

            scored.Add(new EmployeeFlightRiskDto
            {
                EmployeeId = emp.Id,
                EmployeeCode = emp.EmployeeCode,
                EmployeeName = emp.FullName,
                RoleTitle = emp.Role,
                DepartmentName = emp.DepartmentName,
                TenureMonths = tenureMonths,
                RiskScore = finalScore,
                RiskTier = tier,
                PrimaryDriver = topFactor,
                RiskFactors = orderedFactors,
                RecommendedAction = recommendation,
                ActiveInterventionId = latestIntervention?.Id,
                ActiveInterventionSummary = latestIntervention is not null
                    ? $"{latestIntervention.ActionType} · {latestIntervention.Notes}"
                    : null,
                ActiveInterventionStatus = latestIntervention?.Status,
            });
        }

        var sorted = scored.OrderByDescending(s => s.RiskScore).ThenBy(s => s.EmployeeName).ToList();
        var deptSummary = sorted
            .GroupBy(e => e.DepartmentName)
            .Select(g => new DepartmentFlightRiskDto
            {
                DepartmentName = g.Key,
                Headcount = g.Count(),
                HighOrCriticalCount = g.Count(x => x.RiskTier is "Critical" or "High"),
                AverageRiskScore = Math.Round(g.Average(x => x.RiskScore), 1),
            })
            .OrderByDescending(d => d.AverageRiskScore)
            .ToList();

        var total = sorted.Count;
        var critical = sorted.Count(s => s.RiskTier == "Critical");
        var high = sorted.Count(s => s.RiskTier == "High");
        var moderate = sorted.Count(s => s.RiskTier == "Moderate");
        var low = sorted.Count(s => s.RiskTier == "Low");
        var predictedTurnover = total > 0
            ? Math.Round(((critical * 0.65) + (high * 0.35) + (moderate * 0.12)) / total * 100.0, 1)
            : 0.0;

        return new FlightRiskReportDto
        {
            TotalEvaluated = total,
            CriticalCount = critical,
            HighCount = high,
            ModerateCount = moderate,
            LowCount = low,
            ActiveInterventionsCount = interventions.Count(i => i.Status is "Planned" or "InProgress"),
            PredictedTurnoverRatePercent = predictedTurnover,
            ByDepartment = deptSummary,
            Employees = sorted,
        };
    }
}

public sealed record CreateAttritionInterventionCommand(
    Guid EmployeeId,
    int RiskScoreAtCreation,
    string RiskTierAtCreation,
    string ActionType,
    string OwnerName,
    DateOnly TargetDate,
    string Notes) : ICommand<Guid>;

public sealed class CreateAttritionInterventionCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<CreateAttritionInterventionCommand, Guid>
{
    public async Task<Guid> HandleAsync(CreateAttritionInterventionCommand command, CancellationToken cancellationToken = default)
    {
        if (!await db.Employees.AnyAsync(e => e.Id == command.EmployeeId, cancellationToken))
        {
            throw new NotFoundException($"Employee '{command.EmployeeId}' was not found.");
        }
        if (string.IsNullOrWhiteSpace(command.ActionType))
        {
            throw new BusinessRuleException("Retention action type is required.");
        }

        var entity = new AttritionIntervention
        {
            EmployeeId = command.EmployeeId,
            RiskScoreAtCreation = Math.Clamp(command.RiskScoreAtCreation, 0, 100),
            RiskTierAtCreation = string.IsNullOrWhiteSpace(command.RiskTierAtCreation) ? "High" : command.RiskTierAtCreation.Trim(),
            ActionType = command.ActionType.Trim(),
            OwnerName = string.IsNullOrWhiteSpace(command.OwnerName) ? "HR Business Partner" : command.OwnerName.Trim(),
            TargetDate = command.TargetDate,
            Notes = command.Notes?.Trim() ?? string.Empty,
            Status = "Planned",
        };
        db.AttritionInterventions.Add(entity);
        await db.SaveChangesAsync(cancellationToken);
        return entity.Id;
    }
}

public sealed record UpdateAttritionInterventionStatusCommand(
    Guid InterventionId,
    string Status,
    string? Notes = null) : ICommand<string>;

public sealed class UpdateAttritionInterventionStatusCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<UpdateAttritionInterventionStatusCommand, string>
{
    private static readonly HashSet<string> ValidStatuses = ["Planned", "InProgress", "Retained", "Departed"];

    public async Task<string> HandleAsync(UpdateAttritionInterventionStatusCommand command, CancellationToken cancellationToken = default)
    {
        if (!ValidStatuses.Contains(command.Status))
        {
            throw new BusinessRuleException("Intervention status must be Planned, InProgress, Retained, or Departed.");
        }

        var entity = await db.AttritionInterventions.FirstOrDefaultAsync(a => a.Id == command.InterventionId, cancellationToken)
            ?? throw new NotFoundException($"Retention intervention '{command.InterventionId}' was not found.");

        entity.Status = command.Status;
        if (!string.IsNullOrWhiteSpace(command.Notes))
        {
            entity.Notes = command.Notes.Trim();
        }
        if (command.Status is "Retained" or "Departed")
        {
            entity.CompletedAtUtc ??= DateTime.UtcNow;
        }
        entity.UpdatedAtUtc = DateTime.UtcNow;

        await db.SaveChangesAsync(cancellationToken);
        return entity.Status;
    }
}

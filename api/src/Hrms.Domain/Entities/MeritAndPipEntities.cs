using Hrms.Domain.Common;

namespace Hrms.Domain.Entities;

public class MeritCycleNomination : TenantScopedEntity
{
    public Guid EmployeeId { get; set; }
    public Employee? Employee { get; set; }
    public string CycleLabel { get; set; } = "FY 2026 Annual Merit";
    public decimal CurrentSalary { get; set; }
    public decimal MeritIncreasePercent { get; set; }
    public decimal BonusAmount { get; set; }
    public decimal ProposedNewSalary { get; set; }
    public decimal CompaRatioPercent { get; set; } = 100m;
    public int CalibrationRating { get; set; } = 4;
    public string Justification { get; set; } = string.Empty;
    public string Status { get; set; } = "Nominated";
    public string? ApprovedBy { get; set; }
    public DateTime? AppliedAtUtc { get; set; }
}

public class PerformanceImprovementPlan : TenantScopedEntity
{
    public Guid EmployeeId { get; set; }
    public Employee? Employee { get; set; }
    public Guid? CoachEmployeeId { get; set; }
    public Employee? CoachEmployee { get; set; }
    public string Title { get; set; } = string.Empty;
    public int DurationDays { get; set; } = 60;
    public DateOnly StartDate { get; set; }
    public DateOnly TargetEndDate { get; set; }
    public string MilestonesSummary { get; set; } = string.Empty;
    public int ProgressPercent { get; set; }
    public string OutcomeNotes { get; set; } = string.Empty;
    public string Status { get; set; } = "Active";
    public DateTime? CompletedAtUtc { get; set; }
}

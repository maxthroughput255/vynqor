using Hrms.Domain.Common;
using Hrms.Domain.Enums;

namespace Hrms.Domain.Entities;

public class JobRequisition : TenantScopedEntity
{
    public string Title { get; set; } = string.Empty;
    public Guid DepartmentId { get; set; }
    public Department? Department { get; set; }
    public string Location { get; set; } = "Remote";
    public string EmploymentType { get; set; } = "Full-Time";
    public int Openings { get; set; } = 1;
    public decimal TargetSalaryMin { get; set; }
    public decimal TargetSalaryMax { get; set; }
    public RequisitionStatus Status { get; set; } = RequisitionStatus.Open;
    public string? Description { get; set; }
}

public class CandidateApplication : TenantScopedEntity
{
    public Guid JobRequisitionId { get; set; }
    public JobRequisition? JobRequisition { get; set; }
    public string FirstName { get; set; } = string.Empty;
    public string? MiddleName { get; set; }
    public string LastName { get; set; } = string.Empty;
    public string FullName { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string? Phone { get; set; }
    public CandidateStage Stage { get; set; } = CandidateStage.Applied;
    public int Rating { get; set; } = 4;
    public string? Notes { get; set; }
    public string? ResumeBlobName { get; set; }
    public string? ResumeFileName { get; set; }
    public string? ResumeContentType { get; set; }
    public Guid? ConvertedEmployeeId { get; set; }
}

public class PerformanceGoal : TenantScopedEntity
{
    public Guid EmployeeId { get; set; }
    public Employee? Employee { get; set; }
    public string Title { get; set; } = string.Empty;
    public string CycleLabel { get; set; } = "FY 2026 Q4";
    public string MetricTarget { get; set; } = string.Empty;
    public int ProgressPercent { get; set; }
    public GoalStatus Status { get; set; } = GoalStatus.OnTrack;
    public string? OwnerNote { get; set; }
}

public class PerformanceReview : TenantScopedEntity
{
    public Guid EmployeeId { get; set; }
    public Employee? Employee { get; set; }
    public Guid? ReviewerEmployeeId { get; set; }
    public string CycleLabel { get; set; } = "FY 2026 Annual";
    public int? SelfRating { get; set; }
    public int? ManagerRating { get; set; }
    public string? SelfSummary { get; set; }
    public string? ManagerFeedback { get; set; }
    public ReviewStatus Status { get; set; } = ReviewStatus.Draft;
    public decimal? ProposedSalaryIncreasePercent { get; set; }
    public DateTime? SubmittedAtUtc { get; set; }
    public DateTime? CompletedAtUtc { get; set; }
}

using Hrms.Domain.Common;
using Hrms.Domain.Enums;

namespace Hrms.Domain.Entities;

public class WorkShiftAssignment : TenantScopedEntity
{
    public Guid EmployeeId { get; set; }
    public Employee? Employee { get; set; }
    public DateOnly ShiftDate { get; set; }
    public string ShiftType { get; set; } = "Day";
    public string StartTime { get; set; } = "09:00";
    public string EndTime { get; set; } = "17:00";
    public string WorkLocation { get; set; } = "HQ";
    public string? Notes { get; set; }
}

public class ShiftSwapRequest : TenantScopedEntity
{
    public Guid ShiftAssignmentId { get; set; }
    public WorkShiftAssignment? ShiftAssignment { get; set; }
    public Guid RequestedByEmployeeId { get; set; }
    public Employee? RequestedByEmployee { get; set; }
    public Guid TargetEmployeeId { get; set; }
    public Employee? TargetEmployee { get; set; }
    public string Reason { get; set; } = string.Empty;
    public ShiftSwapStatus Status { get; set; } = ShiftSwapStatus.Pending;
    public string? DecisionNote { get; set; }
}

public class TrainingCourse : TenantScopedEntity
{
    public string Code { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string Category { get; set; } = "Compliance";
    public string Description { get; set; } = string.Empty;
    public int DurationHours { get; set; } = 2;
    public bool IsMandatory { get; set; }
    public int? ValidityMonths { get; set; }
}

public class TrainingEnrollment : TenantScopedEntity
{
    public Guid CourseId { get; set; }
    public TrainingCourse? Course { get; set; }
    public Guid EmployeeId { get; set; }
    public Employee? Employee { get; set; }
    public TrainingStatus Status { get; set; } = TrainingStatus.Assigned;
    public int ProgressPercent { get; set; }
    public DateTime? CompletedAtUtc { get; set; }
    public DateOnly? ExpiresOn { get; set; }
}

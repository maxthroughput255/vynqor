using Hrms.Domain.Common;

namespace Hrms.Domain.Entities;

public class OneOnOneMeeting : TenantScopedEntity
{
    public Guid EmployeeId { get; set; }
    public Employee? Employee { get; set; }
    public Guid ManagerEmployeeId { get; set; }
    public Employee? ManagerEmployee { get; set; }
    public DateOnly MeetingDate { get; set; }
    public string Agenda { get; set; } = string.Empty;
    public string ActionItems { get; set; } = string.Empty;
    public int MoodRating { get; set; } = 4;
    public string Status { get; set; } = "Scheduled";
}

public class Feedback360Entry : TenantScopedEntity
{
    public Guid SubjectEmployeeId { get; set; }
    public Employee? SubjectEmployee { get; set; }
    public Guid ReviewerEmployeeId { get; set; }
    public Employee? ReviewerEmployee { get; set; }
    public string RelationshipType { get; set; } = "Peer";
    public string CycleLabel { get; set; } = "FY 2026 Q4";
    public int Rating { get; set; } = 4;
    public string Strengths { get; set; } = string.Empty;
    public string GrowthAreas { get; set; } = string.Empty;
    public bool IsAnonymous { get; set; }
}

public class ApprovalDelegation : TenantScopedEntity
{
    public Guid DelegatorEmployeeId { get; set; }
    public Employee? DelegatorEmployee { get; set; }
    public Guid DelegateEmployeeId { get; set; }
    public Employee? DelegateEmployee { get; set; }
    public string Scope { get; set; } = "All Approvals";
    public DateOnly StartDate { get; set; }
    public DateOnly EndDate { get; set; }
    public string Reason { get; set; } = string.Empty;
    public bool IsActive { get; set; } = true;
}

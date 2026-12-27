namespace Hrms.Domain.Enums;

public enum AttendanceStatus
{
    Present = 1,
    Remote = 2,
    OnLeave = 3,
    HalfDay = 4,
    Onboarding = 5
}

public enum LeaveType
{
    Annual = 1,
    Sick = 2,
    Parental = 3,
    WorkFromHome = 4,
    Unpaid = 5
}

public enum LeaveStatus
{
    Pending = 1,
    Approved = 2,
    Rejected = 3,
    Cancelled = 4
}

public enum DocumentVerificationStatus
{
    Pending = 0,
    Verified = 1,
    Rejected = 2
}

public enum ExpenseStatus
{
    Pending = 0,
    Approved = 1,
    Rejected = 2,
    Reimbursed = 3
}

public enum RequisitionStatus
{
    Open = 0,
    Paused = 1,
    Closed = 2
}

public enum CandidateStage
{
    Applied = 0,
    Screening = 1,
    Interview = 2,
    Offer = 3,
    Hired = 4,
    Declined = 5
}

public enum GoalStatus
{
    OnTrack = 0,
    AtRisk = 1,
    Completed = 2
}

public enum ReviewStatus
{
    Draft = 0,
    SelfSubmitted = 1,
    Completed = 2
}

public enum AssetStatus
{
    Available = 0,
    Assigned = 1,
    Maintenance = 2,
    Retired = 3
}

public enum TicketPriority
{
    Low = 0,
    Normal = 1,
    High = 2,
    Urgent = 3
}

public enum TicketStatus
{
    Open = 0,
    InProgress = 1,
    Resolved = 2,
    Closed = 3
}

public enum CoverageTier
{
    Employee = 0,
    EmployeeAndSpouse = 1,
    Family = 2
}

public enum BenefitEnrollmentStatus
{
    Active = 0,
    Waived = 1
}

public enum ShiftSwapStatus
{
    Pending = 0,
    Approved = 1,
    Rejected = 2
}

public enum TrainingStatus
{
    Assigned = 0,
    InProgress = 1,
    Completed = 2
}

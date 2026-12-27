using Hrms.Domain.Common;

namespace Hrms.Domain.Entities;

public class Project : TenantScopedEntity
{
    public string Code { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string ClientName { get; set; } = "Internal";
    public Guid DepartmentId { get; set; }
    public Department? Department { get; set; }
    public Guid? LeadEmployeeId { get; set; }
    public Employee? LeadEmployee { get; set; }
    public string Status { get; set; } = "Active";
    public string Priority { get; set; } = "High";
    public DateOnly StartDate { get; set; }
    public DateOnly? EndDate { get; set; }
    public decimal AllocatedBudget { get; set; }
    public string Description { get; set; } = string.Empty;
}

public class ProjectAllocation : TenantScopedEntity
{
    public Guid ProjectId { get; set; }
    public Project? Project { get; set; }
    public Guid EmployeeId { get; set; }
    public Employee? Employee { get; set; }
    public string RoleOnProject { get; set; } = string.Empty;
    public int AllocationPercent { get; set; }
    public string BillableType { get; set; } = "Billable";
    public decimal? HourlyRate { get; set; }
    public DateOnly StartDate { get; set; }
    public DateOnly? EndDate { get; set; }
    public bool IsActive { get; set; } = true;
    public string Notes { get; set; } = string.Empty;
}

public class ProjectTimeEntry : TenantScopedEntity
{
    public Guid ProjectId { get; set; }
    public Project? Project { get; set; }
    public Guid EmployeeId { get; set; }
    public Employee? Employee { get; set; }
    public DateOnly WeekStartDate { get; set; }
    public decimal BillableHours { get; set; }
    public decimal InternalHours { get; set; }
    public decimal? HourlyRate { get; set; }
    public decimal BillableAmount { get; set; }
    public string Status { get; set; } = "Submitted";
    public Guid? ReviewedByEmployeeId { get; set; }
    public string ReviewerNotes { get; set; } = string.Empty;
    public string Notes { get; set; } = string.Empty;
}

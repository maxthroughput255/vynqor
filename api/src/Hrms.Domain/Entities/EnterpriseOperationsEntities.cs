using Hrms.Domain.Common;
using Hrms.Domain.Enums;

namespace Hrms.Domain.Entities;

public class CompanyAsset : TenantScopedEntity
{
    public string AssetTag { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string Category { get; set; } = "Laptop";
    public string SerialNumber { get; set; } = string.Empty;
    public AssetStatus Status { get; set; } = AssetStatus.Available;
    public Guid? AssignedToEmployeeId { get; set; }
    public Employee? AssignedToEmployee { get; set; }
    public DateTime? AssignedAtUtc { get; set; }
    public DateOnly PurchaseDate { get; set; }
    public DateOnly? WarrantyExpiryDate { get; set; }
    public string? Notes { get; set; }
}

public class HrTicket : TenantScopedEntity
{
    public string TicketNumber { get; set; } = string.Empty;
    public Guid EmployeeId { get; set; }
    public Employee? Employee { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Category { get; set; } = "General HR";
    public TicketPriority Priority { get; set; } = TicketPriority.Normal;
    public TicketStatus Status { get; set; } = TicketStatus.Open;
    public string Description { get; set; } = string.Empty;
    public string? ResolutionNote { get; set; }
    public DateTime? ResolvedAtUtc { get; set; }
}

public class CompanyAnnouncement : TenantScopedEntity
{
    public string Title { get; set; } = string.Empty;
    public string Body { get; set; } = string.Empty;
    public string Category { get; set; } = "Company News";
    public bool IsPinned { get; set; }
    public string PublishedByName { get; set; } = string.Empty;
    public DateTime PublishedAtUtc { get; set; } = DateTime.UtcNow;
    public DateOnly? ExpiresOn { get; set; }
}

public class BenefitPlan : TenantScopedEntity
{
    public string Code { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string Category { get; set; } = "Health";
    public string Provider { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public decimal EmployerMonthlyContribution { get; set; }
    public decimal EmployeeMonthlyContribution { get; set; }
    public bool IsActive { get; set; } = true;
}

public class BenefitEnrollment : TenantScopedEntity
{
    public Guid EmployeeId { get; set; }
    public Employee? Employee { get; set; }
    public Guid BenefitPlanId { get; set; }
    public BenefitPlan? BenefitPlan { get; set; }
    public CoverageTier CoverageTier { get; set; } = CoverageTier.Employee;
    public BenefitEnrollmentStatus Status { get; set; } = BenefitEnrollmentStatus.Active;
    public DateTime EnrolledAtUtc { get; set; } = DateTime.UtcNow;
}

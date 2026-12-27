using Hrms.Domain.Common;

namespace Hrms.Domain.Entities;

public class LegalEntityUnit : TenantScopedEntity
{
    public string Code { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string Country { get; set; } = string.Empty;
    public string Currency { get; set; } = "USD";
    public string CostCenterCode { get; set; } = string.Empty;
    public string TaxRegistrationId { get; set; } = string.Empty;
    public bool IsActive { get; set; } = true;
}

public class EmployeeJobChange : TenantScopedEntity
{
    public Guid EmployeeId { get; set; }
    public Employee? Employee { get; set; }
    public string ChangeType { get; set; } = "Promotion";
    public string PreviousRole { get; set; } = string.Empty;
    public string NewRole { get; set; } = string.Empty;
    public string PreviousDepartmentName { get; set; } = string.Empty;
    public string NewDepartmentName { get; set; } = string.Empty;
    public string PreviousLocation { get; set; } = string.Empty;
    public string NewLocation { get; set; } = string.Empty;
    public string CostCenterCode { get; set; } = string.Empty;
    public DateOnly EffectiveDate { get; set; }
    public string Reason { get; set; } = string.Empty;
    public string ChangedBy { get; set; } = string.Empty;
}

public class ContingentContractor : TenantScopedEntity
{
    public string ContractorCode { get; set; } = string.Empty;
    public string FullName { get; set; } = string.Empty;
    public string AgencyName { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string SpecialtyRole { get; set; } = string.Empty;
    public Guid? DepartmentId { get; set; }
    public Department? Department { get; set; }
    public decimal HourlyOrDailyRate { get; set; }
    public string RateUnit { get; set; } = "Hourly";
    public DateOnly StartDate { get; set; }
    public DateOnly ContractEndDate { get; set; }
    public string Status { get; set; } = "Active";
}

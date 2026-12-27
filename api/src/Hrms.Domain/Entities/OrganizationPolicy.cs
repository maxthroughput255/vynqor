using Hrms.Domain.Common;

namespace Hrms.Domain.Entities;

public class OrganizationPolicy : TenantScopedEntity
{
    public string OrganizationName { get; set; } = "Vynqor";
    public string FiscalYearLabel { get; set; } = "FY 2026";
    public int AnnualLeaveQuota { get; set; } = 20;
    public int SickLeaveQuota { get; set; } = 10;
    public decimal IncomeTaxRatePercent { get; set; } = 18m;
    public decimal BenefitRatePercent { get; set; } = 6m;
    public string RulesWorkflowJson { get; set; } = string.Empty;
    public Guid? PrimaryOperatorEmployeeId { get; set; }
    public Employee? PrimaryOperatorEmployee { get; set; }
}

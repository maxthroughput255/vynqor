using Hrms.Domain.Common;

namespace Hrms.Domain.Entities;

public class Tenant : BaseEntity
{
    public string Slug { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string? PrimaryDomain { get; set; }
    public string PlanTier { get; set; } = "Enterprise";
    public int MaxEmployees { get; set; } = 250;
    public string Status { get; set; } = "Active";
    public string EnabledModulesJson { get; set; } = "[\"Core HR\",\"Payroll\",\"Recruitment\",\"Performance\",\"Projects\",\"Attrition Radar\",\"Attendance\",\"Leaves\"]";
}

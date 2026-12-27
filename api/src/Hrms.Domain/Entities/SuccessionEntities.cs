using Hrms.Domain.Common;

namespace Hrms.Domain.Entities;

public class SuccessionPlan : TenantScopedEntity
{
    public Guid EmployeeId { get; set; }
    public Employee? Employee { get; set; }
    public string TargetRoleTitle { get; set; } = string.Empty;
    public int PerformanceTier { get; set; } = 2; // 1=Developing, 2=Strong, 3=Exceeds
    public int PotentialTier { get; set; } = 2;   // 1=Emerging, 2=Moderate, 3=High
    public string ReadinessHorizon { get; set; } = "6-12 Months";
    public string RetentionRisk { get; set; } = "Low";
    public Guid? BackupEmployeeId { get; set; }
    public Employee? BackupEmployee { get; set; }
    public string DevelopmentFocus { get; set; } = string.Empty;
}

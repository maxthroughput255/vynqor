using Hrms.Domain.Common;

namespace Hrms.Domain.Entities;

public class EmployeeSkill : TenantScopedEntity
{
    public Guid EmployeeId { get; set; }
    public Employee? Employee { get; set; }
    public string SkillName { get; set; } = string.Empty;
    public string Category { get; set; } = "Engineering";
    public int ProficiencyLevel { get; set; } = 3; // 1=Beginner, 2=Intermediate, 3=Advanced, 4=Expert
    public decimal YearsExperience { get; set; }
    public bool IsVerified { get; set; }
    public string VerifiedBy { get; set; } = string.Empty;
    public string CertificationName { get; set; } = string.Empty;
}

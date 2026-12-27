using Hrms.Domain.Common;

namespace Hrms.Domain.Entities;

public class AttritionIntervention : TenantScopedEntity
{
    public Guid EmployeeId { get; set; }
    public Employee? Employee { get; set; }
    public int RiskScoreAtCreation { get; set; }
    public string RiskTierAtCreation { get; set; } = "High";
    public string ActionType { get; set; } = "Stay Interview";
    public string OwnerName { get; set; } = string.Empty;
    public DateOnly TargetDate { get; set; }
    public string Notes { get; set; } = string.Empty;
    public string Status { get; set; } = "Planned";
    public DateTime? CompletedAtUtc { get; set; }
}

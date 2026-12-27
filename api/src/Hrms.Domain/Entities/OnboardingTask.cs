using Hrms.Domain.Common;

namespace Hrms.Domain.Entities;

public class OnboardingTask : TenantScopedEntity
{
    public Guid EmployeeId { get; set; }
    public Employee? Employee { get; set; }

    public string Title { get; set; } = string.Empty;
    public string Category { get; set; } = "Onboarding";
    public int SortOrder { get; set; }
    public bool IsCompleted { get; set; }
    public DateTime? CompletedAtUtc { get; set; }
}

using Hrms.Domain.Common;

namespace Hrms.Domain.Entities;

public class DepartmentBudget : TenantScopedEntity
{
    public Guid DepartmentId { get; set; }
    public Department? Department { get; set; }
    public int FiscalYear { get; set; }
    public int HeadcountCap { get; set; }
    public decimal AnnualCompensationBudget { get; set; }
    public string Notes { get; set; } = string.Empty;
}

public class WebhookSubscription : TenantScopedEntity
{
    public string Name { get; set; } = string.Empty;
    public string TargetUrl { get; set; } = string.Empty;
    public string EventType { get; set; } = "employee.onboarded";
    public string SecretKey { get; set; } = string.Empty;
    public bool IsActive { get; set; } = true;
    public DateTime? LastTriggeredAtUtc { get; set; }
}

public class WebhookDeliveryLog : TenantScopedEntity
{
    public Guid SubscriptionId { get; set; }
    public WebhookSubscription? Subscription { get; set; }
    public string EventType { get; set; } = string.Empty;
    public string PayloadJson { get; set; } = string.Empty;
    public int? ResponseStatusCode { get; set; }
    public bool IsSuccess { get; set; }
    public string ResponseSummary { get; set; } = string.Empty;
    public DateTime DeliveredAtUtc { get; set; } = DateTime.UtcNow;
}

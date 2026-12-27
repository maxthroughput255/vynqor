using Hrms.Domain.Common;

namespace Hrms.Domain.Entities;

public class AuditLog : TenantScopedEntity
{
    public Guid? ActorUserId { get; set; }
    public string ActorName { get; set; } = string.Empty;
    public string ActorRole { get; set; } = string.Empty;
    public string Category { get; set; } = string.Empty;
    public string Action { get; set; } = string.Empty;
    public string TargetType { get; set; } = string.Empty;
    public string? TargetId { get; set; }
    public string? TargetLabel { get; set; }
    public string Summary { get; set; } = string.Empty;
    public string Severity { get; set; } = "Info";
    public string? BeforeJson { get; set; }
    public string? AfterJson { get; set; }
}

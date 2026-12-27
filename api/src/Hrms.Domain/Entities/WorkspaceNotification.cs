using Hrms.Domain.Common;

namespace Hrms.Domain.Entities;

public class WorkspaceNotification : TenantScopedEntity
{
    public Guid RecipientUserId { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Message { get; set; } = string.Empty;
    public string Category { get; set; } = "Compliance";
    public string Severity { get; set; } = "Info";
    public string? TargetSection { get; set; }
    public string? TargetEntityId { get; set; }
    public string? DedupeKey { get; set; }
    public bool IsRead { get; set; }
    public DateTime? ReadAtUtc { get; set; }
}

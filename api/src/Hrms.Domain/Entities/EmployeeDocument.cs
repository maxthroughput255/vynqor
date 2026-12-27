using Hrms.Domain.Common;
using Hrms.Domain.Enums;

namespace Hrms.Domain.Entities;

public class EmployeeDocument : TenantScopedEntity
{
    public Guid EmployeeId { get; set; }
    public Employee? Employee { get; set; }

    public string Title { get; set; } = string.Empty;
    public string Category { get; set; } = "General";
    public string FileName { get; set; } = string.Empty;
    public string ContentType { get; set; } = "application/octet-stream";
    public long SizeBytes { get; set; }
    public string BlobName { get; set; } = string.Empty;
    public string UploadedBy { get; set; } = string.Empty;

    public DocumentVerificationStatus Status { get; set; } = DocumentVerificationStatus.Pending;
    public DateOnly? ExpiresOn { get; set; }
    public string? Notes { get; set; }
    public string? ReviewedBy { get; set; }
    public DateTime? ReviewedAtUtc { get; set; }
    public string? RejectionReason { get; set; }
}

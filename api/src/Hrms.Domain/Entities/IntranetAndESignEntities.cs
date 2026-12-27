using Hrms.Domain.Common;

namespace Hrms.Domain.Entities;

public class SocialFeedReaction : TenantScopedEntity
{
    public string TargetType { get; set; } = "Milestone";
    public string TargetKey { get; set; } = string.Empty;
    public Guid EmployeeId { get; set; }
    public Employee? Employee { get; set; }
    public string ReactionType { get; set; } = "Celebrate";
    public string? CommentText { get; set; }
}

public class HrWikiArticle : TenantScopedEntity
{
    public string Slug { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string Category { get; set; } = "Leave & Time Off";
    public string Summary { get; set; } = string.Empty;
    public string ContentBody { get; set; } = string.Empty;
    public string AuthorName { get; set; } = string.Empty;
    public int HelpfulVotes { get; set; }
    public bool IsPublished { get; set; } = true;
}

public class DocumentESignPacket : TenantScopedEntity
{
    public Guid EmployeeId { get; set; }
    public Employee? Employee { get; set; }
    public string Title { get; set; } = string.Empty;
    public string DocumentCategory { get; set; } = "Policy Agreement";
    public string SignerName { get; set; } = string.Empty;
    public string SignerEmail { get; set; } = string.Empty;
    public string Status { get; set; } = "Pending Signature";
    public string? SignatureText { get; set; }
    public string? Notes { get; set; }
    public DateTime? SignedAtUtc { get; set; }
}

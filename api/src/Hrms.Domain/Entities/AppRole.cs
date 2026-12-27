using Hrms.Domain.Common;

namespace Hrms.Domain.Entities;

public class AppRole : TenantScopedEntity
{
    public string Name { get; set; } = string.Empty;
    public string Code { get; set; } = string.Empty;
    public string? Description { get; set; }
    public string PermissionsJson { get; set; } = "[]";
    public bool IsSystem { get; set; }

    public ICollection<UserAccount> Users { get; set; } = new List<UserAccount>();
}

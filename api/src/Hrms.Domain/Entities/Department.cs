using Hrms.Domain.Common;

namespace Hrms.Domain.Entities;

public class Department : TenantScopedEntity
{
    public string Name { get; set; } = string.Empty;
    public string Code { get; set; } = string.Empty;
    public string? Description { get; set; }

    public ICollection<Employee> Employees { get; set; } = new List<Employee>();
}

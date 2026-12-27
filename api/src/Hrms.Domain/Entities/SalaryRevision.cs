using Hrms.Domain.Common;

namespace Hrms.Domain.Entities;

public class SalaryRevision : TenantScopedEntity
{
    public Guid EmployeeId { get; set; }
    public Employee? Employee { get; set; }

    public decimal PreviousSalary { get; set; }
    public decimal NewSalary { get; set; }
    public DateOnly EffectiveDate { get; set; }
    public string Reason { get; set; } = string.Empty;
    public string ChangedBy { get; set; } = string.Empty;
}

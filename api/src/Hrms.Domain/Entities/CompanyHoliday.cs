using Hrms.Domain.Common;

namespace Hrms.Domain.Entities;

public class CompanyHoliday : TenantScopedEntity
{
    public string Name { get; set; } = string.Empty;
    public DateOnly HolidayDate { get; set; }
    public string Region { get; set; } = "Global";
    public bool IsOptional { get; set; }
}

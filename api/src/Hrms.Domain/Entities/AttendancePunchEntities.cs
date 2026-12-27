using Hrms.Domain.Common;

namespace Hrms.Domain.Entities;

public class OfficeGeoZone : TenantScopedEntity
{
    public string Name { get; set; } = string.Empty;
    public string City { get; set; } = string.Empty;
    public double Latitude { get; set; }
    public double Longitude { get; set; }
    public int RadiusMeters { get; set; } = 500;
    public string AllowedIpPrefix { get; set; } = string.Empty;
    public bool IsActive { get; set; } = true;
}

public class AttendancePunch : TenantScopedEntity
{
    public Guid EmployeeId { get; set; }
    public Employee? Employee { get; set; }
    public DateOnly WorkDate { get; set; }
    public string PunchType { get; set; } = "IN"; // IN | BreakStart | BreakEnd | OUT
    public DateTime PunchTimeUtc { get; set; }
    public double? Latitude { get; set; }
    public double? Longitude { get; set; }
    public string GeoZoneName { get; set; } = "Remote / Web";
    public string ClientIp { get; set; } = string.Empty;
    public bool IsWithinGeofence { get; set; } = true;
    public string Source { get; set; } = "Web"; // Web | MobileGeo | Biometric
}

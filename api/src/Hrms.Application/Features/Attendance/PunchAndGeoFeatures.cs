using Dapper;
using Hrms.Application.Abstractions.CQRS;
using Hrms.Application.Abstractions.Data;
using Hrms.Application.Common;
using Hrms.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace Hrms.Application.Features.Attendance;

public sealed class OfficeGeoZoneDto
{
    public Guid Id { get; init; }
    public string Name { get; init; } = string.Empty;
    public string City { get; init; } = string.Empty;
    public double Latitude { get; init; }
    public double Longitude { get; init; }
    public int RadiusMeters { get; init; }
    public string AllowedIpPrefix { get; init; } = string.Empty;
    public bool IsActive { get; init; }
}

public sealed class AttendancePunchDto
{
    public Guid Id { get; init; }
    public Guid EmployeeId { get; init; }
    public string EmployeeCode { get; init; } = string.Empty;
    public string EmployeeName { get; init; } = string.Empty;
    public string DepartmentName { get; init; } = string.Empty;
    public DateTime WorkDate { get; init; }
    public string PunchType { get; init; } = string.Empty;
    public DateTime PunchTimeUtc { get; init; }
    public string GeoZoneName { get; init; } = string.Empty;
    public bool IsWithinGeofence { get; init; }
    public string Source { get; init; } = string.Empty;
}

public sealed record GetOfficeGeoZonesQuery : IQuery<IReadOnlyList<OfficeGeoZoneDto>>;

public sealed class GetOfficeGeoZonesQueryHandler(IDbConnectionFactory connectionFactory)
    : IQueryHandler<GetOfficeGeoZonesQuery, IReadOnlyList<OfficeGeoZoneDto>>
{
    public async Task<IReadOnlyList<OfficeGeoZoneDto>> HandleAsync(GetOfficeGeoZonesQuery query, CancellationToken ct = default)
    {
        using var conn = connectionFactory.CreateConnection();
        const string sql = """
            SELECT Id, Name, City, Latitude, Longitude, RadiusMeters, AllowedIpPrefix, IsActive
            FROM OfficeGeoZones
            WHERE IsActive = 1
            ORDER BY Name ASC;
            """;
        var rows = await conn.QueryAsync<OfficeGeoZoneDto>(new CommandDefinition(sql, cancellationToken: ct));
        return rows.ToList();
    }
}

public sealed record CreateOfficeGeoZoneCommand(
    string Name,
    string City,
    double Latitude,
    double Longitude,
    int RadiusMeters,
    string? AllowedIpPrefix
) : ICommand<Guid>;

public sealed class CreateOfficeGeoZoneCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<CreateOfficeGeoZoneCommand, Guid>
{
    public async Task<Guid> HandleAsync(CreateOfficeGeoZoneCommand cmd, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(cmd.Name) || string.IsNullOrWhiteSpace(cmd.City))
        {
            throw new BusinessRuleException("Geo-zone name and city are required.");
        }
        if (cmd.RadiusMeters is < 50 or > 50000)
        {
            throw new BusinessRuleException("Geofence radius must be between 50m and 50,000m.");
        }

        var zone = new OfficeGeoZone
        {
            Name = cmd.Name.Trim(),
            City = cmd.City.Trim(),
            Latitude = cmd.Latitude,
            Longitude = cmd.Longitude,
            RadiusMeters = cmd.RadiusMeters,
            AllowedIpPrefix = (cmd.AllowedIpPrefix ?? string.Empty).Trim(),
            IsActive = true,
        };
        db.OfficeGeoZones.Add(zone);
        await db.SaveChangesAsync(ct);
        return zone.Id;
    }
}

public sealed record GetAttendancePunchesQuery(Guid? EmployeeId = null, DateOnly? WorkDate = null)
    : IQuery<IReadOnlyList<AttendancePunchDto>>;

public sealed class GetAttendancePunchesQueryHandler(IDbConnectionFactory connectionFactory)
    : IQueryHandler<GetAttendancePunchesQuery, IReadOnlyList<AttendancePunchDto>>
{
    public async Task<IReadOnlyList<AttendancePunchDto>> HandleAsync(GetAttendancePunchesQuery query, CancellationToken ct = default)
    {
        using var conn = connectionFactory.CreateConnection();
        const string sql = """
            SELECT
                p.Id, p.EmployeeId, e.EmployeeCode, e.FullName AS EmployeeName, d.Name AS DepartmentName,
                p.WorkDate, p.PunchType, p.PunchTimeUtc, p.GeoZoneName, p.IsWithinGeofence, p.Source
            FROM AttendancePunches p
            INNER JOIN Employees e ON e.Id = p.EmployeeId
            INNER JOIN Departments d ON d.Id = e.DepartmentId
            WHERE (@EmployeeId IS NULL OR p.EmployeeId = @EmployeeId)
              AND (@WorkDate IS NULL OR p.WorkDate = @WorkDate)
            ORDER BY p.WorkDate DESC, p.PunchTimeUtc ASC;
            """;
        var rows = await conn.QueryAsync<AttendancePunchDto>(
            new CommandDefinition(
                sql,
                new { query.EmployeeId, WorkDate = query.WorkDate?.ToDateTime(TimeOnly.MinValue) },
                cancellationToken: ct));
        return rows.ToList();
    }
}

public sealed record RecordAttendancePunchCommand(
    Guid EmployeeId,
    string PunchType,
    double? Latitude,
    double? Longitude,
    string? GeoZoneName,
    string? ClientIp,
    string Source = "Web"
) : ICommand<Guid>;

public sealed class RecordAttendancePunchCommandHandler(IHrmsWriteDbContext db)
    : ICommandHandler<RecordAttendancePunchCommand, Guid>
{
    private static readonly HashSet<string> ValidPunchTypes = new(StringComparer.Ordinal)
    {
        "IN",
        "BreakStart",
        "BreakEnd",
        "OUT",
    };

    private static double DistanceMeters(double lat1, double lon1, double lat2, double lon2)
    {
        const double R = 6371000.0;
        var dLat = (lat2 - lat1) * Math.PI / 180.0;
        var dLon = (lon2 - lon1) * Math.PI / 180.0;
        var a = Math.Sin(dLat / 2) * Math.Sin(dLat / 2) +
                Math.Cos(lat1 * Math.PI / 180.0) * Math.Cos(lat2 * Math.PI / 180.0) *
                Math.Sin(dLon / 2) * Math.Sin(dLon / 2);
        return R * 2 * Math.Atan2(Math.Sqrt(a), Math.Sqrt(1 - a));
    }

    public async Task<Guid> HandleAsync(RecordAttendancePunchCommand cmd, CancellationToken ct = default)
    {
        if (!ValidPunchTypes.Contains(cmd.PunchType))
        {
            throw new BusinessRuleException("PunchType must be IN, BreakStart, BreakEnd, or OUT.");
        }

        var empExists = await db.Employees.AnyAsync(e => e.Id == cmd.EmployeeId && e.IsActive, ct);
        if (!empExists)
        {
            throw new NotFoundException($"Employee '{cmd.EmployeeId}' was not found.");
        }

        var zones = await db.OfficeGeoZones.Where(z => z.IsActive).ToListAsync(ct);
        var zoneLabel = (cmd.GeoZoneName ?? "Web Check-In").Trim();
        var withinFence = true;

        if (cmd.Latitude.HasValue && cmd.Longitude.HasValue && zones.Count > 0)
        {
            var matched = zones.FirstOrDefault(z =>
                DistanceMeters(cmd.Latitude.Value, cmd.Longitude.Value, z.Latitude, z.Longitude) <= z.RadiusMeters);
            if (matched is not null)
            {
                zoneLabel = matched.Name;
                withinFence = true;
            }
            else
            {
                zoneLabel = "Outside Office Perimeter";
                withinFence = false;
            }
        }
        else if (!string.IsNullOrWhiteSpace(cmd.ClientIp) && zones.Any(z => !string.IsNullOrWhiteSpace(z.AllowedIpPrefix)))
        {
            var ipMatch = zones.FirstOrDefault(z =>
                !string.IsNullOrWhiteSpace(z.AllowedIpPrefix) &&
                cmd.ClientIp.StartsWith(z.AllowedIpPrefix, StringComparison.OrdinalIgnoreCase));
            if (ipMatch is not null)
            {
                zoneLabel = ipMatch.Name;
                withinFence = true;
            }
        }

        var punch = new AttendancePunch
        {
            EmployeeId = cmd.EmployeeId,
            WorkDate = DateOnly.FromDateTime(DateTime.UtcNow),
            PunchType = cmd.PunchType,
            PunchTimeUtc = DateTime.UtcNow,
            Latitude = cmd.Latitude,
            Longitude = cmd.Longitude,
            GeoZoneName = zoneLabel,
            ClientIp = (cmd.ClientIp ?? string.Empty).Trim(),
            IsWithinGeofence = withinFence,
            Source = string.IsNullOrWhiteSpace(cmd.Source) ? "Web" : cmd.Source.Trim(),
        };

        db.AttendancePunches.Add(punch);
        await db.SaveChangesAsync(ct);
        return punch.Id;
    }
}

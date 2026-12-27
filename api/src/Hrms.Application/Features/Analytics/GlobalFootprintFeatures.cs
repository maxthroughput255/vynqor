using Dapper;
using Hrms.Application.Abstractions.CQRS;
using Hrms.Application.Abstractions.Data;

namespace Hrms.Application.Features.Analytics;

public sealed class GeoHubFootprintDto
{
    public string Id { get; init; } = string.Empty;
    public string Name { get; init; } = string.Empty;
    public string CountryCode { get; init; } = string.Empty;
    public string CountryLabel { get; init; } = string.Empty;
    public string CountryShort { get; init; } = string.Empty;
    public string Region { get; init; } = "global";
    public double Longitude { get; init; }
    public double Latitude { get; init; }
    public double UtcOffset { get; init; }
    public string Timezone { get; init; } = string.Empty;
    public int Headcount { get; init; }
    public int RemoteCount { get; init; }
    public int RemotePercent { get; init; }
}

public sealed class CountryFootprintDto
{
    public string CountryCode { get; init; } = string.Empty;
    public string CountryLabel { get; init; } = string.Empty;
    public int Headcount { get; init; }
}

public sealed class GlobalWorkforceFootprintDto
{
    public int TotalActiveEmployees { get; init; }
    public int HubCount { get; init; }
    public int CountryCount { get; init; }
    public int RecommendedUtcHour { get; init; }
    public int RecommendedOverlapHubs { get; init; }
    public IReadOnlyList<CountryFootprintDto> Countries { get; init; } = [];
    public IReadOnlyList<GeoHubFootprintDto> Hubs { get; init; } = [];
}

internal sealed class LocationAggregateRow
{
    public string Location { get; init; } = string.Empty;
    public int Headcount { get; init; }
    public int RemoteCount { get; init; }
}

public sealed record GetGlobalFootprintQuery : IQuery<GlobalWorkforceFootprintDto>;

public sealed class GetGlobalFootprintQueryHandler(IDbConnectionFactory connectionFactory)
    : IQueryHandler<GetGlobalFootprintQuery, GlobalWorkforceFootprintDto>
{
    private sealed record HubGeoMetadata(
        string CountryCode,
        string CountryLabel,
        string CountryShort,
        string Region,
        double Lon,
        double Lat,
        double UtcOffset,
        string Timezone
    );

    private static HubGeoMetadata ResolveLocation(string location)
    {
        var loc = location.ToLowerInvariant();
        if (loc.Contains("bengaluru") || loc.Contains("bangalore") || loc.Contains("hyderabad") || loc.Contains("mumbai") || loc.Contains("india"))
        {
            return new HubGeoMetadata("356", "India", "IN", "apac", 77.5946, 12.9716, 5.5, "UTC+5:30");
        }
        if (loc.Contains("tokyo") || loc.Contains("japan") || loc.Contains("osaka"))
        {
            return new HubGeoMetadata("392", "Japan", "JP", "apac", 139.6917, 35.6895, 9, "UTC+9");
        }
        if (loc.Contains("singapore"))
        {
            return new HubGeoMetadata("702", "Singapore", "SG", "apac", 103.8198, 1.3521, 8, "UTC+8");
        }
        if (loc.Contains("london") || loc.Contains("uk") || loc.Contains("united kingdom"))
        {
            return new HubGeoMetadata("826", "United Kingdom", "UK", "emea", -0.1276, 51.5072, 0, "UTC+0");
        }
        if (loc.Contains("dublin") || loc.Contains("ireland"))
        {
            return new HubGeoMetadata("372", "Ireland", "IE", "emea", -6.2603, 53.3498, 0, "UTC+0");
        }
        if (loc.Contains("madrid") || loc.Contains("spain"))
        {
            return new HubGeoMetadata("724", "Spain", "ES", "emea", -3.7038, 40.4168, 1, "UTC+1");
        }
        if (loc.Contains("berlin") || loc.Contains("germany"))
        {
            return new HubGeoMetadata("276", "Germany", "DE", "emea", 13.4050, 52.5200, 1, "UTC+1");
        }
        if (loc.Contains("toronto") || loc.Contains("canada") || loc.Contains("vancouver"))
        {
            return new HubGeoMetadata("124", "Canada", "CA", "americas", -79.3832, 43.6532, -5, "UTC-5");
        }
        if (loc.Contains("san francisco") || loc.Contains("seattle") || loc.Contains("pacific"))
        {
            return new HubGeoMetadata("840", "United States", "US", "americas", -122.4194, 37.7749, -8, "UTC-8");
        }
        return new HubGeoMetadata("840", "United States", "US", "americas", -74.006, 40.7128, -5, "UTC-5");
    }

    public async Task<GlobalWorkforceFootprintDto> HandleAsync(
        GetGlobalFootprintQuery query,
        CancellationToken ct = default)
    {
        using var conn = connectionFactory.CreateConnection();
        const string sql = """
            SELECT
                e.Location AS Location,
                COUNT(*) AS Headcount,
                COALESCE(SUM(CASE WHEN e.AttendanceStatus = 'Remote' THEN 1 ELSE 0 END), 0) AS RemoteCount
            FROM Employees e
            WHERE e.IsActive = 1
            GROUP BY e.Location
            ORDER BY COUNT(*) DESC, e.Location ASC;
            """;

        var rows = (await conn.QueryAsync<LocationAggregateRow>(
            new CommandDefinition(sql, cancellationToken: ct))).ToList();

        var hubs = new List<GeoHubFootprintDto>();
        var countryTotals = new Dictionary<string, (string Label, int Count)>(StringComparer.Ordinal);

        foreach (var row in rows)
        {
            var meta = ResolveLocation(row.Location);
            var id = string.Concat(row.Location.ToLowerInvariant().Select(c => char.IsLetterOrDigit(c) ? c : '-')).Trim('-');
            var remotePct = row.Headcount > 0 ? (int)Math.Round((double)row.RemoteCount / row.Headcount * 100.0) : 0;

            hubs.Add(new GeoHubFootprintDto
            {
                Id = string.IsNullOrWhiteSpace(id) ? Guid.NewGuid().ToString("N")[..8] : id,
                Name = row.Location,
                CountryCode = meta.CountryCode,
                CountryLabel = meta.CountryLabel,
                CountryShort = meta.CountryShort,
                Region = meta.Region,
                Longitude = meta.Lon,
                Latitude = meta.Lat,
                UtcOffset = meta.UtcOffset,
                Timezone = meta.Timezone,
                Headcount = row.Headcount,
                RemoteCount = row.RemoteCount,
                RemotePercent = remotePct,
            });

            if (countryTotals.TryGetValue(meta.CountryCode, out var cur))
            {
                countryTotals[meta.CountryCode] = (cur.Label, cur.Count + row.Headcount);
            }
            else
            {
                countryTotals[meta.CountryCode] = (meta.CountryLabel, row.Headcount);
            }
        }

        // Evaluate 0..23 UTC hours for best live overlap across all active hubs
        var bestUtc = 14;
        var bestOverlap = 0;
        for (var utc = 0; utc < 24; utc++)
        {
            var overlap = hubs.Count(h =>
            {
                var local = (utc + h.UtcOffset + 24.0) % 24.0;
                return local >= 9.0 && local < 17.0;
            });
            if (overlap > bestOverlap)
            {
                bestOverlap = overlap;
                bestUtc = utc;
            }
        }

        var countries = countryTotals
            .Select(kvp => new CountryFootprintDto
            {
                CountryCode = kvp.Key,
                CountryLabel = kvp.Value.Label,
                Headcount = kvp.Value.Count,
            })
            .OrderByDescending(c => c.Headcount)
            .ToList();

        return new GlobalWorkforceFootprintDto
        {
            TotalActiveEmployees = hubs.Sum(h => h.Headcount),
            HubCount = hubs.Count,
            CountryCount = countries.Count,
            RecommendedUtcHour = bestUtc,
            RecommendedOverlapHubs = bestOverlap,
            Countries = countries,
            Hubs = hubs,
        };
    }
}

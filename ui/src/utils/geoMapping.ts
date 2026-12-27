import type { GeoHubItem, MapCountryDatum, MapRegionPreset } from '@oceanslate/ui';

interface GeoMatch {
  countryCode: string;
  countryLabel: string;
  coordinates: [number, number];
  region: MapRegionPreset;
  timezone: string;
}

const KNOWN_HUBS: Array<{ match: RegExp; geo: GeoMatch }> = [
  {
    match: /new york|nyc|us|remote \(us\)/i,
    geo: {
      countryCode: '840',
      countryLabel: 'United States',
      coordinates: [-74.006, 40.7128],
      region: 'americas',
      timezone: 'UTC-5',
    },
  },
  {
    match: /toronto|canada/i,
    geo: {
      countryCode: '124',
      countryLabel: 'Canada',
      coordinates: [-79.3832, 43.6532],
      region: 'americas',
      timezone: 'UTC-5',
    },
  },
  {
    match: /dublin|ireland/i,
    geo: {
      countryCode: '372',
      countryLabel: 'Ireland',
      coordinates: [-6.2603, 53.3498],
      region: 'emea',
      timezone: 'UTC+0',
    },
  },
  {
    match: /madrid|spain/i,
    geo: {
      countryCode: '724',
      countryLabel: 'Spain',
      coordinates: [-3.7038, 40.4168],
      region: 'emea',
      timezone: 'UTC+1',
    },
  },
  {
    match: /london|uk|united kingdom/i,
    geo: {
      countryCode: '826',
      countryLabel: 'United Kingdom',
      coordinates: [-0.1276, 51.5072],
      region: 'emea',
      timezone: 'UTC+0',
    },
  },
  {
    match: /bengaluru|bangalore|india|hyderabad|mumbai/i,
    geo: {
      countryCode: '356',
      countryLabel: 'India',
      coordinates: [77.5946, 12.9716],
      region: 'apac',
      timezone: 'UTC+5:30',
    },
  },
  {
    match: /tokyo|japan/i,
    geo: {
      countryCode: '392',
      countryLabel: 'Japan',
      coordinates: [139.6917, 35.6895],
      region: 'apac',
      timezone: 'UTC+9',
    },
  },
];

export function buildGeoAnalytics(
  byLocation: Array<{ location: string; headcount: number }>
): {
  countryValues: Record<string, MapCountryDatum>;
  hubs: GeoHubItem[];
} {
  const countryValues: Record<string, MapCountryDatum> = {};
  const hubs: GeoHubItem[] = [];

  for (const item of byLocation) {
    if (item.headcount <= 0) continue;
    const found = KNOWN_HUBS.find((h) => h.match.test(item.location))?.geo ?? {
      countryCode: '840',
      countryLabel: item.location,
      coordinates: [-74.006, 40.7128] as [number, number],
      region: 'global' as MapRegionPreset,
      timezone: 'UTC',
    };

    const existing = countryValues[found.countryCode];
    countryValues[found.countryCode] = {
      value: (existing?.value ?? 0) + item.headcount,
      label: found.countryLabel,
    };

    hubs.push({
      id: item.location.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      name: item.location,
      coordinates: found.coordinates,
      value: item.headcount,
      region: found.region,
      timezone: found.timezone,
      subtitle: `${item.headcount} active staff`,
    });
  }

  return { countryValues, hubs };
}

import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { GeoDistributionCard, type GeoHubItem } from './GeoDistributionCard';
import { TimezoneCoverageMap } from './TimezoneCoverageMap';
import { WorldMap, type MapCountryDatum } from './WorldMap';

const sampleCountryValues: Record<string, MapCountryDatum> = {
  '840': { value: 410, label: '410 employees (US Hubs)' },
  '124': { value: 96, label: '96 employees (Toronto)' },
  '826': { value: 148, label: '148 employees (London)' },
  '276': { value: 84, label: '84 employees (Berlin)' },
  '372': { value: 62, label: '62 employees (Dublin)' },
  '356': { value: 342, label: '342 employees (Bengaluru & Hyderabad)' },
  '392': { value: 78, label: '78 employees (Tokyo)' },
  '036': { value: 64, label: '64 employees (Sydney)' },
};

const sampleHubs: GeoHubItem[] = [
  { id: 'nyc', name: 'New York & US Remote', coordinates: [-74.006, 40.7128], value: 410, region: 'americas', subtitle: 'Americas HQ', timezone: 'UTC-5 (EST)', remotePercent: 48 },
  { id: 'blr', name: 'Bengaluru Tech Hub', coordinates: [77.5946, 12.9716], value: 342, region: 'apac', subtitle: 'APAC R&D Center', timezone: 'UTC+5:30 (IST)', remotePercent: 32 },
  { id: 'ldn', name: 'London Hub', coordinates: [-0.1276, 51.5072], value: 148, region: 'emea', subtitle: 'EMEA HQ', timezone: 'UTC+0 (GMT)', remotePercent: 40 },
  { id: 'tor', name: 'Toronto Office', coordinates: [-79.3832, 43.6532], value: 96, region: 'americas', subtitle: 'Engineering Hub', timezone: 'UTC-5 (EST)', remotePercent: 55 },
  { id: 'ber', name: 'Berlin Hub', coordinates: [13.405, 52.52], value: 84, region: 'emea', subtitle: 'Product & Design', timezone: 'UTC+1 (CET)', remotePercent: 44 },
  { id: 'tyo', name: 'Tokyo Office', coordinates: [139.6917, 35.6895], value: 78, region: 'apac', subtitle: 'Enterprise Sales', timezone: 'UTC+9 (JST)', remotePercent: 25 },
];

const meta: Meta<typeof WorldMap> = {
  title: 'Data Visualization/Maps',
  component: WorldMap,
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof WorldMap>;

export const GlobalWorkforceChoropleth: Story = {
  render: () => {
    const [selectedId, setSelectedId] = useState<string>('blr');

    return (
      <WorldMap
        title="Global Workforce Choropleth & Office Hubs"
        subtitle="Click a region pill or office marker to focus"
        countryValues={sampleCountryValues}
        markers={sampleHubs}
        selectedMarkerId={selectedId}
        onMarkerSelect={(m) => setSelectedId(m.id)}
      />
    );
  },
};

export const WorkforceDistributionSplit: Story = {
  render: () => (
    <GeoDistributionCard
      countryValues={sampleCountryValues}
      hubs={sampleHubs}
    />
  ),
};

export const TimezoneCoverage: Story = {
  render: () => {
    const [utcHour, setUtcHour] = useState(14);

    return (
      <div className="d-flex flex-column gap-3">
        <div className="d-flex align-items-center gap-3" style={{ maxWidth: '24rem' }}>
          <label className="small fw-semibold text-nowrap" htmlFor="utc-slider">
            Inspect UTC Hour: {utcHour}:00
          </label>
          <input
            id="utc-slider"
            type="range"
            min={0}
            max={23}
            value={utcHour}
            onChange={(e) => setUtcHour(Number(e.target.value))}
            className="w-100"
          />
        </div>
        <TimezoneCoverageMap
          highlightUtcHour={utcHour}
          hubs={[
            { id: 'sf', city: 'San Francisco', country: 'US', utcOffset: -8, headcount: 180 },
            { id: 'ny', city: 'New York', country: 'US', utcOffset: -5, headcount: 230 },
            { id: 'ldn', city: 'London', country: 'UK', utcOffset: 0, headcount: 148 },
            { id: 'ber', city: 'Berlin', country: 'DE', utcOffset: 1, headcount: 84 },
            { id: 'blr', city: 'Bengaluru', country: 'IN', utcOffset: 5.5, headcount: 342 },
            { id: 'tyo', city: 'Tokyo', country: 'JP', utcOffset: 9, headcount: 78 },
          ]}
        />
      </div>
    );
  },
};

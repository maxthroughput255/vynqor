import React, { useMemo, useState } from 'react';
import { cn } from '../../utils/cn';
import { Badge } from '../Badge/Badge';
import { Progress } from '../Feedback/Feedback';
import {
  WorldMap,
  type MapCountryDatum,
  type MapHubMarker,
  type MapRegionPreset,
} from './WorldMap';

export interface GeoHubItem extends MapHubMarker {
  remotePercent?: number;
  timezone?: string;
}

export interface GeoDistributionCardProps {
  title?: string;
  subtitle?: string;
  countryValues: Record<string, MapCountryDatum>;
  hubs: GeoHubItem[];
  className?: string;
}

export const GeoDistributionCard: React.FC<GeoDistributionCardProps> = ({
  title = 'Global Workforce Distribution',
  subtitle = 'Active employees & regional office hubs',
  countryValues,
  hubs,
  className,
}) => {
  const [selectedHubId, setSelectedHubId] = useState<string>(hubs[0]?.id ?? '');
  const [region, setRegion] = useState<MapRegionPreset>('global');

  const totalHeadcount = useMemo(
    () => Math.max(hubs.reduce((sum, h) => sum + h.value, 0), 1),
    [hubs]
  );

  const selectedHub = hubs.find((h) => h.id === selectedHubId) ?? hubs[0];

  return (
    <div className={cn('row g-3 align-items-stretch', className)}>
      <div className="col-12 xl:col-8">
        <WorldMap
          title={title}
          subtitle={subtitle}
          countryValues={countryValues}
          markers={hubs}
          region={region}
          selectedMarkerId={selectedHub?.id}
          onMarkerSelect={(m) => {
            setSelectedHubId(m.id);
            if (m.region) setRegion(m.region);
          }}
          className="h-100"
        />
      </div>

      <div className="col-12 xl:col-4">
        <div className="card h-100">
          <div className="card-header d-flex justify-content-between align-items-center">
            <span className="fw-bold">Regional Hubs</span>
            <Badge variant="subtle" tone="primary" pill>
              {totalHeadcount} total
            </Badge>
          </div>
          <div className="card-body d-flex flex-column gap-2">
            {hubs.map((hub) => {
              const isSelected = hub.id === selectedHub?.id;
              const share = Math.round((hub.value / totalHeadcount) * 100);
              return (
                <button
                  key={hub.id}
                  type="button"
                  onClick={() => setSelectedHubId(hub.id)}
                  className={cn(
                    'text-start p-2 rounded-3 border-0 w-100',
                    isSelected && 'theme-primary'
                  )}
                  style={{
                    backgroundColor: isSelected ? 'var(--theme-bg-subtle)' : 'var(--bg-1)',
                    color: 'var(--fg-body)',
                    outline: isSelected ? '1px solid var(--theme-border)' : '1px solid transparent',
                    cursor: 'pointer',
                  }}
                >
                  <div className="d-flex justify-content-between align-items-center mb-1">
                    <span className="fw-semibold small">{hub.name}</span>
                    <span className="fw-bold small">{hub.value} ({share}%)</span>
                  </div>
                  <Progress value={share} max={100} tone={isSelected ? 'primary' : 'secondary'} height="0.375rem" />
                  <div className="d-flex justify-content-between small mt-1" style={{ color: 'var(--fg-3)', fontSize: '0.75rem' }}>
                    <span>{hub.timezone ?? hub.subtitle ?? ''}</span>
                    {hub.remotePercent !== undefined && <span>{hub.remotePercent}% remote</span>}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

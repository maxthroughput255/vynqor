import React, { useMemo, useState } from 'react';
import { geoGraticule10, geoNaturalEarth1, geoPath } from 'd3-geo';
import { feature } from 'topojson-client';
import type { Topology, GeometryCollection } from 'topojson-specification';
import countriesAtlas from 'world-atlas/countries-110m.json';
import { cn } from '../../utils/cn';
import { Button } from '../Button/Button';

export type MapRegionPreset = 'global' | 'americas' | 'emea' | 'apac';

export interface MapCountryDatum {
  value: number;
  label?: string;
}

export interface MapHubMarker {
  id: string;
  name: string;
  /** [longitude, latitude] */
  coordinates: [number, number];
  value: number;
  region?: MapRegionPreset;
  subtitle?: string;
}

export interface WorldMapProps {
  /** Optional map title */
  title?: string;
  /** Optional map subtitle */
  subtitle?: string;
  /** Country choropleth values keyed by ISO numeric ID (e.g. "356", "840") or country name */
  countryValues?: Record<string, MapCountryDatum>;
  /** Office or hub pin markers */
  markers?: MapHubMarker[];
  /** Controlled or initial region preset */
  region?: MapRegionPreset;
  /** Selected marker ID */
  selectedMarkerId?: string;
  /** Callback when a marker is clicked */
  onMarkerSelect?: (marker: MapHubMarker) => void;
  /** Callback when a country is clicked */
  onCountrySelect?: (countryName: string, datum?: MapCountryDatum) => void;
  /** Formats numeric values in tooltips and legend */
  valueFormatter?: (value: number) => string;
  /** Shows region filter pills and zoom buttons */
  showControls?: boolean;
  /** Hides Antarctica for cleaner workforce framing */
  excludeAntarctica?: boolean;
  height?: number;
  className?: string;
}

interface CountryFeatureProperties {
  name?: string;
}

const regionViewBox: Record<MapRegionPreset, { scale: number; tx: number; ty: number }> = {
  global: { scale: 1, tx: 0, ty: 0 },
  americas: { scale: 1.85, tx: 145, ty: -20 },
  emea: { scale: 2.1, tx: -340, ty: -25 },
  apac: { scale: 2.0, tx: -585, ty: -45 },
};

function getChoroplethFill(value: number, max: number): string {
  const ratio = max > 0 ? value / max : 0;
  if (ratio >= 0.75) return '#0F4C75';
  if (ratio >= 0.45) return '#3282B8';
  if (ratio >= 0.2) return '#7AC1ED';
  return '#BBE1FA';
}

export const WorldMap: React.FC<WorldMapProps> = ({
  title,
  subtitle,
  countryValues = {},
  markers = [],
  region: controlledRegion,
  selectedMarkerId,
  onMarkerSelect,
  onCountrySelect,
  valueFormatter = (v) => `${v} staff`,
  showControls = true,
  excludeAntarctica = true,
  height = 400,
  className,
}) => {
  const [internalRegion, setInternalRegion] = useState<MapRegionPreset>('global');
  const [zoomFactor, setZoomFactor] = useState(1);
  const [hoverInfo, setHoverInfo] = useState<string | null>(null);

  const activeRegion = controlledRegion ?? internalRegion;
  const svgWidth = 860;

  const { countries, graticulePath, projection, pathGen } = useMemo(() => {
    const topo = countriesAtlas as unknown as Topology<{
      countries: GeometryCollection<CountryFeatureProperties>;
    }>;
    const fc = feature(topo, topo.objects.countries);
    const filtered = excludeAntarctica
      ? {
          ...fc,
          features: fc.features.filter(
            (f) => String(f.id) !== '010' && f.properties?.name !== 'Antarctica'
          ),
        }
      : fc;

    const proj = geoNaturalEarth1().fitExtent(
      [
        [14, 14],
        [svgWidth - 14, height - 14],
      ],
      filtered
    );
    const pg = geoPath(proj);
    const grat = pg(geoGraticule10()) ?? '';

    return {
      countries: filtered.features,
      graticulePath: grat,
      projection: proj,
      pathGen: pg,
    };
  }, [excludeAntarctica, height]);

  const maxCountryVal = useMemo(() => {
    const vals = Object.values(countryValues).map((d) => d.value);
    return Math.max(...vals, 1);
  }, [countryValues]);

  const maxMarkerVal = useMemo(() => {
    const vals = markers.map((m) => m.value);
    return Math.max(...vals, 1);
  }, [markers]);

  const baseTransform = regionViewBox[activeRegion];
  const combinedScale = baseTransform.scale * zoomFactor;
  const centerX = svgWidth / 2;
  const centerY = height / 2;
  const transformStr = `translate(${centerX}, ${centerY}) scale(${combinedScale}) translate(${-centerX + baseTransform.tx / combinedScale}, ${-centerY + baseTransform.ty / combinedScale})`;

  const handleRegionChange = (next: MapRegionPreset) => {
    if (controlledRegion === undefined) setInternalRegion(next);
    setZoomFactor(1);
  };

  return (
    <div className={cn('card', className)}>
      {(title || subtitle || showControls) && (
        <div className="card-header d-flex flex-wrap align-items-center justify-content-between gap-2">
          <div>
            {title && <div className="fw-bold">{title}</div>}
            {subtitle && (
              <div className="small" style={{ color: 'var(--fg-3)' }}>
                {subtitle}
              </div>
            )}
          </div>

          {showControls && (
            <div className="d-flex flex-wrap align-items-center gap-2">
              <div className="btn-group" role="group" aria-label="Region focus">
                {(['global', 'americas', 'emea', 'apac'] as MapRegionPreset[]).map((r) => (
                  <Button
                    key={r}
                    size="xs"
                    variant={activeRegion === r ? 'solid' : 'outline'}
                    tone="primary"
                    onClick={() => handleRegionChange(r)}
                  >
                    {r === 'global' ? 'Global' : r.toUpperCase()}
                  </Button>
                ))}
              </div>
              <div className="btn-group" role="group" aria-label="Zoom controls">
                <Button
                  size="xs"
                  variant="subtle"
                  tone="secondary"
                  onClick={() => setZoomFactor((z) => Math.min(2.5, +(z + 0.3).toFixed(2)))}
                  aria-label="Zoom in"
                >
                  +
                </Button>
                <Button
                  size="xs"
                  variant="subtle"
                  tone="secondary"
                  onClick={() => setZoomFactor((z) => Math.max(1, +(z - 0.3).toFixed(2)))}
                  aria-label="Zoom out"
                >
                  −
                </Button>
                <Button
                  size="xs"
                  variant="text"
                  tone="secondary"
                  onClick={() => {
                    handleRegionChange('global');
                    setZoomFactor(1);
                  }}
                >
                  Reset
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      <div className="card-body">
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2">
          <div className="small fw-semibold" style={{ minHeight: '1.25rem', color: 'var(--primary-fg)' }}>
            {hoverInfo ?? 'Hover a country or office hub marker to inspect workforce data'}
          </div>
          <div className="d-flex align-items-center gap-1 small" style={{ color: 'var(--fg-3)' }}>
            <span>0</span>
            {['var(--bg-2)', '#BBE1FA', '#7AC1ED', '#3282B8', '#0F4C75'].map((c) => (
              <span
                key={c}
                className="rounded-1 d-inline-block"
                style={{
                  width: '0.85rem',
                  height: '0.85rem',
                  backgroundColor: c,
                  border: '1px solid var(--border-color)',
                }}
              />
            ))}
            <span>High</span>
          </div>
        </div>

        <div
          className="rounded-3 overflow-hidden border"
          style={{
            backgroundColor: 'var(--bg-1)',
            borderColor: 'var(--border-color)',
          }}
        >
          <svg
            viewBox={`0 0 ${svgWidth} ${height}`}
            className="w-100"
            style={{ height: 'auto', display: 'block', fontFamily: 'var(--body-font-family)' }}
            role="img"
            aria-label={title ?? 'Global workforce map'}
          >
            <g transform={transformStr} style={{ transition: 'transform 250ms ease-out' }}>
              <path
                d={graticulePath}
                fill="none"
                stroke="var(--border-subtle)"
                strokeWidth={0.6 / combinedScale}
              />

              {countries.map((geo, idx) => {
                const isoId = String(geo.id ?? idx);
                const name = geo.properties?.name ?? `Country ${isoId}`;
                const datum = countryValues[isoId] ?? countryValues[name];
                const d = pathGen(geo) ?? '';
                const fill = datum ? getChoroplethFill(datum.value, maxCountryVal) : 'var(--bg-2)';

                return (
                  <path
                    key={isoId}
                    d={d}
                    fill={fill}
                    stroke="var(--border-color)"
                    strokeWidth={0.7 / combinedScale}
                    style={{
                      cursor: datum || onCountrySelect ? 'pointer' : 'default',
                      transition: 'opacity 150ms ease',
                    }}
                    onMouseEnter={() => {
                      setHoverInfo(
                        datum
                          ? `${name}: ${datum.label ?? valueFormatter(datum.value)}`
                          : name
                      );
                    }}
                    onMouseLeave={() => setHoverInfo(null)}
                    onClick={() => onCountrySelect?.(name, datum)}
                  />
                );
              })}

              {markers.map((marker) => {
                const coords = projection(marker.coordinates);
                if (!coords) return null;
                const [cx, cy] = coords;
                const isSelected = selectedMarkerId === marker.id;
                const ratio = marker.value / maxMarkerVal;
                const r = (4.5 + ratio * 6) / Math.sqrt(combinedScale);

                return (
                  <g
                    key={marker.id}
                    transform={`translate(${cx}, ${cy})`}
                    style={{ cursor: 'pointer' }}
                    onMouseEnter={() =>
                      setHoverInfo(
                        `${marker.name}${marker.subtitle ? ` (${marker.subtitle})` : ''} — ${valueFormatter(marker.value)}`
                      )
                    }
                    onMouseLeave={() => setHoverInfo(null)}
                    onClick={() => onMarkerSelect?.(marker)}
                  >
                    <circle
                      r={r * 1.9}
                      fill={isSelected ? '#0F4C75' : '#3282B8'}
                      opacity={isSelected ? 0.35 : 0.22}
                    />
                    <circle
                      r={r}
                      fill={isSelected ? '#1B262C' : '#0F4C75'}
                      stroke="#FFFFFF"
                      strokeWidth={1.6 / Math.sqrt(combinedScale)}
                    />
                    <title>{`${marker.name}: ${valueFormatter(marker.value)}`}</title>
                  </g>
                );
              })}
            </g>
          </svg>
        </div>
      </div>
    </div>
  );
};

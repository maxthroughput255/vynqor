import React from 'react';
import { cn } from '../../utils/cn';
import { Badge } from '../Badge/Badge';

export interface TimezoneHub {
  id: string;
  city: string;
  country: string;
  /** UTC offset in hours (e.g. -8 for San Francisco, 5.5 for Bengaluru, 9 for Tokyo) */
  utcOffset: number;
  headcount: number;
  /** Standard local work hours [start, end] in 24h format (default [9, 17]) */
  workHours?: [number, number];
}

export interface TimezoneCoverageMapProps {
  hubs: TimezoneHub[];
  /** Highlight a specific UTC hour column (0–23) */
  highlightUtcHour?: number;
  /** Optional handler when a user clicks a UTC hour column */
  onSelectUtcHour?: (utcHour: number) => void;
  title?: string;
  subtitle?: string;
  className?: string;
}

export const TimezoneCoverageMap: React.FC<TimezoneCoverageMapProps> = ({
  hubs,
  highlightUtcHour = 14,
  onSelectUtcHour,
  title = 'Global Timezone & Shift Overlap',
  subtitle = '24-hour UTC collaboration coverage across office hubs',
  className,
}) => {
  const hours = Array.from({ length: 24 }, (_, i) => i);

  const formatOffset = (offset: number) => {
    const sign = offset >= 0 ? '+' : '-';
    const abs = Math.abs(offset);
    const hrs = Math.floor(abs);
    const mins = Math.round((abs - hrs) * 60);
    return `UTC${sign}${hrs}${mins ? `:${String(mins).padStart(2, '0')}` : ''}`;
  };

  const isWorkingHour = (utcHour: number, offset: number, [start, end]: [number, number]) => {
    const local = (utcHour + offset + 24) % 24;
    return local >= start && local < end;
  };

  const onlineAtHighlight = hubs.filter((hub) =>
    isWorkingHour(highlightUtcHour, hub.utcOffset, hub.workHours ?? [9, 17])
  ).length;

  return (
    <div className={cn('card', className)}>
      <div className="card-header d-flex flex-wrap align-items-center justify-content-between gap-2">
        <div>
          <div className="fw-bold">{title}</div>
          <div className="small" style={{ color: 'var(--fg-3)' }}>
            {subtitle}
          </div>
        </div>
        <div className="d-flex align-items-center gap-3 flex-wrap small">
          <Badge variant="subtle" tone="primary" pill>
            {onlineAtHighlight}/{hubs.length} hubs online @ {highlightUtcHour}:00 UTC
          </Badge>
          <span className="d-inline-flex align-items-center gap-1">
            <span className="rounded-1 d-inline-block" style={{ width: '0.75rem', height: '0.75rem', backgroundColor: '#0F4C75' }} />
            <span style={{ color: 'var(--fg-2)' }}>Selected UTC ({highlightUtcHour}:00)</span>
          </span>
          <span className="d-inline-flex align-items-center gap-1">
            <span className="rounded-1 d-inline-block" style={{ width: '0.75rem', height: '0.75rem', backgroundColor: '#3282B8' }} />
            <span style={{ color: 'var(--fg-2)' }}>Active work hours</span>
          </span>
        </div>
      </div>

      <div className="card-body table-responsive">
        <div style={{ minWidth: '46rem' }}>
          <div
            className="d-grid gap-1 mb-2 align-items-center"
            style={{ gridTemplateColumns: '12rem repeat(24, minmax(1.1rem, 1fr))' }}
          >
            <div className="small fw-bold" style={{ color: 'var(--fg-3)' }}>
              OFFICE HUB (UTC)
            </div>
            {hours.map((h) => (
              <button
                key={h}
                type="button"
                onClick={onSelectUtcHour ? () => onSelectUtcHour(h) : undefined}
                disabled={!onSelectUtcHour}
                aria-label={`Select ${h}:00 UTC`}
                className="text-center fw-bold border-0 bg-transparent p-0"
                style={{
                  fontSize: '0.6875rem',
                  color: h === highlightUtcHour ? 'var(--primary-fg)' : 'var(--fg-3)',
                  cursor: onSelectUtcHour ? 'pointer' : 'default',
                }}
              >
                {h}
              </button>
            ))}
          </div>

          <div className="d-flex flex-column gap-2">
            {hubs.map((hub) => {
              const range = hub.workHours ?? [9, 17];
              return (
                <div
                  key={hub.id}
                  className="d-grid gap-1 align-items-center"
                  style={{ gridTemplateColumns: '12rem repeat(24, minmax(1.1rem, 1fr))' }}
                >
                  <div className="d-flex align-items-center justify-content-between pe-2">
                    <div className="lh-sm">
                      <div className="small fw-semibold">{hub.city}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--fg-3)' }}>
                        {formatOffset(hub.utcOffset)} · {hub.headcount} staff
                      </div>
                    </div>
                    <Badge variant="subtle" tone="secondary" pill>
                      {hub.country}
                    </Badge>
                  </div>

                  {hours.map((h) => {
                    const active = isWorkingHour(h, hub.utcOffset, range);
                    const isFocus = h === highlightUtcHour;
                    return (
                      <div
                        key={h}
                        title={`${hub.city} @ ${h}:00 UTC (${active ? 'Working' : 'Off hours'})`}
                        className="rounded-1"
                        style={{
                          height: '1.5rem',
                          backgroundColor: active
                            ? isFocus
                              ? '#0F4C75'
                              : '#3282B8'
                            : isFocus
                              ? '#BBE1FA'
                              : 'var(--bg-2)',
                          opacity: active ? 1 : 0.65,
                        }}
                      />
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

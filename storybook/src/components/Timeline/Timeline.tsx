import React from 'react';
import type { ThemeTone } from '../../tokens/tokens';
import { cn } from '../../utils/cn';
import { Badge } from '../Badge/Badge';

export interface TimelineEvent {
  id: string;
  title: React.ReactNode;
  timestamp: string;
  actor?: string;
  description?: React.ReactNode;
  tone?: ThemeTone;
  statusLabel?: string;
}

export interface TimelineProps {
  events: TimelineEvent[];
  className?: string;
}

export const Timeline: React.FC<TimelineProps> = ({ events, className }) => {
  return (
    <ol className={cn('list-unstyled mb-0 d-flex flex-column gap-3', className)}>
      {events.map((event, idx) => {
        const tone = event.tone ?? 'primary';
        const isLast = idx === events.length - 1;
        return (
          <li key={event.id} className={cn('d-flex gap-3 position-relative', `theme-${tone}`)}>
            <div className="d-flex flex-column align-items-center" style={{ width: '1.25rem' }}>
              <span
                className="rounded-circle flex-shrink-0"
                style={{
                  width: '0.75rem',
                  height: '0.75rem',
                  marginTop: '0.35rem',
                  backgroundColor: 'var(--theme-bg)',
                  boxShadow: '0 0 0 3px var(--theme-bg-subtle)',
                }}
              />
              {!isLast && (
                <span
                  className="flex-grow-1 mt-1"
                  style={{
                    width: '2px',
                    backgroundColor: 'var(--border-color)',
                    minHeight: '1.5rem',
                  }}
                />
              )}
            </div>
            <div className="flex-grow-1 pb-2">
              <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
                <div className="d-flex align-items-center gap-2 flex-wrap">
                  <span className="fw-semibold">{event.title}</span>
                  {event.statusLabel && (
                    <Badge variant="subtle" tone={tone} pill>
                      {event.statusLabel}
                    </Badge>
                  )}
                </div>
                <span className="small" style={{ color: 'var(--fg-3)' }}>
                  {event.timestamp}
                </span>
              </div>
              {event.actor && (
                <div className="small fw-medium mt-1" style={{ color: 'var(--fg-2)' }}>
                  By {event.actor}
                </div>
              )}
              {event.description && (
                <p className="small mb-0 mt-1" style={{ color: 'var(--fg-3)' }}>
                  {event.description}
                </p>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
};

import React, { useMemo, useState } from 'react';
import { cn } from '../../utils/cn';
import { Badge } from '../Badge/Badge';
import { Button } from '../Button/Button';
import { Card } from '../Card/Card';

export interface CalendarEventItem {
  id: string;
  title: string;
  startDate: string; // YYYY-MM-DD
  endDate: string;   // YYYY-MM-DD
  kind: 'holiday' | 'approved-leave' | 'pending-leave';
  subtitle?: string;
}

export interface TeamCalendarProps {
  /** Initial month to display (YYYY-MM) */
  initialMonth?: string;
  /** Calendar events across holidays and leaves */
  events: CalendarEventItem[];
  /** Optional header title */
  title?: React.ReactNode;
  /** Optional header subtitle */
  subtitle?: React.ReactNode;
  /** Optional right-side header action */
  actions?: React.ReactNode;
  /** Optional click handler on an event pill */
  onSelectEvent?: (event: CalendarEventItem) => void;
  className?: string;
}

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function parseIsoDate(iso: string): Date {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

function toIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export const TeamCalendar: React.FC<TeamCalendarProps> = ({
  initialMonth,
  events,
  title = 'Team Holiday & Leave Calendar',
  subtitle = 'Spot company holidays and overlapping team absences',
  actions,
  onSelectEvent,
  className,
}) => {
  const [cursor, setCursor] = useState<{ year: number; month: number }>(() => {
    if (initialMonth && /^\d{4}-\d{2}/.test(initialMonth)) {
      const [y, m] = initialMonth.split('-').map(Number);
      return { year: y, month: m - 1 };
    }
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });

  const monthLabel = useMemo(
    () =>
      new Date(cursor.year, cursor.month, 1).toLocaleDateString(undefined, {
        month: 'long',
        year: 'numeric',
      }),
    [cursor]
  );

  const cells = useMemo(() => {
    const firstDay = new Date(cursor.year, cursor.month, 1);
    const daysInMonth = new Date(cursor.year, cursor.month + 1, 0).getDate();
    // Monday-first offset (0 = Mon ... 6 = Sun)
    const startOffset = (firstDay.getDay() + 6) % 7;
    const grid: Array<{ date: Date | null; iso: string | null }> = [];

    for (let i = 0; i < startOffset; i += 1) {
      grid.push({ date: null, iso: null });
    }
    for (let day = 1; day <= daysInMonth; day += 1) {
      const date = new Date(cursor.year, cursor.month, day);
      grid.push({ date, iso: toIsoDate(date) });
    }
    while (grid.length % 7 !== 0) {
      grid.push({ date: null, iso: null });
    }
    return grid;
  }, [cursor]);

  const eventsByDay = useMemo(() => {
    const map = new Map<string, CalendarEventItem[]>();
    const monthStart = new Date(cursor.year, cursor.month, 1);
    const monthEnd = new Date(cursor.year, cursor.month + 1, 0);

    for (const ev of events) {
      const start = parseIsoDate(ev.startDate);
      const end = parseIsoDate(ev.endDate || ev.startDate);
      const clampedStart = start < monthStart ? monthStart : start;
      const clampedEnd = end > monthEnd ? monthEnd : end;
      for (
        let cur = new Date(clampedStart);
        cur <= clampedEnd;
        cur.setDate(cur.getDate() + 1)
      ) {
        const key = toIsoDate(cur);
        const list = map.get(key) ?? [];
        list.push(ev);
        map.set(key, list);
      }
    }
    return map;
  }, [events, cursor]);

  const todayIso = toIsoDate(new Date());

  const stepMonth = (delta: number) => {
    setCursor((prev) => {
      const next = new Date(prev.year, prev.month + delta, 1);
      return { year: next.getFullYear(), month: next.getMonth() };
    });
  };

  const pillTone = (kind: CalendarEventItem['kind']) => {
    if (kind === 'holiday') return { bg: 'var(--info-bg-subtle)', fg: 'var(--info-fg)' };
    if (kind === 'approved-leave') return { bg: 'var(--success-bg-subtle, rgba(25, 135, 84, 0.14))', fg: 'var(--success-fg, #198754)' };
    return { bg: 'var(--warning-bg-subtle, rgba(217, 130, 43, 0.16))', fg: 'var(--warning-fg, #b45309)' };
  };

  return (
    <Card className={cn('p-0', className)}>
      <div className="d-flex flex-column gap-3 p-3 md:p-4">
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
          <div>
            <h5 className="fw-bold mb-0">{title}</h5>
            {subtitle && (
              <div className="small" style={{ color: 'var(--fg-3)' }}>
                {subtitle}
              </div>
            )}
          </div>

          <div className="d-flex flex-wrap align-items-center gap-2">
            <div className="d-flex align-items-center gap-1">
              <Button size="xs" variant="outline" tone="secondary" onClick={() => stepMonth(-1)}>
                Prev
              </Button>
              <span className="fw-bold px-2 small" style={{ minWidth: '8.5rem', textAlign: 'center' }}>
                {monthLabel}
              </span>
              <Button size="xs" variant="outline" tone="secondary" onClick={() => stepMonth(1)}>
                Next
              </Button>
            </div>
            {actions}
          </div>
        </div>

        <div className="d-flex flex-wrap align-items-center gap-2">
          <Badge variant="subtle" tone="info" pill dot>
            Company Holiday
          </Badge>
          <Badge variant="subtle" tone="success" pill dot>
            Approved Leave
          </Badge>
          <Badge variant="subtle" tone="warning" pill dot>
            Pending Leave
          </Badge>
        </div>

        <div className="overflow-x-auto">
          <div style={{ minWidth: '42rem' }}>
            <div
              className="d-grid gap-1 mb-1"
              style={{ gridTemplateColumns: 'repeat(7, minmax(0, 1fr))' }}
            >
              {WEEKDAYS.map((wd) => (
                <div
                  key={wd}
                  className="text-center fw-bold text-uppercase py-1"
                  style={{ fontSize: '0.75rem', color: 'var(--fg-3)', letterSpacing: '0.04em' }}
                >
                  {wd}
                </div>
              ))}
            </div>

            <div
              className="d-grid gap-1"
              style={{ gridTemplateColumns: 'repeat(7, minmax(0, 1fr))' }}
            >
              {cells.map((cell, idx) => {
                if (!cell.date || !cell.iso) {
                  return (
                    <div
                      key={`empty-${idx}`}
                      className="rounded-2"
                      style={{
                        minHeight: '5.5rem',
                        backgroundColor: 'var(--bg-1)',
                        opacity: 0.45,
                      }}
                    />
                  );
                }

                const dayEvents = eventsByDay.get(cell.iso) ?? [];
                const isToday = cell.iso === todayIso;
                const overlapCount = dayEvents.filter((e) => e.kind !== 'holiday').length;

                return (
                  <div
                    key={cell.iso}
                    className="rounded-2 p-2 d-flex flex-column gap-1"
                    style={{
                      minHeight: '5.5rem',
                      backgroundColor: isToday ? 'var(--primary-bg-subtle)' : 'var(--bg-1)',
                      border: isToday
                        ? '1px solid var(--primary-border)'
                        : '1px solid var(--border-color)',
                    }}
                  >
                    <div className="d-flex align-items-center justify-content-between gap-1">
                      <span
                        className={cn('small fw-bold', isToday && 'text-primary')}
                        style={{ fontSize: '0.75rem' }}
                      >
                        {cell.date.getDate()}
                      </span>
                      {overlapCount > 1 && (
                        <Badge variant="subtle" tone="warning" pill>
                          {overlapCount} out
                        </Badge>
                      )}
                    </div>

                    <div className="d-flex flex-column gap-1">
                      {dayEvents.slice(0, 3).map((ev) => {
                        const tone = pillTone(ev.kind);
                        return (
                          <button
                            key={`${cell.iso}-${ev.id}`}
                            type="button"
                            onClick={() => onSelectEvent?.(ev)}
                            title={ev.subtitle ? `${ev.title} · ${ev.subtitle}` : ev.title}
                            className="btn btn-xs text-start text-truncate px-1 py-0 border-0"
                            style={{
                              fontSize: '0.75rem',
                              backgroundColor: tone.bg,
                              color: tone.fg,
                              fontWeight: 600,
                            }}
                          >
                            {ev.title}
                          </button>
                        );
                      })}
                      {dayEvents.length > 3 && (
                        <span style={{ fontSize: '0.75rem', color: 'var(--fg-3)' }}>
                          +{dayEvents.length - 3} more
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </Card>
  );
};

import React from 'react';
import { CalendarRange } from 'lucide-react';
import { cn } from '../../utils/cn';
import { Badge } from '../Badge/Badge';
import { Button } from '../Button/Button';
import type { ThemeTone } from '../../tokens/tokens';

export interface ShiftRosterCardProps {
  employeeName: string;
  employeeCode: string;
  departmentName: string;
  shiftType: string;
  shiftDate: string;
  startTime: string;
  endTime: string;
  workLocation: string;
  swapStatus?: string | null;
  onRequestSwap?: () => void;
  className?: string;
}

const SHIFT_TONE: Record<string, ThemeTone> = {
  Morning: 'info',
  Day: 'primary',
  Evening: 'warning',
  Night: 'inverse',
  OnCall: 'danger',
};

export const ShiftRosterCard: React.FC<ShiftRosterCardProps> = ({
  employeeName,
  employeeCode,
  departmentName,
  shiftType,
  shiftDate,
  startTime,
  endTime,
  workLocation,
  swapStatus,
  onRequestSwap,
  className,
}) => {
  const tone = SHIFT_TONE[shiftType] ?? 'primary';

  return (
    <div
      className={cn('card h-100 p-3 d-flex flex-column justify-content-between', className)}
      style={{ backgroundColor: 'var(--bg-body)', borderColor: 'var(--border-color)' }}
    >
      <div>
        <div className="d-flex align-items-start justify-content-between gap-2 mb-2">
          <div className="d-flex align-items-center gap-2 min-w-0">
            <span
              className="d-inline-flex align-items-center justify-content-center rounded-2 flex-shrink-0"
              style={{
                width: '2.25rem',
                height: '2.25rem',
                backgroundColor: 'var(--bg-2)',
                color: 'var(--ds-primary, #0F4C75)',
              }}
              aria-hidden="true"
            >
              <CalendarRange size={18} strokeWidth={1.75} />
            </span>
            <div className="min-w-0 lh-sm">
              <div className="fw-semibold text-truncate">{employeeName}</div>
              <div className="small text-truncate" style={{ color: 'var(--fg-3)' }}>
                {employeeCode} · {departmentName}
              </div>
            </div>
          </div>
          <Badge variant="subtle" tone={tone} pill>
            {shiftType}
          </Badge>
        </div>

        <div className="small d-flex flex-column gap-1 mt-2" style={{ color: 'var(--fg-2)' }}>
          <div>
            Date: <span className="fw-medium" style={{ color: 'var(--fg-1)' }}>{shiftDate}</span>
          </div>
          <div>
            Window:{' '}
            <span className="fw-medium" style={{ color: 'var(--fg-1)' }}>
              {startTime} – {endTime}
            </span>
          </div>
          <div>Location: {workLocation}</div>
          {swapStatus && (
            <div className="mt-1">
              <Badge variant="subtle" tone="warning" pill>
                Swap {swapStatus}
              </Badge>
            </div>
          )}
        </div>
      </div>

      {onRequestSwap && (
        <div
          className="pt-3 mt-3"
          style={{ borderTop: '1px solid var(--border-color-translucent)' }}
        >
          <Button size="sm" variant="outline" tone="secondary" onClick={onRequestSwap}>
            Request Shift Swap
          </Button>
        </div>
      )}
    </div>
  );
};

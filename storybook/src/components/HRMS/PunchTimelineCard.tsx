import React from 'react';
import { Clock, Fingerprint, MapPin, ShieldAlert, ShieldCheck } from 'lucide-react';
import type { ThemeTone } from '../../tokens/tokens';
import { cn } from '../../utils/cn';
import { Avatar } from '../Avatar/Avatar';
import { Badge } from '../Badge/Badge';

export interface PunchEventItem {
  id: string;
  punchType: 'IN' | 'BreakStart' | 'BreakEnd' | 'OUT' | string;
  punchTimeUtc: string;
  geoZoneName: string;
  isWithinGeofence: boolean;
  source: string;
}

export interface PunchTimelineCardProps {
  employeeName: string;
  employeeCode: string;
  departmentName: string;
  workDate: string;
  punches: PunchEventItem[];
  className?: string;
}

function getPunchTone(punchType: string): ThemeTone {
  switch (punchType) {
    case 'IN':
      return 'success';
    case 'OUT':
      return 'primary';
    default:
      return 'info';
  }
}

export const PunchTimelineCard: React.FC<PunchTimelineCardProps> = ({
  employeeName,
  employeeCode,
  departmentName,
  workDate,
  punches,
  className,
}) => {
  const initials =
    employeeName
      .split(/\s+/)
      .filter(Boolean)
      .map((p) => p[0])
      .slice(0, 2)
      .join('')
      .toUpperCase() || 'EM';

  const allVerified = punches.length > 0 && punches.every((p) => p.isWithinGeofence);

  return (
    <div className={cn('card h-100', className)}>
      <div className="card-body d-flex flex-column gap-3">
        <div className="d-flex align-items-start justify-content-between gap-2">
          <div className="d-flex align-items-center gap-2 min-w-0">
            <Avatar initials={initials} alt={employeeName} size="sm" />
            <div className="min-w-0">
              <div className="fw-semibold text-truncate">{employeeName}</div>
              <div className="small text-truncate" style={{ color: 'var(--fg-2)' }}>
                {employeeCode} · {departmentName} · {workDate}
              </div>
            </div>
          </div>
          <Badge variant="subtle" tone={allVerified ? 'success' : 'warning'} pill>
            {allVerified ? (
              <>
                <ShieldCheck size={11} className="me-1" />
                In Geo-Zone
              </>
            ) : (
              <>
                <ShieldAlert size={11} className="me-1" />
                Outside Fence
              </>
            )}
          </Badge>
        </div>

        <div className="d-flex flex-column gap-2">
          {punches.map((p) => (
            <div
              key={p.id}
              className="p-2 rounded-2 border d-flex align-items-center justify-content-between gap-2 small"
              style={{ backgroundColor: 'var(--bg-1)', borderColor: 'var(--border-color)' }}
            >
              <div className="d-flex align-items-center gap-2 min-w-0">
                <Badge variant="subtle" tone={getPunchTone(p.punchType)} pill>
                  {p.punchType}
                </Badge>
                <span className="fw-semibold d-inline-flex align-items-center gap-1">
                  <Clock size={12} />
                  {new Date(p.punchTimeUtc).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
                <span className="text-truncate" style={{ color: 'var(--fg-2)' }}>
                  <MapPin size={12} className="me-1" />
                  {p.geoZoneName}
                </span>
              </div>
              <span className="d-inline-flex align-items-center gap-1 flex-shrink-0" style={{ color: 'var(--fg-3)' }}>
                <Fingerprint size={12} />
                {p.source}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

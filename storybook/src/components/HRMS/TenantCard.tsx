import React from 'react';
import { Building2, CheckCircle2, LogIn, ShieldAlert, Users } from 'lucide-react';
import type { ThemeTone } from '../../tokens/tokens';
import { cn } from '../../utils/cn';
import { Avatar } from '../Avatar/Avatar';
import { Badge } from '../Badge/Badge';
import { Button } from '../Button/Button';
import { Progress } from '../Feedback/Feedback';

export interface TenantCardProps {
  name: string;
  slug: string;
  primaryDomain?: string | null;
  planTier: string;
  status: string;
  activeEmployees: number;
  maxEmployees: number;
  userCount: number;
  superAdminEmail?: string | null;
  enabledModules: string[];
  onEnterWorkspace?: () => void;
  onToggleStatus?: () => void;
  onManagePlan?: () => void;
  className?: string;
}

function getStatusTone(status: string): ThemeTone {
  return status === 'Active' ? 'success' : 'danger';
}

function getPlanTone(plan: string): ThemeTone {
  switch (plan) {
    case 'Enterprise':
      return 'primary';
    case 'Growth':
      return 'info';
    default:
      return 'secondary';
  }
}

export const TenantCard: React.FC<TenantCardProps> = ({
  name,
  slug,
  primaryDomain,
  planTier,
  status,
  activeEmployees,
  maxEmployees,
  userCount,
  superAdminEmail,
  enabledModules,
  onEnterWorkspace,
  onToggleStatus,
  onManagePlan,
  className,
}) => {
  const initials =
    name
      .split(/\s+/)
      .filter(Boolean)
      .map((p) => p[0])
      .slice(0, 2)
      .join('')
      .toUpperCase() || 'TN';

  const seatPct = maxEmployees > 0 ? Math.min(100, Math.round((activeEmployees / maxEmployees) * 100)) : 0;

  return (
    <div className={cn('card h-100', className)}>
      <div className="card-body d-flex flex-column gap-3">
        <div className="d-flex align-items-start justify-content-between gap-2">
          <div className="d-flex align-items-center gap-2 min-w-0">
            <Avatar initials={initials} alt={name} size="sm" tone={status === 'Active' ? 'primary' : 'danger'} />
            <div className="min-w-0">
              <div className="fw-semibold text-truncate">{name}</div>
              <div className="small text-truncate" style={{ color: 'var(--fg-2)' }}>
                {slug}
                {primaryDomain ? ` · ${primaryDomain}` : ''}
              </div>
            </div>
          </div>
          <div className="d-flex align-items-center gap-2 flex-shrink-0">
            <Badge variant="subtle" tone={getPlanTone(planTier)} pill>
              <Building2 size={11} className="me-1" />
              {planTier}
            </Badge>
            <Badge variant="subtle" tone={getStatusTone(status)} pill>
              {status === 'Active' ? (
                <CheckCircle2 size={11} className="me-1" />
              ) : (
                <ShieldAlert size={11} className="me-1" />
              )}
              {status}
            </Badge>
          </div>
        </div>

        <div>
          <div className="d-flex justify-content-between small mb-1" style={{ color: 'var(--fg-2)' }}>
            <span className="d-inline-flex align-items-center gap-1">
              <Users size={12} />
              Seat Utilization ({activeEmployees} / {maxEmployees})
            </span>
            <span>{userCount} login accounts</span>
          </div>
          <Progress value={seatPct} tone={seatPct >= 90 ? 'warning' : 'primary'} />
        </div>

        {superAdminEmail && (
          <div
            className="p-2 rounded-2 border small"
            style={{ backgroundColor: 'var(--bg-1)', borderColor: 'var(--border-color)' }}
          >
            <span style={{ color: 'var(--fg-3)' }}>Tenant Super Admin: </span>
            <span className="fw-semibold">{superAdminEmail}</span>
          </div>
        )}

        <div className="d-flex flex-wrap gap-1">
          {enabledModules.map((mod) => (
            <Badge key={mod} variant="subtle" tone="info" pill>
              {mod}
            </Badge>
          ))}
        </div>

        {(onEnterWorkspace || onToggleStatus || onManagePlan) && (
          <div className="d-flex flex-wrap gap-2 mt-auto pt-1">
            {onEnterWorkspace && status === 'Active' && (
              <Button size="xs" tone="primary" onClick={onEnterWorkspace}>
                <LogIn size={12} className="me-1" />
                Enter Workspace
              </Button>
            )}
            {onManagePlan && (
              <Button size="xs" variant="outline" tone="secondary" onClick={onManagePlan}>
                Edit Plan & Modules
              </Button>
            )}
            {onToggleStatus && (
              <Button
                size="xs"
                variant="subtle"
                tone={status === 'Active' ? 'danger' : 'success'}
                onClick={onToggleStatus}
              >
                {status === 'Active' ? 'Suspend' : 'Activate'}
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

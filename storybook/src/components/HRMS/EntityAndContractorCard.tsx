import React from 'react';
import { ArrowRightLeft, Building2, Calendar, CheckCircle2, UserCheck } from 'lucide-react';
import type { ThemeTone } from '../../tokens/tokens';
import { cn } from '../../utils/cn';
import { Avatar } from '../Avatar/Avatar';
import { Badge } from '../Badge/Badge';
import { Button } from '../Button/Button';

export interface EntityAndContractorCardProps {
  kind: 'LegalEntity' | 'JobTransfer' | 'Contractor';
  title: string;
  code: string;
  subtitle: string;
  status: string;
  badgeLabel: string;
  effectiveDateOrTerm: string;
  metricLabel: string;
  details: string;
  primaryActionLabel?: string;
  onPrimaryAction?: () => void;
  secondaryActionLabel?: string;
  onSecondaryAction?: () => void;
  className?: string;
}

function getCardTone(status: string): ThemeTone {
  switch (status) {
    case 'Active':
    case 'Promotion':
    case 'Applied':
      return 'success';
    case 'ExpiringSoon':
    case 'Department Transfer':
      return 'warning';
    case 'Terminated':
    case 'Inactive':
      return 'danger';
    default:
      return 'primary';
  }
}

export const EntityAndContractorCard: React.FC<EntityAndContractorCardProps> = ({
  kind,
  title,
  code,
  subtitle,
  status,
  badgeLabel,
  effectiveDateOrTerm,
  metricLabel,
  details,
  primaryActionLabel,
  onPrimaryAction,
  secondaryActionLabel,
  onSecondaryAction,
  className,
}) => {
  const initials =
    title
      .split(/\s+/)
      .filter(Boolean)
      .map((p) => p[0])
      .slice(0, 2)
      .join('')
      .toUpperCase() || 'HR';

  return (
    <div className={cn('card h-100', className)}>
      <div className="card-body d-flex flex-column gap-3">
        <div className="d-flex align-items-start justify-content-between gap-2">
          <div className="d-flex align-items-center gap-2 min-w-0">
            <Avatar initials={initials} alt={title} size="sm" tone={kind === 'LegalEntity' ? 'secondary' : 'primary'} />
            <div className="min-w-0">
              <div className="fw-semibold text-truncate">{title}</div>
              <div className="small text-truncate" style={{ color: 'var(--fg-2)' }}>
                {code} · {subtitle}
              </div>
            </div>
          </div>
          <div className="d-flex align-items-center gap-2 flex-shrink-0">
            <Badge variant="subtle" tone="info" pill>
              {kind === 'LegalEntity' ? (
                <>
                  <Building2 size={11} className="me-1" />
                  {badgeLabel}
                </>
              ) : kind === 'JobTransfer' ? (
                <>
                  <ArrowRightLeft size={11} className="me-1" />
                  {badgeLabel}
                </>
              ) : (
                <>
                  <UserCheck size={11} className="me-1" />
                  {badgeLabel}
                </>
              )}
            </Badge>
            <Badge variant="subtle" tone={getCardTone(status)} pill>
              {status}
            </Badge>
          </div>
        </div>

        <div
          className="p-2 rounded-2 border d-flex flex-wrap align-items-center justify-content-between gap-2 small"
          style={{ backgroundColor: 'var(--bg-1)', borderColor: 'var(--border-color)' }}
        >
          <span className="d-inline-flex align-items-center gap-1" style={{ color: 'var(--fg-2)' }}>
            <Calendar size={12} />
            {effectiveDateOrTerm}
          </span>
          <span className="fw-semibold">{metricLabel}</span>
        </div>

        <div className="small" style={{ color: 'var(--fg-2)' }}>
          {details}
        </div>

        {(onPrimaryAction || onSecondaryAction) && (
          <div className="d-flex flex-wrap gap-2 mt-auto pt-1">
            {onPrimaryAction && primaryActionLabel && (
              <Button size="xs" variant="outline" tone="primary" onClick={onPrimaryAction}>
                <CheckCircle2 size={12} className="me-1" />
                {primaryActionLabel}
              </Button>
            )}
            {onSecondaryAction && secondaryActionLabel && (
              <Button size="xs" variant="subtle" tone="danger" onClick={onSecondaryAction}>
                {secondaryActionLabel}
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

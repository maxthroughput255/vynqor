import React from 'react';
import { Laptop, ShieldCheck } from 'lucide-react';
import { cn } from '../../utils/cn';
import { Badge } from '../Badge/Badge';
import { Button } from '../Button/Button';
import type { ThemeTone } from '../../tokens/tokens';

export type AssetStatusKey = 'Available' | 'Assigned' | 'Maintenance' | 'Retired';

export interface AssetCardProps {
  assetTag: string;
  name: string;
  category: string;
  serialNumber: string;
  status: AssetStatusKey;
  assignedToName?: string | null;
  assignedToCode?: string | null;
  warrantyExpiryDate?: string | null;
  notes?: string | null;
  onAssign?: () => void;
  onReturn?: () => void;
  onMarkMaintenance?: () => void;
  onReactivate?: () => void;
  className?: string;
}

const STATUS_TONE: Record<AssetStatusKey, ThemeTone> = {
  Available: 'success',
  Assigned: 'primary',
  Maintenance: 'warning',
  Retired: 'secondary',
};

export const AssetCard: React.FC<AssetCardProps> = ({
  assetTag,
  name,
  category,
  serialNumber,
  status,
  assignedToName,
  assignedToCode,
  warrantyExpiryDate,
  notes,
  onAssign,
  onReturn,
  onMarkMaintenance,
  onReactivate,
  className,
}) => {
  return (
    <div
      className={cn('card h-100 d-flex flex-column justify-content-between p-3', className)}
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
              <Laptop size={18} strokeWidth={1.75} />
            </span>
            <div className="min-w-0 lh-sm">
              <div className="fw-semibold text-truncate">{name}</div>
              <div className="small text-truncate" style={{ color: 'var(--fg-3)' }}>
                {assetTag} · {category}
              </div>
            </div>
          </div>
          <Badge variant="subtle" tone={STATUS_TONE[status]} pill>
            {status}
          </Badge>
        </div>

        <div className="small d-flex flex-column gap-1 mt-2" style={{ color: 'var(--fg-2)' }}>
          <div>
            Serial: <span className="fw-medium" style={{ color: 'var(--fg-1)' }}>{serialNumber}</span>
          </div>
          <div>
            Custodian:{' '}
            {assignedToName ? (
              <span className="fw-medium" style={{ color: 'var(--fg-1)' }}>
                {assignedToName}
                {assignedToCode ? ` (${assignedToCode})` : ''}
              </span>
            ) : (
              <span style={{ color: 'var(--fg-3)' }}>Unassigned inventory</span>
            )}
          </div>
          {warrantyExpiryDate && (
            <div className="d-inline-flex align-items-center gap-1" style={{ color: 'var(--fg-3)' }}>
              <ShieldCheck size={14} strokeWidth={1.75} aria-hidden="true" />
              <span>Warranty through {warrantyExpiryDate}</span>
            </div>
          )}
          {notes && (
            <div className="text-truncate mt-1" style={{ color: 'var(--fg-3)' }} title={notes}>
              {notes}
            </div>
          )}
        </div>
      </div>

      {(onAssign || onReturn || onMarkMaintenance || onReactivate) && (
        <div
          className="d-flex flex-wrap gap-2 pt-3 mt-3"
          style={{ borderTop: '1px solid var(--border-color-translucent)' }}
        >
          {status === 'Available' && onAssign && (
            <Button size="sm" variant="solid" tone="primary" onClick={onAssign}>
              Assign
            </Button>
          )}
          {status === 'Assigned' && onReturn && (
            <Button size="sm" variant="outline" tone="secondary" onClick={onReturn}>
              Check In Return
            </Button>
          )}
          {(status === 'Available' || status === 'Assigned') && onMarkMaintenance && (
            <Button size="sm" variant="subtle" tone="warning" onClick={onMarkMaintenance}>
              Maintenance
            </Button>
          )}
          {status === 'Maintenance' && onReactivate && (
            <Button size="sm" variant="outline" tone="success" onClick={onReactivate}>
              Mark Ready
            </Button>
          )}
        </div>
      )}
    </div>
  );
};

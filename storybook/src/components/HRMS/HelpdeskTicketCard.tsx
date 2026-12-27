import React from 'react';
import { LifeBuoy } from 'lucide-react';
import { cn } from '../../utils/cn';
import { Badge } from '../Badge/Badge';
import { Button } from '../Button/Button';
import type { ThemeTone } from '../../tokens/tokens';

export type TicketStatusKey = 'Open' | 'InProgress' | 'Resolved' | 'Closed';
export type TicketPriorityKey = 'Low' | 'Normal' | 'High' | 'Urgent';

export interface HelpdeskTicketCardProps {
  ticketNumber: string;
  title: string;
  category: string;
  priority: TicketPriorityKey;
  status: TicketStatusKey;
  requesterName: string;
  description: string;
  resolutionNote?: string | null;
  createdAtLabel: string;
  onUpdateStatus?: () => void;
  className?: string;
}

const STATUS_TONE: Record<TicketStatusKey, ThemeTone> = {
  Open: 'info',
  InProgress: 'primary',
  Resolved: 'success',
  Closed: 'secondary',
};

const PRIORITY_TONE: Record<TicketPriorityKey, ThemeTone> = {
  Low: 'secondary',
  Normal: 'info',
  High: 'warning',
  Urgent: 'danger',
};

export const HelpdeskTicketCard: React.FC<HelpdeskTicketCardProps> = ({
  ticketNumber,
  title,
  category,
  priority,
  status,
  requesterName,
  description,
  resolutionNote,
  createdAtLabel,
  onUpdateStatus,
  className,
}) => {
  return (
    <div
      className={cn('card p-3 d-flex flex-column gap-2', className)}
      style={{ backgroundColor: 'var(--bg-body)', borderColor: 'var(--border-color)' }}
    >
      <div className="d-flex flex-wrap align-items-start justify-content-between gap-2">
        <div className="d-flex align-items-start gap-2 min-w-0">
          <span
            className="d-inline-flex align-items-center justify-content-center rounded-2 flex-shrink-0 mt-1"
            style={{
              width: '2rem',
              height: '2rem',
              backgroundColor: 'var(--bg-2)',
              color: 'var(--ds-primary, #0F4C75)',
            }}
            aria-hidden="true"
          >
            <LifeBuoy size={16} strokeWidth={1.75} />
          </span>
          <div className="min-w-0 lh-sm">
            <div className="fw-semibold">{title}</div>
            <div className="small mt-1" style={{ color: 'var(--fg-3)' }}>
              {ticketNumber} · {category} · Requested by {requesterName} · {createdAtLabel}
            </div>
          </div>
        </div>

        <div className="d-flex align-items-center gap-2 flex-shrink-0">
          <Badge variant="subtle" tone={PRIORITY_TONE[priority]} pill>
            {priority}
          </Badge>
          <Badge variant="solid" tone={STATUS_TONE[status]} pill>
            {status === 'InProgress' ? 'In Progress' : status}
          </Badge>
        </div>
      </div>

      <p className="small mb-0" style={{ color: 'var(--fg-1)' }}>
        {description}
      </p>

      {resolutionNote && (
        <div
          className="rounded-2 px-3 py-2 small"
          style={{
            backgroundColor: 'var(--bg-1)',
            color: 'var(--fg-1)',
            border: '1px solid var(--border-color)',
          }}
        >
          <strong>HR Response:</strong> {resolutionNote}
        </div>
      )}

      {onUpdateStatus && (
        <div className="d-flex justify-content-end pt-1">
          <Button size="sm" variant="outline" tone="primary" onClick={onUpdateStatus}>
            Update Ticket
          </Button>
        </div>
      )}
    </div>
  );
};

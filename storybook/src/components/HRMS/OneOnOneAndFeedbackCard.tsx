import React from 'react';
import { Calendar, CheckCircle2, MessageSquareHeart, Star } from 'lucide-react';
import type { ThemeTone } from '../../tokens/tokens';
import { cn } from '../../utils/cn';
import { Avatar } from '../Avatar/Avatar';
import { Badge } from '../Badge/Badge';
import { Button } from '../Button/Button';

export interface OneOnOneAndFeedbackCardProps {
  kind: 'OneOnOne' | 'Peer360';
  primaryName: string;
  secondaryName: string;
  badgeText: string;
  dateOrCycle: string;
  rating: number;
  headline: string;
  details: string;
  status?: string;
  isAnonymous?: boolean;
  onComplete?: () => void;
  className?: string;
}

export const OneOnOneAndFeedbackCard: React.FC<OneOnOneAndFeedbackCardProps> = ({
  kind,
  primaryName,
  secondaryName,
  badgeText,
  dateOrCycle,
  rating,
  headline,
  details,
  status,
  isAnonymous,
  onComplete,
  className,
}) => {
  const tone: ThemeTone =
    status === 'Completed' ? 'success' : kind === 'Peer360' ? 'primary' : 'info';
  const initials =
    primaryName
      .split(/\s+/)
      .filter(Boolean)
      .map((p) => p[0])
      .slice(0, 2)
      .join('')
      .toUpperCase() || 'TM';

  return (
    <div className={cn('card h-100', className)}>
      <div className="card-body d-flex flex-column gap-3">
        <div className="d-flex align-items-start justify-content-between gap-2">
          <div className="d-flex align-items-center gap-2 min-w-0">
            <Avatar initials={initials} alt={primaryName} size="sm" />
            <div className="min-w-0">
              <div className="fw-semibold text-truncate">{primaryName}</div>
              <div className="small text-truncate" style={{ color: 'var(--fg-2)' }}>
                {kind === 'OneOnOne'
                  ? `Coach: ${secondaryName}`
                  : isAnonymous
                    ? 'Reviewer: Confidential Peer'
                    : `From: ${secondaryName}`}
              </div>
            </div>
          </div>
          <Badge variant="subtle" tone={tone} pill>
            {status ?? badgeText}
          </Badge>
        </div>

        <div
          className="rounded-3 p-2 border"
          style={{ backgroundColor: 'var(--bg-1)', borderColor: 'var(--border-color)' }}
        >
          <div className="d-flex align-items-center justify-content-between gap-2 flex-wrap small">
            <span className="fw-semibold d-inline-flex align-items-center gap-1">
              {kind === 'OneOnOne' ? (
                <Calendar size={13} strokeWidth={1.85} style={{ color: 'var(--primary-500)' }} />
              ) : (
                <MessageSquareHeart size={13} strokeWidth={1.85} style={{ color: 'var(--primary-500)' }} />
              )}
              {dateOrCycle}
            </span>
            <span className="d-inline-flex align-items-center gap-1 fw-bold">
              <Star size={13} fill="currentColor" style={{ color: '#D9822B' }} />
              {rating}/5
            </span>
          </div>
          <div className="fw-semibold mt-1">{headline}</div>
        </div>

        {details && (
          <p className="small mb-0" style={{ color: 'var(--fg-2)' }}>
            {details}
          </p>
        )}

        {onComplete && status === 'Scheduled' && (
          <div className="d-flex justify-content-end pt-2 border-top mt-auto">
            <Button
              size="xs"
              variant="outline"
              tone="success"
              leftIcon={<CheckCircle2 size={13} />}
              onClick={onComplete}
            >
              Mark Completed
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};

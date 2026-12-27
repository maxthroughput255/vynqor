import React from 'react';
import { cn } from '../../utils/cn';
import type { ThemeTone } from '../../tokens/tokens';
import { Badge } from '../Badge/Badge';
import { Button } from '../Button/Button';
import { Progress } from '../Feedback/Feedback';

export type GoalStatusKey = 'OnTrack' | 'AtRisk' | 'Completed';

export interface GoalProgressCardProps {
  title: string;
  employeeName: string;
  cycleLabel: string;
  metricTarget: string;
  progressPercent: number;
  status: GoalStatusKey;
  ownerNote?: string | null;
  canUpdate?: boolean;
  onUpdateProgress?: (nextPercent: number, nextStatus: GoalStatusKey) => void;
  className?: string;
}

function goalTone(status: GoalStatusKey): ThemeTone {
  if (status === 'Completed') return 'success';
  if (status === 'AtRisk') return 'danger';
  return 'primary';
}

export const GoalProgressCard: React.FC<GoalProgressCardProps> = ({
  title,
  employeeName,
  cycleLabel,
  metricTarget,
  progressPercent,
  status,
  ownerNote,
  canUpdate = false,
  onUpdateProgress,
  className,
}) => {
  const tone = goalTone(status);
  const clamped = Math.max(0, Math.min(100, progressPercent));

  return (
    <div className={cn('card h-100', className)}>
      <div className="card-body d-flex flex-column justify-content-between gap-3">
        <div className="d-flex flex-column gap-2">
          <div className="d-flex flex-wrap align-items-start justify-content-between gap-2">
            <div>
              <div className="fw-bold">{title}</div>
              <div className="small" style={{ color: 'var(--fg-3)' }}>
                {employeeName} · {cycleLabel}
              </div>
            </div>
            <Badge variant="subtle" tone={tone} pill dot>
              {status === 'OnTrack' ? 'On Track' : status === 'AtRisk' ? 'At Risk' : 'Completed'}
            </Badge>
          </div>

          <div className="small" style={{ color: 'var(--fg-2)' }}>
            Target: <strong>{metricTarget}</strong>
          </div>

          <Progress value={clamped} tone={tone} showLabel />

          {ownerNote && (
            <div className="small" style={{ color: 'var(--fg-3)' }}>
              {ownerNote}
            </div>
          )}
        </div>

        {canUpdate && onUpdateProgress && status !== 'Completed' && (
          <div className="d-flex flex-wrap gap-2 pt-1">
            <Button
              size="xs"
              variant="outline"
              tone="primary"
              onClick={() => {
                const next = Math.min(100, clamped + 25);
                onUpdateProgress(next, next >= 100 ? 'Completed' : 'OnTrack');
              }}
            >
              +25% Progress
            </Button>
            {status !== 'AtRisk' && (
              <Button
                size="xs"
                variant="subtle"
                tone="danger"
                onClick={() => onUpdateProgress(clamped, 'AtRisk')}
              >
                Flag At Risk
              </Button>
            )}
            <Button
              size="xs"
              variant="subtle"
              tone="success"
              onClick={() => onUpdateProgress(100, 'Completed')}
            >
              Mark Complete
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};

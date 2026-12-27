import React from 'react';
import { AlertTriangle, CheckCircle2, HeartHandshake, ShieldCheck, Sparkles, UserSearch } from 'lucide-react';
import type { ThemeTone } from '../../tokens/tokens';
import { cn } from '../../utils/cn';
import { Avatar } from '../Avatar/Avatar';
import { Badge } from '../Badge/Badge';
import { Button } from '../Button/Button';
import { Progress } from '../Feedback/Feedback';

export interface FlightRiskDriver {
  factor: string;
  impactPoints: number;
  detail: string;
}

export interface FlightRiskCardProps {
  employeeName: string;
  employeeCode: string;
  roleTitle: string;
  departmentName: string;
  tenureMonths: number;
  riskScore: number;
  riskTier: 'Critical' | 'High' | 'Moderate' | 'Low' | string;
  primaryDriver: string;
  riskFactors: FlightRiskDriver[];
  recommendedAction: string;
  activeInterventionSummary?: string | null;
  activeInterventionStatus?: string | null;
  onScheduleStayInterview?: () => void;
  onLogRetentionPlan?: () => void;
  onMarkRetained?: () => void;
  onViewProfile?: () => void;
  className?: string;
}

function getRiskTone(tier: string): ThemeTone {
  switch (tier) {
    case 'Critical':
      return 'danger';
    case 'High':
      return 'warning';
    case 'Moderate':
      return 'info';
    default:
      return 'success';
  }
}

export const FlightRiskCard: React.FC<FlightRiskCardProps> = ({
  employeeName,
  employeeCode,
  roleTitle,
  departmentName,
  tenureMonths,
  riskScore,
  riskTier,
  primaryDriver,
  riskFactors,
  recommendedAction,
  activeInterventionSummary,
  activeInterventionStatus,
  onScheduleStayInterview,
  onLogRetentionPlan,
  onMarkRetained,
  onViewProfile,
  className,
}) => {
  const tone = getRiskTone(riskTier);
  const initials =
    employeeName
      .split(/\s+/)
      .filter(Boolean)
      .map((p) => p[0])
      .slice(0, 2)
      .join('')
      .toUpperCase() || 'EM';

  return (
    <div className={cn('card h-100', className)}>
      <div className="card-body d-flex flex-column gap-3">
        <div className="d-flex align-items-start justify-content-between gap-2">
          <div className="d-flex align-items-center gap-2 min-w-0">
            <Avatar initials={initials} alt={employeeName} size="sm" tone={tone === 'danger' ? 'danger' : 'primary'} />
            <div className="min-w-0">
              <div className="fw-semibold text-truncate">{employeeName}</div>
              <div className="small text-truncate" style={{ color: 'var(--fg-2)' }}>
                {employeeCode} · {roleTitle} · {departmentName}
              </div>
            </div>
          </div>
          <div className="d-flex align-items-center gap-2 flex-shrink-0">
            <Badge variant="subtle" tone="secondary" pill>
              {tenureMonths}m tenure
            </Badge>
            <Badge variant="subtle" tone={tone} pill>
              {riskTier === 'Critical' || riskTier === 'High' ? (
                <AlertTriangle size={11} className="me-1" />
              ) : (
                <ShieldCheck size={11} className="me-1" />
              )}
              {riskTier} ({riskScore}%)
            </Badge>
          </div>
        </div>

        <div>
          <div className="d-flex justify-content-between small mb-1" style={{ color: 'var(--fg-2)' }}>
            <span>Predicted Resignation Likelihood</span>
            <span className="fw-semibold">{primaryDriver}</span>
          </div>
          <Progress value={riskScore} tone={tone} />
        </div>

        {riskFactors.length > 0 && (
          <div className="d-flex flex-column gap-1">
            <div className="small fw-semibold" style={{ color: 'var(--fg-2)' }}>
              Key Attrition Signals
            </div>
            {riskFactors.slice(0, 4).map((rf, idx) => (
              <div
                key={`${rf.factor}-${idx}`}
                className="p-2 rounded-2 border d-flex align-items-center justify-content-between gap-2 small"
                style={{ backgroundColor: 'var(--bg-1)', borderColor: 'var(--border-color)' }}
              >
                <div className="min-w-0">
                  <div className="fw-semibold">{rf.factor}</div>
                  <div style={{ color: 'var(--fg-3)' }}>{rf.detail}</div>
                </div>
                <Badge variant="subtle" tone={rf.impactPoints >= 20 ? 'danger' : 'warning'} pill>
                  +{rf.impactPoints} pts
                </Badge>
              </div>
            ))}
          </div>
        )}

        <div
          className="p-2 rounded-2 border small d-flex flex-column gap-1"
          style={{ backgroundColor: 'var(--bg-1)', borderColor: 'var(--border-color)' }}
        >
          <div className="fw-semibold d-flex align-items-center gap-1">
            <Sparkles size={13} />
            Recommended Retention Action
          </div>
          <div style={{ color: 'var(--fg-2)' }}>{recommendedAction}</div>
          {activeInterventionSummary && (
            <div className="pt-1 d-flex align-items-center gap-2 flex-wrap">
              <Badge variant="subtle" tone={activeInterventionStatus === 'Retained' ? 'success' : 'primary'} pill>
                {activeInterventionStatus || 'Active Plan'}
              </Badge>
              <span style={{ color: 'var(--fg-2)' }}>{activeInterventionSummary}</span>
            </div>
          )}
        </div>

        {(onScheduleStayInterview || onLogRetentionPlan || onMarkRetained || onViewProfile) && (
          <div className="d-flex flex-wrap gap-2 mt-auto pt-1">
            {onScheduleStayInterview && !activeInterventionSummary && (
              <Button size="xs" tone="primary" onClick={onScheduleStayInterview}>
                <HeartHandshake size={12} className="me-1" />
                Schedule Stay Interview
              </Button>
            )}
            {onLogRetentionPlan && (
              <Button size="xs" variant="outline" tone="secondary" onClick={onLogRetentionPlan}>
                {activeInterventionSummary ? 'Add Follow-Up Action' : 'Custom Retention Plan'}
              </Button>
            )}
            {onMarkRetained && activeInterventionStatus && activeInterventionStatus !== 'Retained' && (
              <Button size="xs" tone="success" onClick={onMarkRetained}>
                <CheckCircle2 size={12} className="me-1" />
                Mark Retained
              </Button>
            )}
            {onViewProfile && (
              <Button size="xs" variant="subtle" tone="secondary" onClick={onViewProfile}>
                <UserSearch size={12} className="me-1" />
                360° View
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

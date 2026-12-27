import React from 'react';
import {
  CheckCircle2,
  ClipboardCheck,
  FileSignature,
  ShieldAlert,
  ShieldCheck,
  Star,
} from 'lucide-react';
import type { ThemeTone } from '../../tokens/tokens';
import { cn } from '../../utils/cn';
import { Avatar } from '../Avatar/Avatar';
import { Badge } from '../Badge/Badge';
import { Button } from '../Button/Button';
import { Progress } from '../Feedback/Feedback';

export interface ScorecardItem {
  id: string;
  roundName: string;
  interviewerName: string;
  technicalScore: number;
  communicationScore: number;
  problemSolvingScore: number;
  overallRating: number;
  recommendation: string;
  notes?: string | null;
}

export interface OfferSummaryItem {
  id: string;
  annualCtc: number;
  baseSalary: number;
  variablePay: number;
  signingBonus: number;
  proposedJoiningDate: string;
  status: string;
  preBoardingProgressPercent: number;
  candidateSignatureName?: string | null;
}

export interface BgvCheckItem {
  id: string;
  checkType: string;
  vendorName: string;
  status: string;
  remarks?: string | null;
}

export interface CandidateEvaluationCardProps {
  candidateName: string;
  roleTitle: string;
  departmentName: string;
  stage: string;
  scorecards?: ScorecardItem[];
  offer?: OfferSummaryItem | null;
  bgvChecks?: BgvCheckItem[];
  onAddScorecard?: () => void;
  onIssueOffer?: () => void;
  onAcceptOffer?: (offerId: string) => void;
  onDeclineOffer?: (offerId: string) => void;
  onInitiateBgv?: () => void;
  onClearBgvCheck?: (checkId: string) => void;
  onFlagBgvCheck?: (checkId: string) => void;
  className?: string;
}

function getToneForStatus(status: string): ThemeTone {
  switch (status) {
    case 'Strong Hire':
    case 'Hire':
    case 'Accepted':
    case 'Cleared':
    case 'Hired':
      return 'success';
    case 'Sent':
    case 'InProgress':
    case 'Interview':
    case 'Offer':
      return 'primary';
    case 'No Hire':
    case 'Declined':
    case 'Flagged':
      return 'danger';
    default:
      return 'warning';
  }
}

export const CandidateEvaluationCard: React.FC<CandidateEvaluationCardProps> = ({
  candidateName,
  roleTitle,
  departmentName,
  stage,
  scorecards = [],
  offer,
  bgvChecks = [],
  onAddScorecard,
  onIssueOffer,
  onAcceptOffer,
  onDeclineOffer,
  onInitiateBgv,
  onClearBgvCheck,
  onFlagBgvCheck,
  className,
}) => {
  const initials =
    candidateName
      .split(/\s+/)
      .filter(Boolean)
      .map((p) => p[0])
      .slice(0, 2)
      .join('')
      .toUpperCase() || 'CN';

  const avgRating =
    scorecards.length > 0
      ? (scorecards.reduce((sum, s) => sum + s.overallRating, 0) / scorecards.length).toFixed(1)
      : null;

  return (
    <div className={cn('card h-100', className)}>
      <div className="card-body d-flex flex-column gap-3">
        <div className="d-flex align-items-start justify-content-between gap-2">
          <div className="d-flex align-items-center gap-2 min-w-0">
            <Avatar initials={initials} alt={candidateName} size="sm" />
            <div className="min-w-0">
              <div className="fw-semibold text-truncate">{candidateName}</div>
              <div className="small text-truncate" style={{ color: 'var(--fg-2)' }}>
                {roleTitle} · {departmentName}
              </div>
            </div>
          </div>
          <div className="d-flex align-items-center gap-2 flex-shrink-0">
            {avgRating && (
              <Badge variant="subtle" tone="info" pill>
                <Star size={11} className="me-1" />
                {avgRating} / 5
              </Badge>
            )}
            <Badge variant="subtle" tone={getToneForStatus(stage)} pill>
              {stage}
            </Badge>
          </div>
        </div>

        {scorecards.length > 0 && (
          <div className="d-flex flex-column gap-2">
            <div className="small fw-semibold d-flex align-items-center gap-1" style={{ color: 'var(--fg-2)' }}>
              <ClipboardCheck size={13} />
              Interview Scorecards ({scorecards.length})
            </div>
            {scorecards.map((sc) => (
              <div
                key={sc.id}
                className="p-2 rounded-2 border small"
                style={{ backgroundColor: 'var(--bg-1)', borderColor: 'var(--border-color)' }}
              >
                <div className="d-flex align-items-center justify-content-between gap-2 mb-1">
                  <span className="fw-semibold">{sc.roundName}</span>
                  <Badge variant="subtle" tone={getToneForStatus(sc.recommendation)} pill>
                    {sc.recommendation}
                  </Badge>
                </div>
                <div className="d-flex flex-wrap gap-3" style={{ color: 'var(--fg-2)' }}>
                  <span>Interviewer: {sc.interviewerName}</span>
                  <span>Tech: {sc.technicalScore}/5</span>
                  <span>Comm: {sc.communicationScore}/5</span>
                  <span>Problem Solving: {sc.problemSolvingScore}/5</span>
                </div>
                {sc.notes && (
                  <div className="mt-1" style={{ color: 'var(--fg-3)' }}>
                    {sc.notes}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {offer && (
          <div
            className="p-3 rounded-2 border d-flex flex-column gap-2 small"
            style={{ backgroundColor: 'var(--bg-1)', borderColor: 'var(--border-color)' }}
          >
            <div className="d-flex align-items-center justify-content-between gap-2">
              <span className="fw-semibold d-inline-flex align-items-center gap-1">
                <FileSignature size={14} />
                CTC Offer Package
              </span>
              <Badge variant="subtle" tone={getToneForStatus(offer.status)} pill>
                {offer.status}
              </Badge>
            </div>
            <div className="row g-2">
              <div className="col-6 sm:col-3">
                <div style={{ color: 'var(--fg-3)' }}>Annual CTC</div>
                <div className="fw-semibold">${offer.annualCtc.toLocaleString()}</div>
              </div>
              <div className="col-6 sm:col-3">
                <div style={{ color: 'var(--fg-3)' }}>Base Pay</div>
                <div className="fw-semibold">${offer.baseSalary.toLocaleString()}</div>
              </div>
              <div className="col-6 sm:col-3">
                <div style={{ color: 'var(--fg-3)' }}>Variable</div>
                <div className="fw-semibold">${offer.variablePay.toLocaleString()}</div>
              </div>
              <div className="col-6 sm:col-3">
                <div style={{ color: 'var(--fg-3)' }}>Signing Bonus</div>
                <div className="fw-semibold">${offer.signingBonus.toLocaleString()}</div>
              </div>
            </div>
            <div className="d-flex align-items-center justify-content-between flex-wrap gap-2">
              <span style={{ color: 'var(--fg-2)' }}>
                Joining: {offer.proposedJoiningDate}
                {offer.candidateSignatureName ? ` · Signed by ${offer.candidateSignatureName}` : ''}
              </span>
              <span style={{ color: 'var(--fg-2)' }}>
                Pre-boarding {offer.preBoardingProgressPercent}%
              </span>
            </div>
            <Progress value={offer.preBoardingProgressPercent} tone="primary" />
            {offer.status === 'Sent' && (onAcceptOffer || onDeclineOffer) && (
              <div className="d-flex gap-2 pt-1">
                {onAcceptOffer && (
                  <Button size="xs" tone="success" onClick={() => onAcceptOffer(offer.id)}>
                    <CheckCircle2 size={12} className="me-1" />
                    Record E-Acceptance
                  </Button>
                )}
                {onDeclineOffer && (
                  <Button size="xs" variant="outline" tone="danger" onClick={() => onDeclineOffer(offer.id)}>
                    Mark Declined
                  </Button>
                )}
              </div>
            )}
          </div>
        )}

        {bgvChecks.length > 0 && (
          <div className="d-flex flex-column gap-2">
            <div className="small fw-semibold d-flex align-items-center gap-1" style={{ color: 'var(--fg-2)' }}>
              <ShieldCheck size={13} />
              Background Verification ({bgvChecks.filter((b) => b.status === 'Cleared').length}/{bgvChecks.length} Cleared)
            </div>
            {bgvChecks.map((check) => (
              <div
                key={check.id}
                className="p-2 rounded-2 border d-flex align-items-center justify-content-between gap-2 small flex-wrap"
                style={{ backgroundColor: 'var(--bg-1)', borderColor: 'var(--border-color)' }}
              >
                <div className="min-w-0">
                  <div className="fw-semibold">{check.checkType}</div>
                  <div style={{ color: 'var(--fg-3)' }}>
                    {check.vendorName}
                    {check.remarks ? ` · ${check.remarks}` : ''}
                  </div>
                </div>
                <div className="d-flex align-items-center gap-2">
                  <Badge variant="subtle" tone={getToneForStatus(check.status)} pill>
                    {check.status}
                  </Badge>
                  {check.status !== 'Cleared' && onClearBgvCheck && (
                    <Button size="xs" variant="outline" tone="success" onClick={() => onClearBgvCheck(check.id)}>
                      Clear
                    </Button>
                  )}
                  {check.status !== 'Flagged' && check.status !== 'Cleared' && onFlagBgvCheck && (
                    <Button size="xs" variant="subtle" tone="danger" onClick={() => onFlagBgvCheck(check.id)}>
                      <ShieldAlert size={11} />
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {(onAddScorecard || onIssueOffer || onInitiateBgv) && (
          <div className="d-flex flex-wrap gap-2 mt-auto pt-1">
            {onAddScorecard && (
              <Button size="xs" variant="outline" tone="primary" onClick={onAddScorecard}>
                Add Scorecard
              </Button>
            )}
            {onIssueOffer && (
              <Button size="xs" variant="outline" tone="secondary" onClick={onIssueOffer}>
                {offer ? 'Update CTC Offer' : 'Create CTC Offer'}
              </Button>
            )}
            {onInitiateBgv && bgvChecks.length === 0 && (
              <Button size="xs" variant="subtle" tone="info" onClick={onInitiateBgv}>
                Initiate BGV
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

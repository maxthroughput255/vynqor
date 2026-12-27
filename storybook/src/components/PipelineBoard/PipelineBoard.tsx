import React from 'react';
import { cn } from '../../utils/cn';
import type { ThemeTone } from '../../tokens/tokens';
import { Avatar } from '../Avatar/Avatar';
import { Badge } from '../Badge/Badge';
import { Button } from '../Button/Button';
import { EmptyState } from '../Feedback/EmptyAndSkeleton';

export type PipelineStageKey = 'Applied' | 'Screening' | 'Interview' | 'Offer' | 'Hired';

export interface PipelineCandidateCard {
  id: string;
  fullName: string;
  email: string;
  requisitionTitle: string;
  departmentName: string;
  stage: PipelineStageKey | 'Declined';
  rating: number;
  hasResume?: boolean;
  resumeFileName?: string | null;
  convertedEmployeeId?: string | null;
  notes?: string | null;
}

export interface PipelineBoardProps {
  candidates: PipelineCandidateCard[];
  onMoveStage: (candidateId: string, stage: PipelineStageKey | 'Declined') => void;
  onConvertToEmployee?: (candidate: PipelineCandidateCard) => void;
  onDownloadResume?: (candidate: PipelineCandidateCard) => void;
  onGenerateOffer?: (candidate: PipelineCandidateCard) => void;
  canManage?: boolean;
  className?: string;
}

const STAGES: Array<{ key: PipelineStageKey; label: string; tone: ThemeTone }> = [
  { key: 'Applied', label: 'Applied', tone: 'secondary' },
  { key: 'Screening', label: 'Screening', tone: 'info' },
  { key: 'Interview', label: 'Interview', tone: 'primary' },
  { key: 'Offer', label: 'Offer', tone: 'warning' },
  { key: 'Hired', label: 'Hired', tone: 'success' },
];

export const PipelineBoard: React.FC<PipelineBoardProps> = ({
  candidates,
  onMoveStage,
  onConvertToEmployee,
  onDownloadResume,
  onGenerateOffer,
  canManage = true,
  className,
}) => {
  return (
    <div className={cn('row g-3 align-items-stretch', className)}>
      {STAGES.map((stage, stageIdx) => {
        const items = candidates.filter((c) => c.stage === stage.key);
        const nextStage = STAGES[stageIdx + 1]?.key;
        const prevStage = STAGES[stageIdx - 1]?.key;

        return (
          <div key={stage.key} className="col-12 md:col-6 xl:col">
            <div
              className="p-2 rounded-3 h-100 d-flex flex-column gap-2"
              style={{
                backgroundColor: 'var(--bg-2)',
                border: '1px solid var(--border-color)',
                minHeight: '20rem',
              }}
            >
              <div
                className="d-flex align-items-center justify-content-between px-2 py-1 rounded-2"
                style={{ backgroundColor: 'var(--bg-1)', border: '1px solid var(--border-color)' }}
              >
                <span className="fw-bold small">{stage.label}</span>
                <Badge variant="subtle" tone={stage.tone} pill>
                  {items.length}
                </Badge>
              </div>

              {items.length === 0 ? (
                <div className="flex-grow-1 d-flex align-items-center justify-content-center p-2">
                  <EmptyState title="Empty stage" description="Move candidates here as they progress." />
                </div>
              ) : (
                <div className="d-flex flex-column gap-2">
                  {items.map((cand) => {
                    const initials = cand.fullName
                      .split(' ')
                      .map((p) => p[0])
                      .slice(0, 2)
                      .join('')
                      .toUpperCase();

                    return (
                      <div
                        key={cand.id}
                        className="p-2 rounded-2 d-flex flex-column gap-2"
                        style={{
                          backgroundColor: 'var(--bg-1)',
                          border: '1px solid var(--border-color)',
                        }}
                      >
                        <div className="d-flex align-items-start justify-content-between gap-2">
                          <div className="d-flex align-items-center gap-2 min-w-0">
                            <Avatar size="xs" initials={initials || 'C'} tone={stage.tone} />
                            <div className="min-w-0">
                              <div className="fw-semibold small text-truncate">{cand.fullName}</div>
                              <div className="text-truncate" style={{ fontSize: '0.75rem', color: 'var(--fg-3)' }}>
                                {cand.requisitionTitle}
                              </div>
                            </div>
                          </div>
                          <Badge variant="subtle" tone="primary" pill>
                            ★ {cand.rating}/5
                          </Badge>
                        </div>

                        <div className="d-flex flex-wrap gap-1 align-items-center">
                          <Badge variant="subtle" tone="secondary" pill>
                            {cand.departmentName}
                          </Badge>
                          {cand.hasResume && onDownloadResume && (
                            <Button
                              size="xs"
                              variant="subtle"
                              tone="info"
                              onClick={() => onDownloadResume(cand)}
                            >
                              Resume
                            </Button>
                          )}
                        </div>

                        {cand.notes && (
                          <div className="small text-truncate" style={{ color: 'var(--fg-2)' }} title={cand.notes}>
                            {cand.notes}
                          </div>
                        )}

                        {canManage && (
                          <div className="d-flex flex-wrap gap-1 pt-1">
                            {prevStage && !cand.convertedEmployeeId && (
                              <Button
                                size="xs"
                                variant="subtle"
                                tone="secondary"
                                onClick={() => onMoveStage(cand.id, prevStage)}
                              >
                                ←
                              </Button>
                            )}
                            {nextStage && (
                              <Button
                                size="xs"
                                variant="outline"
                                tone="primary"
                                onClick={() => onMoveStage(cand.id, nextStage)}
                              >
                                Advance →
                              </Button>
                            )}
                            {(stage.key === 'Offer' || stage.key === 'Hired') && onGenerateOffer && (
                              <Button
                                size="xs"
                                variant="outline"
                                tone="primary"
                                onClick={() => onGenerateOffer(cand)}
                              >
                                Offer Letter
                              </Button>
                            )}
                            {stage.key === 'Hired' && !cand.convertedEmployeeId && onConvertToEmployee && (
                              <Button
                                size="xs"
                                tone="success"
                                onClick={() => onConvertToEmployee(cand)}
                              >
                                Convert to Employee
                              </Button>
                            )}
                            {cand.convertedEmployeeId && (
                              <Badge variant="subtle" tone="success" pill dot>
                                Onboarded
                              </Badge>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};

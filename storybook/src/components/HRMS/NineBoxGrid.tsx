import React from 'react';
import { ShieldAlert, Sparkles, UserCheck } from 'lucide-react';
import type { ThemeTone } from '../../tokens/tokens';
import { cn } from '../../utils/cn';
import { Badge } from '../Badge/Badge';

export interface NineBoxTalentItem {
  id: string;
  employeeId: string;
  employeeName: string;
  employeeCode: string;
  currentRole: string;
  targetRoleTitle: string;
  departmentName: string;
  performanceTier: 1 | 2 | 3; // 1=Developing, 2=Strong, 3=Exceeds
  potentialTier: 1 | 2 | 3; // 1=Emerging, 2=Moderate, 3=High
  readinessHorizon: string;
  retentionRisk: string;
  backupEmployeeName?: string | null;
}

export interface NineBoxGridProps {
  items: NineBoxTalentItem[];
  onSelectTalent?: (item: NineBoxTalentItem) => void;
  title?: string;
  subtitle?: string;
  className?: string;
}

interface BoxMeta {
  perf: 1 | 2 | 3;
  pot: 1 | 2 | 3;
  label: string;
  tone: ThemeTone;
  hint: string;
}

const NINE_BOX_CELLS: readonly BoxMeta[] = [
  // Top row: Potential = 3 (High)
  { perf: 1, pot: 3, label: 'Enigma / Rough Diamond', tone: 'warning', hint: 'High potential, coach on execution' },
  { perf: 2, pot: 3, label: 'Growth Leader', tone: 'info', hint: 'Expand strategic scope & mentoring' },
  { perf: 3, pot: 3, label: 'Consistent Star', tone: 'success', hint: 'Prime executive & critical role successor' },
  // Middle row: Potential = 2 (Moderate)
  { perf: 1, pot: 2, label: 'Growth Watch', tone: 'secondary', hint: 'Clarify role expectations & skills plan' },
  { perf: 2, pot: 2, label: 'Core Contributor', tone: 'primary', hint: 'Reliable backbone, steady progression' },
  { perf: 3, pot: 2, label: 'High Impact Performer', tone: 'success', hint: 'Ready for broader domain leadership' },
  // Bottom row: Potential = 1 (Emerging)
  { perf: 1, pot: 1, label: 'Realignment Needed', tone: 'danger', hint: 'Targeted PIP or role transition' },
  { perf: 2, pot: 1, label: 'Trusted Specialist', tone: 'secondary', hint: 'Deep technical craft & mastery' },
  { perf: 3, pot: 1, label: 'Subject Matter Pillar', tone: 'info', hint: 'Recognize & retain critical expertise' },
];

export const NineBoxGrid: React.FC<NineBoxGridProps> = ({
  items,
  onSelectTalent,
  title = '9-Box Succession & Talent Calibration Grid',
  subtitle = 'Maps workforce performance against leadership potential to secure critical role pipelines',
  className,
}) => {
  return (
    <div className={cn('card', className)}>
      <div className="card-header d-flex flex-wrap justify-content-between align-items-center gap-2">
        <div>
          <div className="fw-bold d-inline-flex align-items-center gap-2">
            <Sparkles size={16} strokeWidth={1.85} style={{ color: 'var(--primary-500)' }} />
            <span>{title}</span>
          </div>
          <div className="small" style={{ color: 'var(--fg-3)' }}>
            {subtitle}
          </div>
        </div>
        <div className="d-flex align-items-center gap-2 small flex-wrap">
          <Badge variant="subtle" tone="success" pill>
            {items.filter((i) => i.readinessHorizon === 'Ready Now').length} Ready Now
          </Badge>
          <Badge variant="subtle" tone="danger" pill>
            {items.filter((i) => i.retentionRisk === 'High').length} High Retention Risk
          </Badge>
        </div>
      </div>

      <div className="card-body">
        <div className="row g-3">
          {NINE_BOX_CELLS.map((cell) => {
            const boxItems = items.filter(
              (item) => item.performanceTier === cell.perf && item.potentialTier === cell.pot
            );
            return (
              <div key={`${cell.pot}-${cell.perf}`} className="col-12 md:col-4">
                <div
                  className="rounded-3 border p-3 h-100 d-flex flex-column gap-2"
                  style={{
                    backgroundColor: 'var(--bg-1)',
                    borderColor: 'var(--border-color)',
                    minHeight: '11rem',
                  }}
                >
                  <div className="d-flex align-items-start justify-content-between gap-2">
                    <div>
                      <div className="small fw-bold">{cell.label}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--fg-3)' }}>
                        {cell.hint}
                      </div>
                    </div>
                    <Badge variant="subtle" tone={cell.tone} pill>
                      {boxItems.length}
                    </Badge>
                  </div>

                  <div className="d-flex flex-column gap-2 mt-1">
                    {boxItems.length === 0 ? (
                      <div
                        className="small fst-italic py-2"
                        style={{ color: 'var(--fg-4)' }}
                      >
                        No calibrated talent in this tier
                      </div>
                    ) : (
                      boxItems.map((talent) => (
                        <button
                          key={talent.id}
                          type="button"
                          onClick={onSelectTalent ? () => onSelectTalent(talent) : undefined}
                          disabled={!onSelectTalent}
                          className="w-100 text-start p-2 rounded-2 border d-flex flex-column gap-1"
                          style={{
                            backgroundColor: 'var(--bg-body)',
                            borderColor: 'var(--border-color)',
                            cursor: onSelectTalent ? 'pointer' : 'default',
                          }}
                        >
                          <div className="d-flex align-items-center justify-content-between gap-2 w-100">
                            <span className="fw-semibold small text-truncate">
                              {talent.employeeName}
                            </span>
                            <div className="d-flex align-items-center gap-1 flex-shrink-0">
                              {talent.retentionRisk === 'High' && (
                                <Badge variant="subtle" tone="danger" pill>
                                  <ShieldAlert size={11} className="me-1" />
                                  Risk
                                </Badge>
                              )}
                              <Badge
                                variant="subtle"
                                tone={talent.readinessHorizon === 'Ready Now' ? 'success' : 'info'}
                                pill
                              >
                                {talent.readinessHorizon}
                              </Badge>
                            </div>
                          </div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--fg-2)' }}>
                            {talent.currentRole} {'->'} <strong>{talent.targetRoleTitle}</strong>
                          </div>
                          {talent.backupEmployeeName && (
                            <div
                              className="d-inline-flex align-items-center gap-1"
                              style={{ fontSize: '0.75rem', color: 'var(--fg-3)' }}
                            >
                              <UserCheck size={11} />
                              <span>Backup: {talent.backupEmployeeName}</span>
                            </div>
                          )}
                        </button>
                      ))
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

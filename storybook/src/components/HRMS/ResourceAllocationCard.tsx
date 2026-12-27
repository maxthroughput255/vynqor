import React from 'react';
import { Briefcase, Plus, X } from 'lucide-react';
import { cn } from '../../utils/cn';
import type { ThemeTone } from '../../tokens/tokens';
import { Avatar } from '../Avatar/Avatar';
import { Badge } from '../Badge/Badge';
import { Button } from '../Button/Button';
import { Progress } from '../Feedback/Feedback';

export interface ResourceProjectAssignment {
  id: string;
  projectCode: string;
  projectName: string;
  roleOnProject: string;
  allocationPercent: number;
  billableType: string;
  endDate?: string | null;
}

export interface ResourceSkillChip {
  name: string;
  proficiency: string;
  isVerified?: boolean;
}

export interface ResourceAllocationCardProps {
  employeeName: string;
  employeeCode: string;
  roleTitle: string;
  departmentName: string;
  location?: string;
  avatarUrl?: string | null;
  allocatedPercent: number;
  availablePercent: number;
  assignments: ResourceProjectAssignment[];
  skills?: ResourceSkillChip[];
  matchPercent?: number;
  onAssignProject?: () => void;
  onReleaseAssignment?: (assignmentId: string) => void;
  className?: string;
}

export const ResourceAllocationCard: React.FC<ResourceAllocationCardProps> = ({
  employeeName,
  employeeCode,
  roleTitle,
  departmentName,
  location,
  avatarUrl,
  allocatedPercent,
  availablePercent,
  assignments,
  skills,
  matchPercent,
  onAssignProject,
  onReleaseAssignment,
  className,
}) => {
  const initials =
    employeeName
      .split(/\s+/)
      .filter(Boolean)
      .map((p) => p[0])
      .slice(0, 2)
      .join('')
      .toUpperCase() || 'TM';

  const statusMeta: { label: string; tone: ThemeTone } =
    allocatedPercent > 100
      ? { label: `Over-Allocated (${allocatedPercent}%)`, tone: 'danger' }
      : allocatedPercent === 0
        ? { label: 'Available Bench (100%)', tone: 'success' }
        : availablePercent > 0
          ? { label: `${availablePercent}% Capacity Free`, tone: 'info' }
          : { label: 'Fully Allocated', tone: 'primary' };

  const barTone: ThemeTone =
    allocatedPercent > 100
      ? 'danger'
      : allocatedPercent === 0
        ? 'secondary'
        : allocatedPercent >= 80
          ? 'primary'
          : 'info';

  return (
    <div
      className={cn('card h-100 p-3 d-flex flex-column justify-content-between gap-3', className)}
      style={{ backgroundColor: 'var(--bg-body)', borderColor: 'var(--border-color)' }}
    >
      <div className="d-flex flex-column gap-3">
        <div className="d-flex flex-wrap align-items-start justify-content-between gap-2">
          <div className="d-flex align-items-center gap-2 min-w-0">
            <Avatar
              size="md"
              src={avatarUrl ?? undefined}
              alt={employeeName}
              initials={initials}
              tone="primary"
            />
            <div className="min-w-0 lh-sm">
              <div className="fw-semibold text-truncate">{employeeName}</div>
              <div className="small text-truncate" style={{ color: 'var(--fg-3)' }}>
                {employeeCode} · {roleTitle}
              </div>
              <div className="small text-truncate" style={{ color: 'var(--fg-3)' }}>
                {departmentName}
                {location ? ` · ${location}` : ''}
              </div>
            </div>
          </div>

          <div className="d-flex align-items-center gap-1 flex-wrap">
            {matchPercent != null && (
              <Badge
                variant="subtle"
                tone={matchPercent >= 80 ? 'success' : matchPercent >= 50 ? 'info' : 'secondary'}
                pill
              >
                {matchPercent}% Skill Match
              </Badge>
            )}
            <Badge variant="subtle" tone={statusMeta.tone} pill dot>
              {statusMeta.label}
            </Badge>
          </div>
        </div>

        {skills && skills.length > 0 && (
          <div className="d-flex flex-wrap gap-1">
            {skills.slice(0, 5).map((skill) => (
              <Badge
                key={skill.name}
                variant="subtle"
                tone={skill.isVerified ? 'primary' : 'secondary'}
              >
                {skill.name} · {skill.proficiency}
              </Badge>
            ))}
          </div>
        )}

        <div className="d-flex flex-column gap-1">
          <div className="d-flex align-items-center justify-content-between small">
            <span style={{ color: 'var(--fg-2)' }}>Utilization Load</span>
            <span className="fw-semibold">
              {allocatedPercent}% allocated · {availablePercent}% free
            </span>
          </div>
          <Progress
            value={Math.min(100, Math.max(0, allocatedPercent))}
            tone={barTone}
            height="0.5rem"
            ariaLabel={`${employeeName} utilization ${allocatedPercent}%`}
          />
        </div>

        <div className="d-flex flex-column gap-2">
          {assignments.length === 0 ? (
            <div
              className="p-2 rounded-2 small d-flex align-items-center gap-2"
              style={{
                backgroundColor: 'var(--bg-1)',
                border: '1px dashed var(--border-color)',
                color: 'var(--fg-3)',
              }}
            >
              <Briefcase size={14} strokeWidth={1.75} />
              <span>Ready in resource bench pool for project assignment</span>
            </div>
          ) : (
            assignments.map((item) => (
              <div
                key={item.id}
                className="p-2 rounded-2 d-flex align-items-center justify-content-between gap-2"
                style={{
                  backgroundColor: 'var(--bg-1)',
                  border: '1px solid var(--border-color)',
                }}
              >
                <div className="min-w-0 lh-sm">
                  <div className="small fw-semibold text-truncate">
                    {item.projectCode} · {item.projectName}
                  </div>
                  <div className="small text-truncate" style={{ color: 'var(--fg-3)' }}>
                    {item.roleOnProject} · {item.billableType}
                    {item.endDate ? ` · thru ${item.endDate.slice(0, 10)}` : ''}
                  </div>
                </div>

                <div className="d-flex align-items-center gap-1 flex-shrink-0">
                  <Badge variant="subtle" tone="primary" pill>
                    {item.allocationPercent}%
                  </Badge>
                  {onReleaseAssignment && (
                    <Button
                      size="xs"
                      variant="subtle"
                      tone="danger"
                      aria-label={`Release ${item.projectName}`}
                      onClick={() => onReleaseAssignment(item.id)}
                    >
                      <X size={12} />
                    </Button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {onAssignProject && (
        <div
          className="d-flex justify-content-end pt-2"
          style={{ borderTop: '1px solid var(--border-color)' }}
        >
          <Button
            size="xs"
            variant={availablePercent > 0 ? 'outline' : 'subtle'}
            tone="primary"
            disabled={availablePercent <= 0}
            onClick={onAssignProject}
          >
            <Plus size={13} className="me-1" />
            {availablePercent > 0 ? 'Allocate to Project' : 'At Full Capacity'}
          </Button>
        </div>
      )}
    </div>
  );
};

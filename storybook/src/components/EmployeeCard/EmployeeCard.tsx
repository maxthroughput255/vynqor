import React from 'react';
import type { ThemeTone } from '../../tokens/tokens';
import { cn } from '../../utils/cn';
import { Avatar, type AvatarStatus } from '../Avatar/Avatar';
import { Badge } from '../Badge/Badge';
import { Button } from '../Button/Button';
import { Chip } from '../Chip/Chip';

export interface EmployeeCardProps {
  /** Employee full name */
  name: string;
  /** Job title / role */
  role: string;
  /** Department name */
  department: string;
  /** Employee code (e.g. "EMP-1042") */
  employeeId?: string;
  /** Work email */
  email?: string;
  /** Office or remote location */
  location?: string;
  /** Reporting manager name */
  manager?: string;
  /** Avatar image URL or fallback initials */
  avatarSrc?: string;
  initials?: string;
  status?: AvatarStatus;
  /** Highlight department badge tone */
  departmentTone?: ThemeTone;
  /** Optional skill or shift tags */
  tags?: string[];
  /** Quick action handlers */
  onViewProfile?: () => void;
  onMessage?: () => void;
  className?: string;
}

export const EmployeeCard: React.FC<EmployeeCardProps> = ({
  name,
  role,
  department,
  employeeId,
  email,
  location,
  manager,
  avatarSrc,
  initials,
  status = 'online',
  departmentTone = 'primary',
  tags,
  onViewProfile,
  onMessage,
  className,
}) => {
  const computedInitials =
    initials ??
    name
      .split(' ')
      .map((p) => p[0])
      .slice(0, 2)
      .join('')
      .toUpperCase();

  return (
    <div className={cn('card h-100', className)}>
      <div className="card-body d-flex flex-column gap-3">
        <div className="d-flex align-items-start gap-3">
          <Avatar
            src={avatarSrc}
            initials={computedInitials}
            alt={name}
            size="lg"
            tone="primary"
            status={status}
          />
          <div className="flex-grow-1 min-w-0">
            <div className="d-flex align-items-center justify-content-between gap-2 flex-wrap">
              <h6 className="fw-bold mb-0 text-truncate">{name}</h6>
              {employeeId && (
                <span className="small fw-semibold" style={{ color: 'var(--fg-3)' }}>
                  {employeeId}
                </span>
              )}
            </div>
            <div className="small fw-medium" style={{ color: 'var(--fg-2)' }}>
              {role}
            </div>
            <div className="mt-1">
              <Badge variant="subtle" tone={departmentTone} pill>
                {department}
              </Badge>
            </div>
          </div>
        </div>

        {(location || manager || email) && (
          <div
            className="d-flex flex-column gap-1 pt-2 small"
            style={{
              borderTop: '1px solid var(--border-subtle)',
              color: 'var(--fg-2)',
            }}
          >
            {email && (
              <div className="text-truncate">
                <span style={{ color: 'var(--fg-3)' }}>Email: </span>
                {email}
              </div>
            )}
            {location && (
              <div>
                <span style={{ color: 'var(--fg-3)' }}>Location: </span>
                {location}
              </div>
            )}
            {manager && (
              <div>
                <span style={{ color: 'var(--fg-3)' }}>Reports to: </span>
                {manager}
              </div>
            )}
          </div>
        )}

        {tags && tags.length > 0 && (
          <div className="d-flex flex-wrap gap-1">
            {tags.map((tag) => (
              <Chip key={tag} tone="secondary">
                {tag}
              </Chip>
            ))}
          </div>
        )}

        {(onViewProfile || onMessage) && (
          <div className="d-flex gap-2 mt-auto pt-1">
            {onViewProfile && (
              <Button size="sm" variant="solid" tone="primary" onClick={onViewProfile}>
                View Profile
              </Button>
            )}
            {onMessage && (
              <Button size="sm" variant="outline" tone="secondary" onClick={onMessage}>
                Message
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

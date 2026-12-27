import React from 'react';
import { LogOut } from 'lucide-react';
import { cn } from '../../utils/cn';
import { Avatar, type AvatarStatus } from '../Avatar/Avatar';
import { Badge } from '../Badge/Badge';

export interface UserProfileCardProps {
  /** Logged-in user's full display name */
  displayName: string;
  /** Role label shown prominently */
  roleName: string;
  /** Optional email or secondary metadata line */
  subtitle?: string;
  /** Optional employee badge/code */
  badgeText?: string;
  /** Optional avatar image URL */
  avatarUrl?: string | null;
  /** Presence indicator */
  status?: AvatarStatus;
  /** Match dark-ink sidebar or surface theme */
  surface?: 'ink' | 'auto';
  /** Opens full account/profile drawer or view */
  onOpenProfile?: () => void;
  /** Signs out the current user */
  onSignOut?: () => void;
  className?: string;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export const UserProfileCard: React.FC<UserProfileCardProps> = ({
  displayName,
  roleName,
  subtitle,
  badgeText,
  avatarUrl,
  status = 'online',
  surface = 'ink',
  onOpenProfile,
  onSignOut,
  className,
}) => {
  const isInk = surface === 'ink';
  const initials = getInitials(displayName);

  const cardContent = (
    <div className="d-flex align-items-center gap-2 min-w-0 flex-grow-1">
      <Avatar
        size="md"
        src={avatarUrl ?? undefined}
        alt={displayName}
        initials={initials}
        tone="secondary"
        status={status}
        className="flex-shrink-0"
      />
      <div className="min-w-0 flex-grow-1 lh-sm">
        <div
          className="fw-semibold text-truncate"
          style={{
            fontSize: '0.875rem',
            color: isInk ? '#FFFFFF' : 'var(--fg-body)',
          }}
        >
          {displayName}
        </div>
        <div className="d-flex align-items-center gap-1 flex-wrap mt-1">
          <Badge variant="subtle" tone="info" pill>
            {roleName}
          </Badge>
          {badgeText && (
            <span
              className="text-truncate"
              style={{
                fontSize: '0.75rem',
                color: isInk ? '#BBE1FA' : 'var(--fg-3)',
              }}
            >
              {badgeText}
            </span>
          )}
        </div>
        {subtitle && (
          <div
            className="text-truncate mt-1"
            style={{
              fontSize: '0.75rem',
              color: isInk ? 'rgba(235, 246, 253, 0.72)' : 'var(--fg-3)',
            }}
          >
            {subtitle}
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div
      className={cn(
        'd-flex align-items-center justify-content-between gap-2 rounded-3 p-2',
        className
      )}
      style={{
        backgroundColor: isInk ? 'rgba(255, 255, 255, 0.06)' : 'var(--bg-2)',
        border: isInk
          ? '1px solid rgba(187, 225, 250, 0.16)'
          : '1px solid var(--border-color)',
      }}
    >
      {onOpenProfile ? (
        <button
          type="button"
          onClick={onOpenProfile}
          className="btn btn-link p-0 border-0 text-start text-decoration-none d-flex align-items-center min-w-0 flex-grow-1"
          title="View account & profile details"
          style={{ color: 'inherit' }}
        >
          {cardContent}
        </button>
      ) : (
        cardContent
      )}

      {onSignOut && (
        <button
          type="button"
          onClick={onSignOut}
          aria-label="Sign out"
          title="Sign out"
          className="btn btn-sm d-inline-flex align-items-center justify-content-center flex-shrink-0 p-1 rounded-2"
          style={{
            width: '2rem',
            height: '2rem',
            color: isInk ? '#EBF6FD' : 'var(--fg-2)',
            backgroundColor: isInk ? 'rgba(255, 255, 255, 0.08)' : 'var(--bg-body)',
            border: isInk
              ? '1px solid rgba(187, 225, 250, 0.22)'
              : '1px solid var(--border-color)',
          }}
        >
          <LogOut size={15} strokeWidth={1.75} aria-hidden="true" />
        </button>
      )}
    </div>
  );
};

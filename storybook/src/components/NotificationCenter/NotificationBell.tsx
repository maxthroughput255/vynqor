import React from 'react';
import { Bell } from 'lucide-react';
import { cn } from '../../utils/cn';

export interface NotificationBellProps {
  unreadCount: number;
  hasUrgent?: boolean;
  surface?: 'navbar-dark' | 'auto';
  onClick: () => void;
  label?: string;
  className?: string;
}

export const NotificationBell: React.FC<NotificationBellProps> = ({
  unreadCount,
  hasUrgent = false,
  surface = 'navbar-dark',
  onClick,
  label = 'Open notifications',
  className,
}) => {
  const isNavbarDark = surface === 'navbar-dark';
  const badgeLabel = unreadCount > 99 ? '99+' : String(unreadCount);

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`${label}${unreadCount > 0 ? ` (${unreadCount} unread)` : ''}`}
      className={cn(
        'btn btn-sm position-relative d-inline-flex align-items-center justify-content-center',
        className
      )}
      style={{
        minWidth: '2.25rem',
        height: '2.125rem',
        padding: '0 0.5rem',
        color: isNavbarDark ? '#FFFFFF' : 'var(--fg-1)',
        backgroundColor: isNavbarDark ? 'rgba(255, 255, 255, 0.12)' : 'var(--bg-2)',
        border: isNavbarDark
          ? '1px solid rgba(255, 255, 255, 0.24)'
          : '1px solid var(--border-color)',
      }}
    >
      <Bell size={16} strokeWidth={1.75} aria-hidden="true" />

      {unreadCount > 0 && (
        <span
          className="position-absolute badge rounded-pill"
          style={{
            top: '-0.3rem',
            right: '-0.3rem',
            fontSize: '0.6875rem',
            lineHeight: 1.15,
            padding: '0.18rem 0.4rem',
            backgroundColor: hasUrgent ? 'var(--danger-color, #dc3545)' : 'var(--info-color, #0ea5e9)',
            color: '#FFFFFF',
            border: '2px solid var(--ds-primary, #0F4C75)',
          }}
        >
          {badgeLabel}
        </span>
      )}
    </button>
  );
};

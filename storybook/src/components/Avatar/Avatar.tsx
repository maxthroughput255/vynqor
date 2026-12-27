import React from 'react';
import type { ThemeTone } from '../../tokens/tokens';
import { cn } from '../../utils/cn';

export type AvatarSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';
export type AvatarStatus = 'online' | 'offline' | 'busy' | 'away';

export interface AvatarProps extends React.HTMLAttributes<HTMLSpanElement> {
  /** Image source URL */
  src?: string;
  /** Accessible alternative text */
  alt?: string;
  /** Fallback initials when no image is provided */
  initials?: string;
  /** Bootstrap 6 avatar size */
  size?: AvatarSize;
  /** Semantic color theme */
  tone?: ThemeTone;
  /** Uses subtle tinted background instead of solid fill */
  subtle?: boolean;
  /** Optional presence indicator */
  status?: AvatarStatus;
}

export const Avatar: React.FC<AvatarProps> = ({
  src,
  alt = '',
  initials,
  size = 'md',
  tone = 'primary',
  subtle = false,
  status,
  className,
  ...props
}) => {
  return (
    <span
      className={cn(
        'avatar',
        `theme-${tone}`,
        size !== 'md' && `avatar-${size}`,
        subtle && 'avatar-subtle',
        className
      )}
      {...props}
    >
      {src ? (
        <img src={src} alt={alt} className="avatar-img" />
      ) : (
        <span aria-label={alt || initials}>{initials}</span>
      )}
      {status && (
        <span
          className={cn('avatar-status', `status-${status}`)}
          title={status}
          aria-label={`Status: ${status}`}
        />
      )}
    </span>
  );
};

export interface AvatarStackProps extends React.HTMLAttributes<HTMLDivElement> {
  size?: AvatarSize;
}

export const AvatarStack: React.FC<AvatarStackProps> = ({
  size = 'md',
  className,
  children,
  ...props
}) => {
  return (
    <div
      className={cn(
        'avatar-stack',
        size !== 'md' && `avatar-stack-${size}`,
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
};

import React from 'react';
import type { ThemeTone } from '../../tokens/tokens';
import { cn } from '../../utils/cn';

export type BadgeVariant = 'solid' | 'subtle' | 'outline';
export type BadgeSize = 'md' | 'lg';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  /** Bootstrap 6 badge style variant */
  variant?: BadgeVariant;
  /** Semantic color theme */
  tone?: ThemeTone;
  /** Badge size */
  size?: BadgeSize;
  /** Rounded pill shape */
  pill?: boolean;
  /** Displays a small status indicator dot */
  dot?: boolean;
}

export const Badge: React.FC<BadgeProps> = ({
  variant = 'solid',
  tone = 'primary',
  size = 'md',
  pill = false,
  dot = false,
  className,
  children,
  ...props
}) => {
  return (
    <span
      className={cn(
        'badge',
        `theme-${tone}`,
        variant !== 'solid' && `badge-${variant}`,
        size === 'lg' && 'badge-lg',
        pill && 'rounded-pill',
        className
      )}
      {...props}
    >
      {dot && (
        <span
          aria-hidden="true"
          style={{
            width: '0.45em',
            height: '0.45em',
            borderRadius: '50%',
            backgroundColor: 'currentColor',
            display: 'inline-block',
          }}
        />
      )}
      {children}
    </span>
  );
};

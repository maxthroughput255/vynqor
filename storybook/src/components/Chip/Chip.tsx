import React from 'react';
import { X } from 'lucide-react';
import type { ThemeTone } from '../../tokens/tokens';
import { cn } from '../../utils/cn';

export interface ChipProps extends React.HTMLAttributes<HTMLSpanElement> {
  /** Semantic color theme */
  tone?: ThemeTone;
  /** Selected / active state */
  active?: boolean;
  /** Disabled state */
  disabled?: boolean;
  /** Leading icon node */
  icon?: React.ReactNode;
  /** Optional leading avatar image URL */
  avatarSrc?: string;
  /** Optional avatar alt text */
  avatarAlt?: string;
  /** Renders a dismiss button on the trailing edge */
  dismissible?: boolean;
  /** Callback invoked when dismiss button is clicked */
  onDismiss?: () => void;
  /** Optional click handler when chip acts as a filter/toggle */
  onClick?: () => void;
}

export const Chip: React.FC<ChipProps> = ({
  tone = 'primary',
  active = false,
  disabled = false,
  icon,
  avatarSrc,
  avatarAlt = '',
  dismissible = false,
  onDismiss,
  onClick,
  className,
  children,
  ...props
}) => {
  const isInteractive = Boolean(onClick);

  return (
    <span
      role={isInteractive ? 'button' : undefined}
      tabIndex={isInteractive && !disabled ? 0 : undefined}
      aria-pressed={isInteractive ? active : undefined}
      aria-disabled={disabled || undefined}
      onClick={!disabled ? onClick : undefined}
      onKeyDown={
        isInteractive && !disabled
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onClick?.();
              }
            }
          : undefined
      }
      className={cn(
        'chip',
        `theme-${tone}`,
        active && 'active',
        disabled && 'disabled',
        className
      )}
      {...props}
    >
      {avatarSrc && <img src={avatarSrc} alt={avatarAlt} className="chip-img" />}
      {!avatarSrc && icon && <span className="chip-icon">{icon}</span>}
      <span>{children}</span>
      {dismissible && (
        <button
          type="button"
          className="chip-dismiss"
          aria-label="Remove"
          disabled={disabled}
          onClick={(e) => {
            e.stopPropagation();
            onDismiss?.();
          }}
        >
          <X size={13} strokeWidth={2} aria-hidden="true" />
        </button>
      )}
    </span>
  );
};

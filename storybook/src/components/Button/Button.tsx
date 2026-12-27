import React from 'react';
import type { ThemeTone } from '../../tokens/tokens';
import { cn } from '../../utils/cn';

export type ButtonVariant = 'solid' | 'outline' | 'subtle' | 'text' | 'link';
export type ButtonSize = 'xs' | 'sm' | 'md' | 'lg';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /** Bootstrap 6 visual button style */
  variant?: ButtonVariant;
  /** Semantic color theme from the design system */
  tone?: ThemeTone;
  /** Button size scale */
  size?: ButtonSize;
  /** Adds Bootstrap 6 subtle gradient & tactile shadow depth */
  styled?: boolean;
  /** Square icon-only button (.btn-icon) */
  iconOnly?: boolean;
  /** Marks button in pressed/active state */
  active?: boolean;
  /** Displays an inline spinner and disables interaction */
  loading?: boolean;
  /** Optional leading icon */
  leftIcon?: React.ReactNode;
  /** Optional trailing icon */
  rightIcon?: React.ReactNode;
}

export const Button: React.FC<ButtonProps> = ({
  variant = 'solid',
  tone = 'primary',
  size = 'md',
  styled = false,
  iconOnly = false,
  active = false,
  loading = false,
  leftIcon,
  rightIcon,
  disabled,
  className,
  children,
  type = 'button',
  ...props
}) => {
  const variantClass = variant === 'link' ? 'btn-link' : `btn-${variant}`;
  const sizeClass = size !== 'md' ? `btn-${size}` : undefined;

  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(
        variantClass,
        `theme-${tone}`,
        sizeClass,
        styled && 'btn-styled',
        iconOnly && 'btn-icon',
        active && 'active',
        className
      )}
      {...props}
    >
      {loading && (
        <span
          className="spinner-border spinner-sm"
          role="status"
          aria-hidden="true"
        />
      )}
      {!loading && leftIcon}
      {children}
      {!loading && rightIcon}
    </button>
  );
};

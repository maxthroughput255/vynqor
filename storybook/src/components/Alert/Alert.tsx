import React from 'react';
import type { ThemeTone } from '../../tokens/tokens';
import { cn } from '../../utils/cn';

export interface AlertProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Semantic color theme */
  tone?: ThemeTone;
  /** Optional alert heading */
  title?: string;
  /** Optional leading icon */
  icon?: React.ReactNode;
  /** Shows close button and invokes onClose when clicked */
  dismissible?: boolean;
  /** Dismiss callback */
  onClose?: () => void;
}

export const Alert: React.FC<AlertProps> = ({
  tone = 'info',
  title,
  icon,
  dismissible = false,
  onClose,
  className,
  children,
  ...props
}) => {
  return (
    <div
      role="alert"
      className={cn('alert', `theme-${tone}`, className)}
      {...props}
    >
      {icon && (
        <span className="flex-shrink-0" style={{ marginTop: '0.125rem' }} aria-hidden="true">
          {icon}
        </span>
      )}
      <div className="flex-grow-1">
        {title && <h6 className="alert-heading mb-1 fw-semibold">{title}</h6>}
        <div>{children}</div>
      </div>
      {dismissible && (
        <button
          type="button"
          className="btn-close ms-auto"
          aria-label="Close alert"
          onClick={onClose}
        />
      )}
    </div>
  );
};

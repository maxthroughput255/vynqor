import React from 'react';
import type { ThemeTone } from '../../tokens/tokens';
import { cn } from '../../utils/cn';

export interface ToastProps {
  /** Controls visibility */
  open: boolean;
  /** Close handler */
  onClose?: () => void;
  /** Toast header title */
  title: React.ReactNode;
  /** Timestamp or meta label (e.g. "Just now") */
  meta?: React.ReactNode;
  /** Semantic accent theme */
  tone?: ThemeTone;
  /** Optional leading icon */
  icon?: React.ReactNode;
  /** Toast body content */
  children: React.ReactNode;
  className?: string;
}

export const Toast: React.FC<ToastProps> = ({
  open,
  onClose,
  title,
  meta,
  tone = 'primary',
  icon,
  children,
  className,
}) => {
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn('toast', `theme-${tone}`, open && 'show', className)}
    >
      <div className="toast-header">
        {icon && <span className="me-2 d-inline-flex">{icon}</span>}
        <strong className="me-auto">{title}</strong>
        {meta && <small className="ms-2">{meta}</small>}
        {onClose && (
          <button
            type="button"
            className="btn-close"
            aria-label="Close notification"
            onClick={onClose}
          />
        )}
      </div>
      <div className="toast-body">{children}</div>
    </div>
  );
};

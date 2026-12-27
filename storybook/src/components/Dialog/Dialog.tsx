import React, { useEffect, useRef } from 'react';
import { cn } from '../../utils/cn';

export type DialogSize = 'sm' | 'md' | 'lg' | 'xl';
export type DialogAnimation = 'fade' | 'slide-down' | 'slide-up' | 'instant';

export interface DialogProps {
  /** Controls whether the native <dialog> is open */
  open: boolean;
  /** Callback when user requests closing the dialog (close button, Escape, or backdrop click) */
  onClose: () => void;
  /** Dialog header title */
  title: React.ReactNode;
  /** Dialog width preset */
  size?: DialogSize;
  /** Scrollable dialog body when content exceeds viewport height */
  scrollable?: boolean;
  /** Close dialog when clicking on the ::backdrop */
  closeOnBackdropClick?: boolean;
  /** Bootstrap 6 entry animation style */
  animation?: DialogAnimation;
  /** Dialog body content */
  children: React.ReactNode;
  /** Optional footer actions */
  footer?: React.ReactNode;
  className?: string;
}

export const Dialog: React.FC<DialogProps> = ({
  open,
  onClose,
  title,
  size = 'md',
  scrollable = false,
  closeOnBackdropClick = true,
  animation = 'slide-down',
  children,
  footer,
  className,
}) => {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;

    if (open && !el.open) {
      el.showModal();
    } else if (!open && el.open) {
      el.close();
    }
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      className={cn(
        'dialog',
        size !== 'md' && `dialog-${size}`,
        scrollable && 'dialog-scrollable',
        animation === 'slide-down' && 'dialog-slide-down',
        animation === 'slide-up' && 'dialog-slide-up',
        animation === 'instant' && 'dialog-instant',
        className
      )}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (closeOnBackdropClick && e.target === dialogRef.current) {
          onClose();
        }
      }}
    >
      <div className="dialog-header">
        <h5 className="dialog-title fw-bold">{title}</h5>
        <button
          type="button"
          className="btn-close"
          aria-label="Close dialog"
          onClick={onClose}
        />
      </div>
      <div className="dialog-body">{children}</div>
      {footer && <div className="dialog-footer">{footer}</div>}
    </dialog>
  );
};

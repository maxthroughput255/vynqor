import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { ThemeTone } from '../../tokens/tokens';
import { cn } from '../../utils/cn';

export type ModalSize = 'sm' | 'md' | 'lg' | 'xl' | '2xl' | 'fullscreen';
export type ModalAnimation = 'fade' | 'slide-down' | 'slide-up' | 'instant';

export interface ModalProps {
  /** Controls modal open/closed state */
  open: boolean;
  /** Called when user dismisses the modal */
  onClose: () => void;
  /** Header title */
  title?: React.ReactNode;
  /** Optional subtitle below header title */
  subtitle?: React.ReactNode;
  /** Modal width preset */
  size?: ModalSize;
  /** Scrollable body when content exceeds viewport */
  scrollable?: boolean;
  /** Backdrop behavior: true closes on click, 'static' bounces without closing, false hides backdrop */
  backdrop?: boolean | 'static';
  /** Allow Escape key to dismiss */
  closeOnEscape?: boolean;
  /** Show top-right close button */
  showCloseButton?: boolean;
  /** Entry/exit animation */
  animation?: ModalAnimation;
  /** Optional semantic tone applied to header border/title accent */
  headerTone?: ThemeTone;
  /** Modal body content */
  children: React.ReactNode;
  /** Optional footer actions */
  footer?: React.ReactNode;
  className?: string;
}

export const Modal: React.FC<ModalProps> = ({
  open,
  onClose,
  title,
  subtitle,
  size = 'md',
  scrollable = false,
  backdrop = true,
  closeOnEscape = true,
  showCloseButton = true,
  animation = 'slide-down',
  headerTone,
  children,
  footer,
  className,
}) => {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [staticBounce, setStaticBounce] = useState(false);

  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;

    if (open && !el.open) {
      el.showModal();
    } else if (!open && el.open) {
      el.close();
    }
  }, [open]);

  const triggerStaticBounce = useCallback(() => {
    setStaticBounce(true);
    window.setTimeout(() => setStaticBounce(false), 180);
  }, []);

  return (
    <dialog
      ref={dialogRef}
      className={cn(
        'dialog',
        size !== 'md' && `dialog-${size}`,
        scrollable && 'dialog-scrollable',
        backdrop === false && 'dialog-no-backdrop',
        staticBounce && 'dialog-static',
        animation === 'slide-down' && 'dialog-slide-down',
        animation === 'slide-up' && 'dialog-slide-up',
        animation === 'instant' && 'dialog-instant',
        className
      )}
      onCancel={(e) => {
        e.preventDefault();
        if (closeOnEscape) {
          onClose();
        } else {
          triggerStaticBounce();
        }
      }}
      onClick={(e) => {
        if (e.target !== dialogRef.current) return;
        if (backdrop === true) {
          onClose();
        } else if (backdrop === 'static') {
          triggerStaticBounce();
        }
      }}
    >
      {(title || subtitle || showCloseButton) && (
        <div
          className={cn('dialog-header', headerTone && `theme-${headerTone}`)}
          style={
            headerTone
              ? {
                  backgroundColor: 'var(--theme-bg-subtle)',
                  color: 'var(--theme-fg-emphasis)',
                }
              : undefined
          }
        >
          <div className="flex-grow-1 min-w-0">
            {title && <h5 className="dialog-title fw-bold mb-0">{title}</h5>}
            {subtitle && (
              <div className="small mt-1" style={{ color: 'var(--fg-3)' }}>
                {subtitle}
              </div>
            )}
          </div>
          {showCloseButton && (
            <button
              type="button"
              className="btn-close"
              aria-label="Close modal"
              onClick={onClose}
            />
          )}
        </div>
      )}

      <div className="dialog-body">{children}</div>

      {footer && <div className="dialog-footer">{footer}</div>}
    </dialog>
  );
};

export function useModal(initialOpen = false) {
  const [isOpen, setIsOpen] = useState(initialOpen);
  const openModal = useCallback(() => setIsOpen(true), []);
  const closeModal = useCallback(() => setIsOpen(false), []);
  const toggleModal = useCallback(() => setIsOpen((v) => !v), []);

  return { isOpen, openModal, closeModal, toggleModal };
}

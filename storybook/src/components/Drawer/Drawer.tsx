import React, { useEffect, useRef } from 'react';
import { cn } from '../../utils/cn';

export type DrawerPlacement = 'start' | 'end' | 'top' | 'bottom';

export interface DrawerProps {
  /** Controls drawer visibility */
  open: boolean;
  /** Called on close button, Escape, or backdrop click */
  onClose: () => void;
  /** Header title */
  title: React.ReactNode;
  /** Optional subtitle below header title */
  subtitle?: React.ReactNode;
  /** Edge placement */
  placement?: DrawerPlacement;
  /** Custom width for start/end drawers (e.g. '440px') */
  width?: string;
  /** Translucent backdrop surface */
  translucent?: boolean;
  /** Close when clicking ::backdrop */
  closeOnBackdropClick?: boolean;
  children: React.ReactNode;
  footer?: React.ReactNode;
  className?: string;
}

export const Drawer: React.FC<DrawerProps> = ({
  open,
  onClose,
  title,
  subtitle,
  placement = 'end',
  width,
  translucent = false,
  closeOnBackdropClick = true,
  children,
  footer,
  className,
}) => {
  const drawerRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const el = drawerRef.current;
    if (!el) return;

    if (open && !el.open) {
      el.showModal();
    } else if (!open && el.open) {
      el.close();
    }
  }, [open]);

  return (
    <dialog
      ref={drawerRef}
      className={cn(
        'drawer',
        `drawer-${placement}`,
        translucent && 'drawer-translucent',
        className
      )}
      style={width ? { ['--drawer-width' as string]: width } : undefined}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (closeOnBackdropClick && e.target === drawerRef.current) {
          onClose();
        }
      }}
    >
      <div className="drawer-header" style={{ borderBottom: '1px solid var(--border-color-translucent)' }}>
        <div>
          <h5 className="drawer-title fw-bold mb-0">{title}</h5>
          {subtitle && (
            <div className="small" style={{ color: 'var(--fg-3)' }}>
              {subtitle}
            </div>
          )}
        </div>
        <button
          type="button"
          className="btn-close"
          aria-label="Close drawer"
          onClick={onClose}
        />
      </div>
      <div className="drawer-body">{children}</div>
      {footer && <div className="drawer-footer">{footer}</div>}
    </dialog>
  );
};

import React, { useEffect, useId, useRef, useState } from 'react';
import { Check } from 'lucide-react';
import type { ThemeTone } from '../../tokens/tokens';
import { cn } from '../../utils/cn';
import { Button, type ButtonSize, type ButtonVariant } from '../Button/Button';

export interface ActionMenuItem {
  id: string;
  label: React.ReactNode;
  description?: React.ReactNode;
  icon?: React.ReactNode;
  tone?: ThemeTone;
  disabled?: boolean;
  selected?: boolean;
  dividerBefore?: boolean;
  onSelect?: () => void;
}

export interface ActionMenuProps {
  /** Trigger button label (used when customTrigger is omitted) */
  triggerLabel?: React.ReactNode;
  /** Optional custom trigger element */
  triggerIcon?: React.ReactNode;
  triggerVariant?: ButtonVariant;
  triggerTone?: ThemeTone;
  triggerSize?: ButtonSize;
  iconOnlyTrigger?: boolean;
  /** Optional section header inside menu */
  header?: React.ReactNode;
  /** Menu items */
  items: ActionMenuItem[];
  /** Alignment relative to trigger */
  align?: 'start' | 'end';
  /** Translucent frosted menu surface */
  translucent?: boolean;
  /** Optional minimum width */
  minWidth?: string;
  className?: string;
}

export const ActionMenu: React.FC<ActionMenuProps> = ({
  triggerLabel = 'Actions',
  triggerIcon,
  triggerVariant = 'outline',
  triggerTone = 'secondary',
  triggerSize = 'sm',
  iconOnlyTrigger = false,
  header,
  items,
  align = 'end',
  translucent = false,
  minWidth = '12.5rem',
  className,
}) => {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  return (
    <div ref={containerRef} className={cn('position-relative d-inline-block', className)}>
      <Button
        variant={triggerVariant}
        tone={triggerTone}
        size={triggerSize}
        iconOnly={iconOnlyTrigger}
        active={open}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={iconOnlyTrigger && typeof triggerLabel === 'string' ? triggerLabel : undefined}
        onClick={() => setOpen((v) => !v)}
        leftIcon={triggerIcon}
      >
        {!iconOnlyTrigger && triggerLabel}
      </Button>

      <div
        id={menuId}
        role="menu"
        data-bs-placement={align === 'end' ? 'bottom-end' : 'bottom-start'}
        className={cn(
          'menu',
          open && 'show',
          translucent && 'menu-translucent'
        )}
        style={{
          minWidth,
          top: 'calc(100% + 0.25rem)',
          right: align === 'end' ? 0 : undefined,
          left: align === 'start' ? 0 : undefined,
        }}
      >
        {header && <div className="menu-header fw-semibold">{header}</div>}
        {items.map((item) => (
          <React.Fragment key={item.id}>
            {item.dividerBefore && <div className="menu-divider" role="separator" />}
            <button
              type="button"
              role="menuitem"
              disabled={item.disabled}
              className={cn(
                'menu-item',
                item.tone && `theme-${item.tone}`,
                item.selected && 'selected',
                item.disabled && 'disabled'
              )}
              onClick={() => {
                if (item.disabled) return;
                item.onSelect?.();
                setOpen(false);
              }}
            >
              {item.icon && (
                <span className="menu-item-icon d-inline-flex align-items-center" aria-hidden="true">
                  {item.icon}
                </span>
              )}
              <span className="menu-item-content">
                <span>{item.label}</span>
                {item.description && (
                  <span className="menu-item-description">{item.description}</span>
                )}
              </span>
              {item.selected && (
                <Check className="menu-item-check" size={14} strokeWidth={2} aria-hidden="true" />
              )}
            </button>
          </React.Fragment>
        ))}
      </div>
    </div>
  );
};

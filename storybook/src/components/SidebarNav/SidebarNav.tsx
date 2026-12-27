import React, { useState } from 'react';
import { PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { cn } from '../../utils/cn';
import { Badge } from '../Badge/Badge';

export interface SidebarNavItem {
  id: string;
  label: string;
  icon?: React.ReactNode;
  badge?: string | number;
  active?: boolean;
  disabled?: boolean;
}

export interface SidebarNavSection {
  title?: string;
  items: SidebarNavItem[];
}

export interface SidebarNavProps {
  /** Brand header slot (expanded mode) */
  header?: React.ReactNode;
  /** Compact brand slot shown above/beside expand control when collapsed */
  collapsedHeader?: React.ReactNode;
  /** Navigation sections */
  sections: SidebarNavSection[];
  /** Selection callback */
  onSelect?: (id: string) => void;
  /** Footer slot when expanded (e.g. logged-in user card) */
  footer?: React.ReactNode;
  /** Compact footer slot when collapsed (e.g. icon-only theme toggle & avatar) */
  collapsedFooter?: React.ReactNode;
  /** Visual style: light surface or #1B262C dark ink rail */
  tone?: 'surface' | 'ink';
  /** Edge-to-edge docked sidebar styling (square corners, right divider only) */
  flush?: boolean;
  /** Stretch to fill parent container width (e.g. inside a mobile Drawer) */
  fullWidth?: boolean;
  /** Enable collapse/expand toggle rail */
  collapsible?: boolean;
  /** Controlled collapsed state */
  collapsed?: boolean;
  /** Initial collapsed state when uncontrolled */
  defaultCollapsed?: boolean;
  /** Callback invoked when collapse toggle is clicked */
  onCollapsedChange?: (collapsed: boolean) => void;
  className?: string;
}

interface FloatingTooltipState {
  label: string;
  badge?: string | number;
  top: number;
  left: number;
}

export const SidebarNav: React.FC<SidebarNavProps> = ({
  header,
  collapsedHeader,
  sections,
  onSelect,
  footer,
  collapsedFooter,
  tone = 'surface',
  flush = false,
  fullWidth = false,
  collapsible = false,
  collapsed,
  defaultCollapsed = false,
  onCollapsedChange,
  className,
}) => {
  const [internalCollapsed, setInternalCollapsed] = useState(defaultCollapsed);
  const [tooltip, setTooltip] = useState<FloatingTooltipState | null>(null);

  const isControlled = collapsed !== undefined;
  const isCollapsed = (isControlled ? collapsed : internalCollapsed) && !fullWidth;

  const isInk = tone === 'ink';
  const dividerColor = isInk ? 'rgba(255, 255, 255, 0.12)' : 'var(--border-color)';

  const handleToggleCollapse = () => {
    const next = !isCollapsed;
    if (!isControlled) {
      setInternalCollapsed(next);
    }
    setTooltip(null);
    onCollapsedChange?.(next);
  };

  const showItemTooltip = (el: HTMLElement, item: SidebarNavItem) => {
    if (!isCollapsed) return;
    const rect = el.getBoundingClientRect();
    setTooltip({
      label: item.label,
      badge: item.badge,
      top: rect.top + rect.height / 2,
      left: rect.right + 10,
    });
  };

  const toggleButton = collapsible ? (
    <button
      type="button"
      onClick={handleToggleCollapse}
      aria-label={isCollapsed ? 'Expand navigation drawer' : 'Collapse navigation drawer'}
      aria-expanded={!isCollapsed}
      title={isCollapsed ? 'Expand navigation' : 'Collapse navigation'}
      className={cn(
        'btn btn-sm border-0 d-inline-flex align-items-center justify-content-center rounded-2 ocean-sidebar-toggle flex-shrink-0',
        !isCollapsed && !header && 'gap-2 px-2'
      )}
      style={{
        height: '2rem',
        minWidth: '2rem',
        color: isInk ? '#CFE8F9' : 'var(--fg-2)',
        backgroundColor: isInk ? 'rgba(255, 255, 255, 0.06)' : 'var(--bg-2)',
        ['--sidebar-toggle-hover-bg' as string]: isInk
          ? 'rgba(187, 225, 250, 0.16)'
          : 'var(--bg-3)',
      }}
    >
      {isCollapsed ? (
        <PanelLeftOpen size={17} strokeWidth={1.75} aria-hidden="true" />
      ) : (
        <>
          <PanelLeftClose size={17} strokeWidth={1.75} aria-hidden="true" />
          {!header && <span className="small fw-medium">Collapse</span>}
        </>
      )}
    </button>
  ) : null;

  const activeFooter = isCollapsed ? collapsedFooter : footer;

  return (
    <aside
      aria-label="HRMS sidebar navigation"
      data-bs-theme={isInk ? 'dark' : undefined}
      className={cn(
        'd-flex flex-column flex-shrink-0',
        isCollapsed ? 'px-2 py-3' : 'p-3',
        flush ? 'rounded-0 ocean-sidebar-flush' : 'rounded-3',
        flush && isCollapsed && 'ocean-sidebar-collapsed',
        fullWidth && 'w-100',
        className
      )}
      style={{
        ...(flush
          ? { ['--sidebar-divider' as string]: dividerColor }
          : fullWidth
            ? { width: '100%', border: `1px solid ${dividerColor}` }
            : {
                width: isCollapsed ? '4.5rem' : '16.5rem',
                border: `1px solid ${dividerColor}`,
                transition: 'width 180ms cubic-bezier(0.2, 0, 0, 1)',
              }),
        backgroundColor: isInk ? 'var(--ds-ink, #1B262C)' : 'var(--bg-1)',
        color: isInk ? '#EBF6FD' : 'var(--fg-body)',
      }}
    >
      {(header || collapsedHeader || toggleButton) && (
        <div
          className={cn(
            'pb-2 mb-2 flex-shrink-0 d-flex align-items-center gap-2',
            isCollapsed
              ? collapsedHeader
                ? 'flex-column justify-content-center'
                : 'justify-content-center'
              : header
                ? 'justify-content-between'
                : 'justify-content-end'
          )}
          style={{ borderBottom: '1px solid var(--border-color-translucent)' }}
        >
          {isCollapsed ? collapsedHeader : header}
          {toggleButton}
        </div>
      )}

      <div
        className={cn(
          'd-flex flex-column flex-grow-1 ocean-sidebar-scroll',
          isCollapsed ? 'gap-2' : 'gap-4'
        )}
      >
        {sections.map((section, sIdx) => (
          <div
            key={section.title ?? sIdx}
            style={
              isCollapsed && sIdx > 0
                ? {
                    borderTop: '1px solid var(--border-color-translucent)',
                    paddingTop: '0.5rem',
                  }
                : undefined
            }
          >
            {section.title && !isCollapsed && (
              <div
                className="px-2 mb-2 fw-bold text-uppercase text-nowrap"
                style={{
                  fontSize: '0.6875rem',
                  letterSpacing: '0.06em',
                  color: isInk ? 'var(--ds-ice, #8EC5EB)' : 'var(--fg-3)',
                }}
              >
                {section.title}
              </div>
            )}
            <ul className="nav flex-column gap-1">
              {section.items.map((item) => {
                const activeBg = 'var(--ds-primary, #0F4C75)';
                const activeFg = '#FFFFFF';
                const iconNode = item.icon ?? (
                  <span
                    className="fw-semibold"
                    style={{ fontSize: '0.75rem', lineHeight: 1 }}
                  >
                    {item.label.slice(0, 1).toUpperCase()}
                  </span>
                );

                return (
                  <li key={item.id} className="nav-item">
                    <button
                      type="button"
                      disabled={item.disabled}
                      onClick={() => onSelect?.(item.id)}
                      onMouseEnter={(e) => showItemTooltip(e.currentTarget, item)}
                      onMouseLeave={() => setTooltip(null)}
                      onFocus={(e) => showItemTooltip(e.currentTarget, item)}
                      onBlur={() => setTooltip(null)}
                      aria-label={
                        isCollapsed && item.badge !== undefined
                          ? `${item.label} (${item.badge})`
                          : item.label
                      }
                      aria-current={item.active ? 'page' : undefined}
                      className={cn(
                        'nav-link w-100 position-relative',
                        isCollapsed ? 'justify-content-center px-0' : 'justify-content-start',
                        item.active && 'active fw-semibold',
                        item.disabled && 'disabled'
                      )}
                      style={{
                        ...(isCollapsed ? { minHeight: '2.5rem' } : undefined),
                        ...(item.active
                          ? {
                              backgroundColor: activeBg,
                              color: activeFg,
                            }
                          : {
                              color: isInk ? '#CFE8F9' : 'var(--fg-1)',
                            }),
                      }}
                    >
                      {(item.icon || isCollapsed) && (
                        <span className="d-inline-flex flex-shrink-0" aria-hidden="true">
                          {iconNode}
                        </span>
                      )}
                      {!isCollapsed && (
                        <>
                          <span className="flex-grow-1 text-start text-truncate">
                            {item.label}
                          </span>
                          {item.badge !== undefined && (
                            <Badge
                              variant={item.active ? 'solid' : 'subtle'}
                              tone={item.active ? 'info' : 'primary'}
                              pill
                            >
                              {item.badge}
                            </Badge>
                          )}
                        </>
                      )}
                      {isCollapsed && item.badge !== undefined && (
                        <span
                          aria-hidden="true"
                          className="position-absolute rounded-pill"
                          style={{
                            top: '0.375rem',
                            right: '0.5rem',
                            width: '0.4375rem',
                            height: '0.4375rem',
                            backgroundColor: item.active
                              ? '#BBE1FA'
                              : 'var(--ds-secondary, #3282B8)',
                            boxShadow: isInk
                              ? '0 0 0 1.5px var(--ds-ink, #1B262C)'
                              : '0 0 0 1.5px var(--bg-1)',
                          }}
                        />
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>

      {activeFooter && (
        <div
          className={cn('pt-3 mt-3 flex-shrink-0', isCollapsed && 'd-flex justify-content-center')}
          style={{ borderTop: '1px solid var(--border-color-translucent)' }}
        >
          {activeFooter}
        </div>
      )}

      {isCollapsed && tooltip && (
        <div
          role="tooltip"
          className="position-fixed d-inline-flex align-items-center gap-2 rounded-2 px-2 py-1 small fw-medium text-nowrap shadow-sm"
          style={{
            top: tooltip.top,
            left: tooltip.left,
            transform: 'translateY(-50%)',
            zIndex: 1080,
            pointerEvents: 'none',
            backgroundColor: 'var(--ds-ink, #1B262C)',
            color: '#EBF6FD',
            border: '1px solid rgba(187, 225, 250, 0.24)',
          }}
        >
          <span>{tooltip.label}</span>
          {tooltip.badge !== undefined && (
            <Badge variant="subtle" tone="info" pill>
              {tooltip.badge}
            </Badge>
          )}
        </div>
      )}
    </aside>
  );
};

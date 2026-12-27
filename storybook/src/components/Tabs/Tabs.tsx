import React, { useState } from 'react';
import type { ThemeTone } from '../../tokens/tokens';
import { cn } from '../../utils/cn';

export interface TabItem {
  id: string;
  label: React.ReactNode;
  content: React.ReactNode;
  disabled?: boolean;
}

export type TabsVariant = 'tabs' | 'pills' | 'underline';

export interface TabsProps {
  /** Tab definitions */
  items: TabItem[];
  /** Bootstrap 6 nav style */
  variant?: TabsVariant;
  /** Semantic color theme */
  tone?: ThemeTone;
  /** Initial active tab id (uncontrolled) */
  defaultActiveId?: string;
  /** Controlled active tab id */
  activeId?: string;
  /** Callback when tab changes */
  onTabChange?: (id: string) => void;
  /** Optional wrapper className */
  className?: string;
}

export const Tabs: React.FC<TabsProps> = ({
  items,
  variant = 'tabs',
  tone = 'primary',
  defaultActiveId,
  activeId,
  onTabChange,
  className,
}) => {
  const [internalActive, setInternalActive] = useState<string>(
    defaultActiveId ?? items[0]?.id ?? ''
  );

  const currentId = activeId ?? internalActive;

  const handleSelect = (id: string) => {
    if (activeId === undefined) {
      setInternalActive(id);
    }
    onTabChange?.(id);
  };

  return (
    <div className={className}>
      <ul
        className={cn('nav', `nav-${variant}`, `theme-${tone}`)}
        role="tablist"
      >
        {items.map((item) => {
          const isActive = item.id === currentId;
          return (
            <li key={item.id} className="nav-item" role="presentation">
              <button
                type="button"
                role="tab"
                aria-selected={isActive}
                disabled={item.disabled}
                onClick={() => handleSelect(item.id)}
                className={cn(
                  'nav-link',
                  isActive && 'active',
                  item.disabled && 'disabled'
                )}
              >
                {item.label}
              </button>
            </li>
          );
        })}
      </ul>
      <div className="tab-content mt-3">
        {items.map((item) => {
          const isActive = item.id === currentId;
          return (
            <div
              key={item.id}
              role="tabpanel"
              hidden={!isActive}
              className={cn('tab-pane', isActive && 'active')}
            >
              {item.content}
            </div>
          );
        })}
      </div>
    </div>
  );
};

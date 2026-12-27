import React from 'react';
import { ChevronDown } from 'lucide-react';
import type { ThemeTone } from '../../tokens/tokens';
import { cn } from '../../utils/cn';

export interface AccordionItemData {
  id: string;
  title: React.ReactNode;
  content: React.ReactNode;
  defaultOpen?: boolean;
}

export type AccordionVariant = 'default' | 'gap' | 'flush';

export interface AccordionProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Accordion items */
  items: AccordionItemData[];
  /** Bootstrap 6 layout variant */
  variant?: AccordionVariant;
  /** Compact sizing (.accordion-sm) */
  compact?: boolean;
  /** Theme tone applied when an item is open */
  tone?: ThemeTone;
  /** Allows exclusive single-open group via native <details name="..."> */
  exclusiveName?: string;
}

export const Accordion: React.FC<AccordionProps> = ({
  items,
  variant = 'default',
  compact = false,
  tone = 'primary',
  exclusiveName,
  className,
  ...props
}) => {
  return (
    <div
      className={cn(
        'accordion',
        `theme-${tone}`,
        variant === 'gap' && 'accordion-gap',
        variant === 'flush' && 'accordion-flush',
        compact && 'accordion-sm',
        className
      )}
      {...props}
    >
      {items.map((item) => (
        <details
          key={item.id}
          className="accordion-item"
          open={item.defaultOpen}
          name={exclusiveName}
        >
          <summary className="accordion-header fw-semibold">
            <span>{item.title}</span>
            <ChevronDown className="accordion-icon" size={16} strokeWidth={1.75} aria-hidden="true" />
          </summary>
          <div className="accordion-body">{item.content}</div>
        </details>
      ))}
    </div>
  );
};

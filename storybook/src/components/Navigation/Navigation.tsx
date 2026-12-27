import React from 'react';
import type { ThemeTone } from '../../tokens/tokens';
import { cn } from '../../utils/cn';

export interface BreadcrumbItem {
  label: string;
  href?: string;
  active?: boolean;
}

export interface BreadcrumbProps {
  items: BreadcrumbItem[];
  onNavigate?: (href: string, item: BreadcrumbItem) => void;
  size?: 'sm' | 'md';
  className?: string;
}

export const Breadcrumb: React.FC<BreadcrumbProps> = ({
  items,
  onNavigate,
  size = 'md',
  className,
}) => {
  return (
    <nav aria-label="Breadcrumb" className={className}>
      <ol className={cn('breadcrumb', size === 'sm' && 'breadcrumb-sm')}>
        {items.map((item, idx) => {
          const isLast = idx === items.length - 1;
          const isActive = item.active ?? isLast;
          return (
            <li key={`${item.label}-${idx}`} className="breadcrumb-item align-items-center">
              {idx > 0 && <span className="breadcrumb-divider" aria-hidden="true" />}
              {isActive || !item.href ? (
                <span
                  className={cn('breadcrumb-link', isActive && 'active fw-semibold')}
                  aria-current={isActive ? 'page' : undefined}
                >
                  {item.label}
                </span>
              ) : (
                <a
                  href={item.href}
                  className="breadcrumb-link"
                  onClick={(e) => {
                    if (onNavigate) {
                      e.preventDefault();
                      onNavigate(item.href!, item);
                    }
                  }}
                >
                  {item.label}
                </a>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
};

export interface StepperStep {
  id: string;
  title: string;
  subtitle?: string;
  completed?: boolean;
  current?: boolean;
}

export interface StepperProps {
  steps: StepperStep[];
  orientation?: 'horizontal' | 'vertical';
  tone?: ThemeTone;
  onStepClick?: (step: StepperStep, index: number) => void;
  className?: string;
}

export const Stepper: React.FC<StepperProps> = ({
  steps,
  orientation = 'horizontal',
  tone = 'primary',
  onStepClick,
  className,
}) => {
  return (
    <div className={cn(orientation === 'horizontal' && 'stepper-overflow', className)}>
      <ol
        className={cn(
          'stepper',
          `theme-${tone}`,
          orientation === 'horizontal' && 'stepper-horizontal'
        )}
      >
        {steps.map((step, idx) => {
          const isActive = Boolean(step.completed || step.current);
          return (
            <li
              key={step.id}
              className={cn('stepper-item', isActive && 'active')}
              aria-current={step.current ? 'step' : undefined}
              onClick={onStepClick ? () => onStepClick(step, idx) : undefined}
              style={onStepClick ? { cursor: 'pointer' } : undefined}
            >
              <div className="d-flex flex-column">
                <span className={cn('small', step.current ? 'fw-bold' : 'fw-semibold')}>
                  {step.title}
                </span>
                {step.subtitle && (
                  <span style={{ fontSize: '0.75rem', color: 'var(--fg-3)' }}>
                    {step.subtitle}
                  </span>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
};

import React from 'react';
import type { ThemeTone } from '../../tokens/tokens';
import { cn } from '../../utils/cn';

export type CardVariant = 'default' | 'subtle' | 'translucent';

export interface CardProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'title'> {
  /** Semantic accent theme for borders and header/footer */
  tone?: ThemeTone;
  /** Bootstrap 6 card surface treatment */
  variant?: CardVariant;
  /** Horizontal card layout (.card-row) */
  horizontal?: boolean;
  /** Optional header slot */
  header?: React.ReactNode;
  /** Card title rendered inside body */
  title?: React.ReactNode;
  /** Card subtitle rendered below title */
  subtitle?: React.ReactNode;
  /** Optional footer slot */
  footer?: React.ReactNode;
  /** Optional top image URL */
  imageTop?: string;
  /** Alt text for top image */
  imageAlt?: string;
}

export const Card: React.FC<CardProps> = ({
  tone,
  variant = 'default',
  horizontal = false,
  header,
  title,
  subtitle,
  footer,
  imageTop,
  imageAlt = '',
  className,
  children,
  ...props
}) => {
  return (
    <div
      className={cn(
        'card',
        tone && `theme-${tone}`,
        variant === 'subtle' && 'card-subtle',
        variant === 'translucent' && 'card-translucent',
        horizontal && 'card-row',
        className
      )}
      {...props}
    >
      {header && <div className="card-header fw-semibold">{header}</div>}
      {imageTop && (
        <img
          src={imageTop}
          alt={imageAlt}
          className={horizontal ? 'card-img-start' : 'card-img-top'}
          style={horizontal ? { maxWidth: '14rem', objectFit: 'cover' } : { maxHeight: '14rem', objectFit: 'cover' }}
        />
      )}
      <div className="card-body">
        {title && <h5 className="card-title fw-bold">{title}</h5>}
        {subtitle && <p className="card-subtitle small" style={{ color: 'var(--fg-3)' }}>{subtitle}</p>}
        {children}
      </div>
      {footer && <div className="card-footer">{footer}</div>}
    </div>
  );
};

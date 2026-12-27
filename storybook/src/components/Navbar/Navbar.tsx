import React from 'react';
import { Menu } from 'lucide-react';
import {
  buildNavbarHeaderStyle,
  type NavbarThemeKey,
} from '../../tokens/navbarThemes';
import { cn } from '../../utils/cn';

export interface NavLinkItem {
  label: string;
  href: string;
  active?: boolean;
  disabled?: boolean;
}

export type NavbarTone = 'surface' | 'primary' | 'inverse';

export interface NavbarProps {
  /** Brand title or node */
  brand: React.ReactNode;
  /** Navigation links */
  links?: NavLinkItem[];
  /** Optional center slot (e.g. command palette trigger) */
  center?: React.ReactNode;
  /** Optional right-aligned action elements */
  actions?: React.ReactNode;
  /** Visual surface tone */
  tone?: NavbarTone;
  /** Applies Bootstrap 6 frosted backdrop blur */
  translucent?: boolean;
  /** Edge-to-edge docked app shell styling (no rounded corners, bottom border divider) */
  flush?: boolean;
  /** Mobile menu button handler (collapses desktop links below lg and shows menu trigger) */
  onMenuClick?: () => void;
  /** Accessible label for mobile menu trigger */
  menuLabel?: string;
  /** Optional click handler for nav links */
  onNavigate?: (href: string, e: React.MouseEvent<HTMLAnchorElement>) => void;
  /** Curated Outlook-style seasonal or architectural header banner theme */
  headerTheme?: NavbarThemeKey;
  /** Custom banner image URL or data URI rendered behind a contrast scrim */
  headerImageUrl?: string | null;
  className?: string;
}

export const Navbar: React.FC<NavbarProps> = ({
  brand,
  links = [],
  center,
  actions,
  tone = 'surface',
  translucent = false,
  flush = false,
  onMenuClick,
  menuLabel = 'Open navigation menu',
  onNavigate,
  headerTheme = 'default',
  headerImageUrl = null,
  className,
}) => {
  const customBannerStyle = buildNavbarHeaderStyle(headerTheme, headerImageUrl);
  const isDarkSurface = tone === 'primary' || tone === 'inverse' || Boolean(customBannerStyle);

  const baseSurfaceStyle: React.CSSProperties =
    tone === 'primary'
      ? {
          backgroundColor: 'var(--ds-primary, #0F4C75)',
          ['--navbar-bg' as string]: 'var(--ds-primary, #0F4C75)',
          ...(flush ? { borderBottom: '1px solid rgba(255, 255, 255, 0.14)', minHeight: '3.75rem' } : {}),
        }
      : tone === 'inverse'
        ? {
            backgroundColor: 'var(--ds-ink, #1B262C)',
            ['--navbar-bg' as string]: 'var(--ds-ink, #1B262C)',
            ...(flush ? { borderBottom: '1px solid rgba(255, 255, 255, 0.12)', minHeight: '3.75rem' } : {}),
          }
        : {
            borderBottom: '1px solid var(--border-color)',
            ...(flush ? { backgroundColor: 'var(--bg-1)', minHeight: '3.75rem' } : {}),
          };

  const surfaceStyle: React.CSSProperties = customBannerStyle
    ? {
        ...baseSurfaceStyle,
        ...customBannerStyle,
        borderBottom: '1px solid rgba(255, 255, 255, 0.16)',
        ...(flush ? { minHeight: '3.75rem' } : {}),
      }
    : baseSurfaceStyle;

  return (
    <nav
      className={cn(
        'navbar navbar-expand',
        flush ? 'rounded-0 px-3 lg:px-4' : 'rounded-3 px-3',
        translucent && 'navbar-translucent',
        className
      )}
      data-bs-theme={isDarkSurface ? 'dark' : undefined}
      style={surfaceStyle}
      aria-label="Primary navigation"
    >
      <div className="container-fluid px-0 gap-2">
        <div className="d-flex align-items-center gap-2">
          {onMenuClick && (
            <button
              type="button"
              onClick={onMenuClick}
              aria-label={menuLabel}
              className="btn btn-sm d-inline-flex lg:d-none align-items-center justify-content-center p-1"
              style={{
                width: '2.125rem',
                height: '2.125rem',
                color: isDarkSurface ? '#FFFFFF' : 'var(--fg-body)',
                border: isDarkSurface
                  ? '1px solid rgba(255, 255, 255, 0.28)'
                  : '1px solid var(--border-color)',
                backgroundColor: isDarkSurface ? 'rgba(255, 255, 255, 0.08)' : 'transparent',
              }}
            >
              <Menu size={18} strokeWidth={1.75} aria-hidden="true" />
            </button>
          )}

          <a
            className="navbar-brand fw-bold d-flex align-items-center gap-2 me-0 lg:me-3"
            href="#brand"
            onClick={(e) => {
              e.preventDefault();
              onNavigate?.('#brand', e);
            }}
          >
            {brand}
          </a>
        </div>

        {links.length > 0 && (
          <ul
            className={cn(
              'navbar-nav me-auto flex-row gap-1',
              onMenuClick && 'd-none lg:d-flex'
            )}
          >
            {links.map((link) => (
              <li key={link.label} className="nav-item">
                <a
                  href={link.href}
                  aria-current={link.active ? 'page' : undefined}
                  aria-disabled={link.disabled || undefined}
                  onClick={(e) => {
                    e.preventDefault();
                    if (!link.disabled) {
                      onNavigate?.(link.href, e);
                    }
                  }}
                  className={cn(
                    'nav-link',
                    link.active && 'active fw-semibold',
                    link.disabled && 'disabled'
                  )}
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        )}

        {center && <div className="d-flex align-items-center flex-grow-1 justify-content-center px-2">{center}</div>}

        {actions && <div className="d-flex align-items-center gap-2 ms-auto">{actions}</div>}
      </div>
    </nav>
  );
};

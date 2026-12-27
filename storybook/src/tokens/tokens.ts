/**
 * Ocean Slate Design System — Core Design Tokens
 * Built on Bootstrap 6.0 with Inter typography and the 4-color brand palette.
 */

export const palette = {
  ink: '#1B262C',       // Dark / Heading / Inverse / Dark Surface
  primary: '#0F4C75',   // Primary Brand Deep Ocean
  secondary: '#3282B8', // Secondary / Accent Steel Azure
  ice: '#BBE1FA',       // Light Tint / Subtle Surface
} as const;

export const typography = {
  fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
  fontFamilyName: 'Inter',
  weights: [
    { name: 'Light', weight: 300 },
    { name: 'Regular', weight: 400 },
    { name: 'Medium', weight: 500 },
    { name: 'SemiBold', weight: 600 },
    { name: 'Bold', weight: 700 },
    { name: 'ExtraBold', weight: 800 },
  ],
  scale: [
    { token: '--font-size-xs', label: 'xs', size: '0.75rem (12px)' },
    { token: '--small-font-size', label: 'small', size: '0.8125rem (13px)' },
    { token: '--body-font-size', label: 'body', size: '0.875rem (14px)' },
    { token: '--font-size-sm', label: 'sm', size: '0.875rem (14px)' },
    { token: '--font-size-md', label: 'md', size: '1rem (16px)' },
    { token: '--font-size-lg', label: 'lg', size: '1.125rem–1.25rem' },
    { token: '--font-size-xl', label: 'xl', size: '1.5rem–1.75rem' },
    { token: '--font-size-2xl', label: '2xl', size: '1.75rem–2rem' },
    { token: '--font-size-3xl', label: '3xl', size: '2rem–2.5rem' },
  ],
} as const;

export type ThemeTone =
  | 'primary'
  | 'secondary'
  | 'accent'
  | 'info'
  | 'success'
  | 'warning'
  | 'danger'
  | 'inverse';

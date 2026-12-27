export const TEXT_SIZE_NAMES = {
  compact: 'Compact',
  standard: 'Standard',
  comfortable: 'Comfortable',
  large: 'Large',
} as const;

export type TextSizeKey = keyof typeof TEXT_SIZE_NAMES;

export interface TextSizeMeta {
  key: TextSizeKey;
  name: (typeof TEXT_SIZE_NAMES)[TextSizeKey];
  badge: string;
  bodyPx: number;
  smallPx: number;
  microPx: number;
  headingPx: number;
  note: string;
  tokens: Record<string, string>;
}

export const TEXT_SIZE_CATALOG: readonly TextSizeMeta[] = [
  {
    key: 'compact',
    name: TEXT_SIZE_NAMES.compact,
    badge: 'High Density',
    bodyPx: 13,
    smallPx: 12,
    microPx: 11,
    headingPx: 18,
    note: 'Fits more rows, grids, and metrics per viewport for operational consoles',
    tokens: {
      '--body-font-size': '0.8125rem',
      '--small-font-size': '0.75rem',
      '--font-size-xs': '0.6875rem',
      '--font-size-sm': '0.8125rem',
      '--font-size-md': '0.9375rem',
      '--font-size-lg': 'clamp(1.0625rem, 0.95rem + 0.5vw, 1.1875rem)',
      '--font-size-xl': 'clamp(1.375rem, 1.05rem + 0.65vw, 1.625rem)',
      '--btn-input-font-size': '0.8125rem',
      '--btn-input-sm-font-size': '0.75rem',
      '--btn-input-xs-font-size': '0.6875rem',
      '--ds-text-scale': '0.9286',
    },
  },
  {
    key: 'standard',
    name: TEXT_SIZE_NAMES.standard,
    badge: 'Default',
    bodyPx: 14,
    smallPx: 13,
    microPx: 12,
    headingPx: 20,
    note: 'Recommended SaaS enterprise scale balancing crisp tables and comfortable reading',
    tokens: {
      '--body-font-size': '0.875rem',
      '--small-font-size': '0.8125rem',
      '--font-size-xs': '0.75rem',
      '--font-size-sm': '0.875rem',
      '--font-size-md': '1rem',
      '--font-size-lg': 'clamp(1.125rem, 1rem + 0.625vw, 1.25rem)',
      '--font-size-xl': 'clamp(1.5rem, 1.1rem + 0.75vw, 1.75rem)',
      '--btn-input-font-size': '0.875rem',
      '--btn-input-sm-font-size': '0.8125rem',
      '--btn-input-xs-font-size': '0.75rem',
      '--ds-text-scale': '1',
    },
  },
  {
    key: 'comfortable',
    name: TEXT_SIZE_NAMES.comfortable,
    badge: 'Relaxed',
    bodyPx: 15,
    smallPx: 14,
    microPx: 13,
    headingPx: 22,
    note: 'Slightly roomier typography for extended reading, reviews, and policy workflows',
    tokens: {
      '--body-font-size': '0.9375rem',
      '--small-font-size': '0.875rem',
      '--font-size-xs': '0.8125rem',
      '--font-size-sm': '0.9375rem',
      '--font-size-md': '1.0625rem',
      '--font-size-lg': 'clamp(1.1875rem, 1.0625rem + 0.625vw, 1.375rem)',
      '--font-size-xl': 'clamp(1.5625rem, 1.1875rem + 0.75vw, 1.875rem)',
      '--btn-input-font-size': '0.9375rem',
      '--btn-input-sm-font-size': '0.875rem',
      '--btn-input-xs-font-size': '0.78125rem',
      '--ds-text-scale': '1.0714',
    },
  },
  {
    key: 'large',
    name: TEXT_SIZE_NAMES.large,
    badge: 'Accessible',
    bodyPx: 16,
    smallPx: 14,
    microPx: 13,
    headingPx: 24,
    note: 'WCAG-aligned 16px reading base for high visibility across forms and reports',
    tokens: {
      '--body-font-size': '1rem',
      '--small-font-size': '0.875rem',
      '--font-size-xs': '0.8125rem',
      '--font-size-sm': '1rem',
      '--font-size-md': '1.125rem',
      '--font-size-lg': 'clamp(1.25rem, 1.125rem + 0.625vw, 1.5rem)',
      '--font-size-xl': 'clamp(1.625rem, 1.25rem + 0.75vw, 2rem)',
      '--btn-input-font-size': '1rem',
      '--btn-input-sm-font-size': '0.875rem',
      '--btn-input-xs-font-size': '0.8125rem',
      '--ds-text-scale': '1.1429',
    },
  },
] as const;

export function isValidTextSizeKey(value: unknown): value is TextSizeKey {
  return typeof value === 'string' && value in TEXT_SIZE_NAMES;
}

export function getTextSizeMeta(key?: string | null): TextSizeMeta {
  return (
    TEXT_SIZE_CATALOG.find((preset) => preset.key === key) ??
    TEXT_SIZE_CATALOG[1]
  );
}

export function applyGlobalTextSize(key: TextSizeKey): TextSizeMeta {
  const meta = getTextSizeMeta(key);
  if (typeof document !== 'undefined') {
    const root = document.documentElement;
    root.setAttribute('data-text-size', meta.key);
    for (const [token, value] of Object.entries(meta.tokens)) {
      root.style.setProperty(token, value);
    }
  }
  return meta;
}

import React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { palette, typography } from '../tokens/tokens';

const FoundationsShowcase: React.FC = () => {
  const brandSwatches = [
    {
      name: 'Ink / Dark',
      hex: palette.ink,
      role: 'Default text, headings, inverse surfaces & dark mode canvas',
      cssVar: '--ds-ink / --fg-body',
      lightText: true,
    },
    {
      name: 'Primary Ocean',
      hex: palette.primary,
      role: 'Primary brand actions, active indicators & focus emphasis',
      cssVar: '--ds-primary / --primary-bg',
      lightText: true,
    },
    {
      name: 'Secondary Azure',
      hex: palette.secondary,
      role: 'Secondary actions, accents, borders & interactive highlights',
      cssVar: '--ds-secondary / --secondary-bg',
      lightText: true,
    },
    {
      name: 'Ice Mist',
      hex: palette.ice,
      role: 'Subtle tint surfaces, badges, alert fills & soft highlights',
      cssVar: '--ds-ice / --primary-bg-subtle',
      lightText: false,
    },
  ];

  const semanticTones = [
    'primary',
    'secondary',
    'accent',
    'info',
    'inverse',
    'success',
    'warning',
    'danger',
  ] as const;

  return (
    <div className="d-flex flex-column gap-5">
      <section>
        <span className="badge badge-subtle theme-primary rounded-pill mb-2">
          Bootstrap 6.0 · Inter · Ocean Slate
        </span>
        <h1 className="fw-extrabold mb-2">Design System Foundations</h1>
        <p className="mb-0" style={{ color: 'var(--fg-2)', maxWidth: '46rem' }}>
          Built on Bootstrap 6.0&apos;s CSS custom property and <code>light-dark()</code> token
          architecture, configured with <strong>Inter</strong> as the default font family and
          the 4-color Ocean Slate palette.
        </p>
      </section>

      <section>
        <h3 className="fw-bold mb-3">Core Brand Palette</h3>
        <div className="row g-3">
          {brandSwatches.map((swatch) => (
            <div key={swatch.hex} className="col-12 sm:col-6 lg:col-3">
              <div className="card h-100 overflow-hidden">
                <div
                  className="p-4 d-flex flex-column justify-content-between"
                  style={{
                    backgroundColor: swatch.hex,
                    color: swatch.lightText ? '#FFFFFF' : '#1B262C',
                    minHeight: '8.5rem',
                  }}
                >
                  <span className="fw-bold">{swatch.name}</span>
                  <code
                    style={{
                      color: 'inherit',
                      background: 'transparent',
                      fontSize: '1rem',
                      fontWeight: 700,
                    }}
                  >
                    {swatch.hex}
                  </code>
                </div>
                <div className="card-body">
                  <div className="small fw-semibold">{swatch.cssVar}</div>
                  <p className="small mb-0" style={{ color: 'var(--fg-2)' }}>
                    {swatch.role}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h3 className="fw-bold mb-3">Bootstrap 6 Semantic Theme Tokens</h3>
        <div className="row g-3">
          {semanticTones.map((tone) => (
            <div key={tone} className="col-6 md:col-3">
              <div className={`card theme-${tone}`}>
                <div className="card-header d-flex flex-row justify-content-between align-items-center">
                  <span className="text-capitalize fw-semibold">{tone}</span>
                  <span className="badge badge-subtle">subtle</span>
                </div>
                <div className="card-body">
                  <div
                    className="p-2 rounded-2 small fw-medium text-center"
                    style={{
                      backgroundColor: 'var(--theme-bg-subtle)',
                      color: 'var(--theme-fg-emphasis)',
                      border: '1px solid var(--theme-border)',
                    }}
                  >
                    .theme-{tone}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h3 className="fw-bold mb-3">Typography — Inter</h3>
        <div className="card mb-3">
          <div className="card-body">
            <div className="row g-3 align-items-center">
              {typography.weights.map((item) => (
                <div key={item.weight} className="col-6 md:col-4 lg:col-2">
                  <div
                    style={{
                      fontWeight: item.weight,
                      fontSize: '1.75rem',
                      lineHeight: 1.2,
                    }}
                  >
                    Aa Bb
                  </div>
                  <div className="small fw-semibold mt-1">{item.name}</div>
                  <div className="small" style={{ color: 'var(--fg-3)' }}>
                    Weight {item.weight}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-body d-flex flex-column gap-3">
            {typography.scale.map((step) => (
              <div
                key={step.token}
                className="d-flex flex-wrap align-items-baseline justify-content-between gap-2 pb-2"
                style={{ borderBottom: '1px solid var(--border-subtle)' }}
              >
                <div style={{ fontSize: `var(${step.token})`, fontWeight: 700, lineHeight: 1.2 }}>
                  Inter Type Scale — {step.label.toUpperCase()}
                </div>
                <div className="small" style={{ color: 'var(--fg-3)' }}>
                  <code>{step.token}</code> · {step.size}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};

const meta: Meta<typeof FoundationsShowcase> = {
  title: 'Foundations/Colors & Typography',
  component: FoundationsShowcase,
  parameters: {
    layout: 'padded',
  },
};

export default meta;
type Story = StoryObj<typeof FoundationsShowcase>;

export const Overview: Story = {};

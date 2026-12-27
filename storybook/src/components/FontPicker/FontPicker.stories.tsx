import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import {
  FONT_FAMILIES,
  getFontCssStack,
  type FontFamilyKey,
} from '../../tokens/fonts';
import { Badge } from '../Badge/Badge';
import { Button } from '../Button/Button';
import { Card } from '../Card/Card';
import { FontPicker } from './FontPicker';

const meta: Meta<typeof FontPicker> = {
  title: 'Components/FontPicker',
  component: FontPicker,
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof FontPicker>;

export const DropdownWithLivePreview: Story = {
  render: () => {
    const [fontKey, setFontKey] = useState<FontFamilyKey>('Inter');

    return (
      <div className="d-flex flex-column gap-4" style={{ maxWidth: '46rem' }}>
        <div style={{ maxWidth: '24rem' }}>
          <FontPicker
            label="Select Typography"
            value={fontKey}
            onChange={(k) => setFontKey(k)}
            helperText="Loads the selected Google Font dynamically and previews below."
          />
        </div>

        <Card
          header={
            <div className="d-flex justify-content-between align-items-center">
              <span>Live Specimen — {FONT_FAMILIES[fontKey]}</span>
              <Badge variant="subtle" tone="primary" pill>
                {fontKey}
              </Badge>
            </div>
          }
          style={{ fontFamily: getFontCssStack(fontKey) }}
        >
          <div className="d-flex flex-column gap-3" style={{ fontFamily: getFontCssStack(fontKey) }}>
            <h3 className="fw-bold mb-0" style={{ fontFamily: getFontCssStack(fontKey) }}>
              People Operations · Q4 Payroll Summary
            </h3>
            <p className="mb-0" style={{ color: 'var(--fg-2)' }}>
              Active workforce: <strong>1,284 employees</strong> across 6 global hubs.
              Disbursement scheduled for December 31, 2026 ($4,820,450.00 net).
            </p>
            <div className="d-flex flex-wrap gap-2">
              <Button size="sm">Approve Batch</Button>
              <Button size="sm" variant="outline" tone="secondary">
                Export Report
              </Button>
            </div>
          </div>
        </Card>
      </div>
    );
  },
};

export const All15FontsGallery: Story = {
  render: () => {
    const [fontKey, setFontKey] = useState<FontFamilyKey>('Inter');

    return (
      <FontPicker
        variant="grid"
        label="Design System Font Catalog (15 Families)"
        helperText="Click any font card to select and preview across your UI."
        value={fontKey}
        onChange={(k) => setFontKey(k)}
      />
    );
  },
};

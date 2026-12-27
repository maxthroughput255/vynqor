import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import type { ColorPaletteKey } from '../../tokens/palettes';
import { Badge } from '../Badge/Badge';
import { Button } from '../Button/Button';
import { Card } from '../Card/Card';
import { ColorPalettePicker } from './ColorPalettePicker';

const meta: Meta<typeof ColorPalettePicker> = {
  title: 'Foundations/Color Palette Picker',
  component: ColorPalettePicker,
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof ColorPalettePicker>;

export const PaletteGallery: Story = {
  render: () => {
    const [selected, setSelected] = useState<ColorPaletteKey>('OceanSlate');
    return (
      <div className="d-flex flex-column gap-4">
        <ColorPalettePicker
          variant="grid"
          applyGlobally
          value={selected}
          onChange={(k) => setSelected(k)}
          label="Curated Blue & Slate Palettes"
          helperText="Pick any palette to apply live across buttons, surfaces, badges, and grids."
        />

        <Card title="Live Preview Surface" subtitle={`Currently active palette: ${selected}`}>
          <div className="d-flex flex-wrap align-items-center gap-2">
            <Button>Primary Action</Button>
            <Button variant="outline" tone="secondary">
              Secondary Action
            </Button>
            <Badge variant="subtle" tone="primary" pill>
              Active Tag
            </Badge>
            <Badge variant="subtle" tone="info" pill>
              Accent Highlight
            </Badge>
          </div>
        </Card>
      </div>
    );
  },
};

export const CompactDropdown: Story = {
  render: () => {
    const [selected, setSelected] = useState<ColorPaletteKey>('NeutralFrost');
    return (
      <div style={{ maxWidth: '24rem' }}>
        <ColorPalettePicker
          variant="dropdown"
          applyGlobally
          value={selected}
          onChange={(k) => setSelected(k)}
          label="Workspace Color Palette"
          helperText="Changes theme colors dynamically in light and dark modes."
        />
      </div>
    );
  },
};

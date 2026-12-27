import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { TextSizePicker } from './TextSizePicker';
import type { TextSizeKey } from '../../tokens/textSizes';

const meta: Meta<typeof TextSizePicker> = {
  title: 'Tokens & Controls/TextSizePicker',
  component: TextSizePicker,
  parameters: {
    docs: {
      description: {
        component:
          'Curated SaaS reading & density scale selector. Restricts users to four validated design-system presets (Compact 13px, Standard 14px, Comfortable 15px, Large 16px) so spacing and visual hierarchy stay balanced.',
      },
    },
  },
};

export default meta;
type Story = StoryObj<typeof TextSizePicker>;

export const CuratedPresetCards: Story = {
  render: () => {
    const [size, setSize] = useState<TextSizeKey>('standard');
    return (
      <div className="p-3">
        <TextSizePicker
          variant="cards"
          label="Reading & Display Text Size"
          helperText="Only validated design-system scale presets are available to preserve visual balance."
          value={size}
          onChange={(k) => setSize(k)}
        />
      </div>
    );
  },
};

export const SegmentedControl: Story = {
  render: () => {
    const [size, setSize] = useState<TextSizeKey>('standard');
    return (
      <div className="p-3">
        <TextSizePicker
          variant="segmented"
          label="Density & Text Scale"
          value={size}
          onChange={(k) => setSize(k)}
        />
      </div>
    );
  },
};

import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Chip } from './Chip';

const meta: Meta<typeof Chip> = {
  title: 'Components/Chip',
  component: Chip,
  tags: ['autodocs'],
  args: {
    children: 'Design System',
    tone: 'primary',
    active: false,
    dismissible: false,
    disabled: false,
  },
};

export default meta;
type Story = StoryObj<typeof Chip>;

export const Playground: Story = {};

export const InteractiveFilterChips: Story = {
  render: () => {
    const initialTags = ['Bootstrap 6', 'Inter', 'Ocean Blue', 'TypeScript', 'Storybook'];
    const [selected, setSelected] = useState<string[]>(['Bootstrap 6', 'Inter']);
    const [tags, setTags] = useState<string[]>(initialTags);

    const toggle = (tag: string) => {
      setSelected((prev) =>
        prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
      );
    };

    return (
      <div className="d-flex flex-column gap-3">
        <div>
          <div className="small fw-semibold mb-2">Selectable Filter Chips</div>
          <div className="d-flex flex-wrap gap-2">
            {tags.map((tag) => (
              <Chip
                key={tag}
                tone="primary"
                active={selected.includes(tag)}
                dismissible
                onClick={() => toggle(tag)}
                onDismiss={() => setTags((prev) => prev.filter((t) => t !== tag))}
              >
                {tag}
              </Chip>
            ))}
          </div>
        </div>
        <div className="d-flex flex-wrap gap-2">
          <Chip tone="secondary" active>Selected Secondary</Chip>
          <Chip tone="inverse">Inverse Chip</Chip>
          <Chip disabled>Disabled</Chip>
        </div>
      </div>
    );
  },
};

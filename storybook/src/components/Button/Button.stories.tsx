import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button } from './Button';

const meta: Meta<typeof Button> = {
  title: 'Components/Button',
  component: Button,
  tags: ['autodocs'],
  argTypes: {
    variant: {
      control: 'select',
      options: ['solid', 'outline', 'subtle', 'text', 'link'],
    },
    tone: {
      control: 'select',
      options: ['primary', 'secondary', 'accent', 'info', 'inverse', 'success', 'warning', 'danger'],
    },
    size: {
      control: 'select',
      options: ['xs', 'sm', 'md', 'lg'],
    },
  },
  args: {
    children: 'Deploy Release',
    variant: 'solid',
    tone: 'primary',
    size: 'md',
    styled: false,
    loading: false,
    disabled: false,
  },
};

export default meta;
type Story = StoryObj<typeof Button>;

export const Playground: Story = {};

export const Variants: Story = {
  render: () => (
    <div className="d-flex flex-wrap gap-2 align-items-center">
      <Button variant="solid" tone="primary">Solid Primary</Button>
      <Button variant="outline" tone="primary">Outline Primary</Button>
      <Button variant="subtle" tone="primary">Subtle Primary</Button>
      <Button variant="text" tone="primary">Text Primary</Button>
      <Button variant="link" tone="primary">Link Primary</Button>
      <Button variant="solid" tone="primary" styled>Styled Depth</Button>
    </div>
  ),
};

export const PaletteTones: Story = {
  render: () => (
    <div className="d-flex flex-column gap-3">
      <div className="d-flex flex-wrap gap-2">
        <Button tone="primary">Primary (#0F4C75)</Button>
        <Button tone="secondary">Secondary (#3282B8)</Button>
        <Button tone="info">Info (#BBE1FA)</Button>
        <Button tone="inverse">Inverse (#1B262C)</Button>
        <Button tone="success">Success</Button>
        <Button tone="warning">Warning</Button>
        <Button tone="danger">Danger</Button>
      </div>
      <div className="d-flex flex-wrap gap-2">
        <Button variant="subtle" tone="primary">Subtle Primary</Button>
        <Button variant="subtle" tone="secondary">Subtle Secondary</Button>
        <Button variant="outline" tone="primary">Outline Primary</Button>
        <Button variant="outline" tone="secondary">Outline Secondary</Button>
        <Button variant="outline" tone="inverse">Outline Inverse</Button>
      </div>
    </div>
  ),
};

export const SizesAndStates: Story = {
  render: () => (
    <div className="d-flex flex-wrap gap-2 align-items-center">
      <Button size="xs">Extra Small</Button>
      <Button size="sm">Small</Button>
      <Button size="md">Medium</Button>
      <Button size="lg">Large</Button>
      <Button loading>Saving</Button>
      <Button disabled>Disabled</Button>
      <Button
        iconOnly
        variant="subtle"
        aria-label="Add item"
      >
        <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
          <path d="M8 2a.5.5 0 0 1 .5.5v5h5a.5.5 0 0 1 0 1h-5v5a.5.5 0 0 1-1 0v-5h-5a.5.5 0 0 1 0-1h5v-5A.5.5 0 0 1 8 2" />
        </svg>
      </Button>
    </div>
  ),
};

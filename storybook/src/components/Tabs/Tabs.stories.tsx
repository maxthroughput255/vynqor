import type { Meta, StoryObj } from '@storybook/react-vite';
import { Tabs } from './Tabs';

const sampleTabs = [
  {
    id: 'overview',
    label: 'Overview',
    content: (
      <p className="mb-0">
        Bootstrap 6.0 navigation tabs support <code>.nav-tabs</code>, <code>.nav-pills</code>, and{' '}
        <code>.nav-underline</code> with automatic theme token inheritance.
      </p>
    ),
  },
  {
    id: 'tokens',
    label: 'Color Tokens',
    content: (
      <p className="mb-0">
        Primary <code>#0F4C75</code>, Secondary <code>#3282B8</code>, Ink <code>#1B262C</code>,
        and Ice Mist <code>#BBE1FA</code>.
      </p>
    ),
  },
  {
    id: 'typography',
    label: 'Typography',
    content: (
      <p className="mb-0">
        Inter is set as both <code>--body-font-family</code> and <code>--heading-font-family</code>.
      </p>
    ),
  },
  {
    id: 'disabled',
    label: 'Archived',
    disabled: true,
    content: null,
  },
];

const meta: Meta<typeof Tabs> = {
  title: 'Components/Tabs',
  component: Tabs,
  tags: ['autodocs'],
  args: {
    items: sampleTabs,
    variant: 'tabs',
    tone: 'primary',
  },
};

export default meta;
type Story = StoryObj<typeof Tabs>;

export const Playground: Story = {};

export const AllVariants: Story = {
  render: () => (
    <div className="d-flex flex-column gap-4">
      <div>
        <div className="small fw-semibold mb-2">Tabs</div>
        <Tabs items={sampleTabs} variant="tabs" />
      </div>
      <div>
        <div className="small fw-semibold mb-2">Pills</div>
        <Tabs items={sampleTabs} variant="pills" />
      </div>
      <div>
        <div className="small fw-semibold mb-2">Underline</div>
        <Tabs items={sampleTabs} variant="underline" />
      </div>
    </div>
  ),
};

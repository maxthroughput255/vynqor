import type { Meta, StoryObj } from '@storybook/react-vite';
import { Badge } from './Badge';

const meta: Meta<typeof Badge> = {
  title: 'Components/Badge',
  component: Badge,
  tags: ['autodocs'],
  args: {
    children: 'Bootstrap 6.0',
    variant: 'solid',
    tone: 'primary',
    size: 'md',
    pill: false,
    dot: false,
  },
};

export default meta;
type Story = StoryObj<typeof Badge>;

export const Playground: Story = {};

export const VariantsAndTones: Story = {
  render: () => (
    <div className="d-flex flex-column gap-3">
      <div className="d-flex flex-wrap gap-2">
        <Badge tone="primary">Primary</Badge>
        <Badge tone="secondary">Secondary</Badge>
        <Badge tone="info">Ice Info</Badge>
        <Badge tone="inverse">Inverse</Badge>
        <Badge tone="success">Success</Badge>
        <Badge tone="warning">Warning</Badge>
        <Badge tone="danger">Danger</Badge>
      </div>
      <div className="d-flex flex-wrap gap-2">
        <Badge variant="subtle" tone="primary" pill dot>Active Build</Badge>
        <Badge variant="subtle" tone="secondary" pill>v6.0.0-alpha.2</Badge>
        <Badge variant="outline" tone="primary">Outline Primary</Badge>
        <Badge variant="outline" tone="inverse">Outline Inverse</Badge>
        <Badge variant="subtle" tone="success" size="lg" pill dot>Healthy</Badge>
      </div>
    </div>
  ),
};

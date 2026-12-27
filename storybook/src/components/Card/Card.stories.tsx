import type { Meta, StoryObj } from '@storybook/react-vite';
import { Card } from './Card';
import { Button } from '../Button/Button';
import { Badge } from '../Badge/Badge';

const meta: Meta<typeof Card> = {
  title: 'Components/Card',
  component: Card,
  tags: ['autodocs'],
  args: {
    title: 'Ocean Telemetry Cluster',
    subtitle: 'Updated 2 minutes ago',
    variant: 'default',
    tone: 'primary',
    header: 'System Status',
    children: 'Real-time metrics styled with Bootstrap 6.0 cards, Inter typography, and the Ocean Slate palette.',
  },
};

export default meta;
type Story = StoryObj<typeof Card>;

export const Playground: Story = {};

export const VariantsGrid: Story = {
  render: () => (
    <div className="row g-3">
      <div className="col-12 md:col-4">
        <Card
          tone="primary"
          header={
            <div className="d-flex justify-content-between align-items-center">
              <span>Solid Header</span>
              <Badge variant="subtle" tone="info" pill>Live</Badge>
            </div>
          }
          title="Primary Card"
          subtitle="Border & header in #0F4C75"
          footer={
            <div className="d-flex gap-2">
              <Button size="sm">Inspect</Button>
              <Button size="sm" variant="text">Logs</Button>
            </div>
          }
        >
          <p className="small mb-0">
            Uses Bootstrap 6&apos;s built-in <code>.theme-primary</code> token inheritance on header and border.
          </p>
        </Card>
      </div>

      <div className="col-12 md:col-4">
        <Card
          tone="primary"
          variant="subtle"
          header="Subtle Header (#BBE1FA)"
          title="Subtle Surface Card"
          subtitle="Soft ice-blue header tint"
          footer={<Button size="sm" variant="outline" tone="primary">Configure</Button>}
        >
          <p className="small mb-0">
            Uses <code>.card-subtle</code> for gentle contrast in light and dark modes.
          </p>
        </Card>
      </div>

      <div className="col-12 md:col-4">
        <Card
          tone="secondary"
          variant="subtle"
          header="Secondary Accent (#3282B8)"
          title="Release Pipeline"
          subtitle="Bootstrap 6.0.0-alpha.2"
          footer={<Button size="sm" tone="secondary">View Build</Button>}
        >
          <p className="small mb-0">
            Pairs Steel Azure (<code>#3282B8</code>) with Ink Slate (<code>#1B262C</code>) text.
          </p>
        </Card>
      </div>
    </div>
  ),
};

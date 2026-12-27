import type { Meta, StoryObj } from '@storybook/react-vite';
import { Progress, Spinner } from './Feedback';

const meta: Meta<typeof Progress> = {
  title: 'Components/Feedback',
  component: Progress,
  tags: ['autodocs'],
  args: {
    value: 68,
    tone: 'primary',
    showLabel: true,
    striped: false,
    animated: false,
  },
};

export default meta;
type Story = StoryObj<typeof Progress>;

export const ProgressPlayground: Story = {};

export const ProgressAndSpinners: Story = {
  render: () => (
    <div className="d-flex flex-column gap-4" style={{ maxWidth: '34rem' }}>
      <div className="d-flex flex-column gap-2">
        <Progress value={78} tone="primary" showLabel />
        <Progress value={54} tone="secondary" striped animated showLabel />
        <Progress value={90} tone="success" height="0.5rem" />
        <Progress value={35} tone="warning" height="0.5rem" />
      </div>
      <div className="d-flex flex-wrap align-items-center gap-3">
        <Spinner tone="primary" />
        <Spinner tone="secondary" />
        <Spinner tone="inverse" />
        <Spinner variant="grow" tone="primary" />
        <Spinner variant="grow" tone="secondary" size="sm" />
      </div>
    </div>
  ),
};

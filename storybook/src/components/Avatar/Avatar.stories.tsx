import type { Meta, StoryObj } from '@storybook/react-vite';
import { Avatar, AvatarStack } from './Avatar';

const meta: Meta<typeof Avatar> = {
  title: 'Components/Avatar',
  component: Avatar,
  tags: ['autodocs'],
  args: {
    initials: 'RD',
    size: 'md',
    tone: 'primary',
    subtle: false,
    status: 'online',
  },
};

export default meta;
type Story = StoryObj<typeof Avatar>;

export const Playground: Story = {};

export const SizesAndStatus: Story = {
  render: () => (
    <div className="d-flex flex-column gap-4">
      <div className="d-flex flex-wrap align-items-center gap-3">
        <Avatar size="xs" initials="XS" tone="primary" status="online" />
        <Avatar size="sm" initials="SM" tone="secondary" status="away" />
        <Avatar size="md" initials="MD" tone="primary" status="online" />
        <Avatar size="lg" initials="LG" tone="inverse" status="busy" />
        <Avatar size="xl" initials="XL" tone="primary" subtle status="offline" />
      </div>
      <div>
        <div className="small fw-semibold mb-2">Avatar Stack</div>
        <AvatarStack size="md">
          <Avatar initials="AK" tone="primary" />
          <Avatar initials="BL" tone="secondary" />
          <Avatar initials="CM" tone="inverse" />
          <Avatar initials="+5" tone="primary" subtle />
        </AvatarStack>
      </div>
    </div>
  ),
};

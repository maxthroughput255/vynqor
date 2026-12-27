import type { Meta, StoryObj } from '@storybook/react-vite';
import { UserProfileCard } from './UserProfileCard';

const meta: Meta<typeof UserProfileCard> = {
  title: 'Patterns/User Profile Card',
  component: UserProfileCard,
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof UserProfileCard>;

export const InkSidebar: Story = {
  render: () => (
    <div style={{ width: '16.5rem', backgroundColor: '#1B262C', padding: '1rem', borderRadius: '0.5rem' }}>
      <UserProfileCard
        displayName="Elena Rostova"
        roleName="Super Admin"
        badgeText="EMP-0001"
        subtitle="elena@oceanslate.io"
        surface="ink"
        onOpenProfile={() => {}}
        onSignOut={() => {}}
      />
    </div>
  ),
};

export const AutoSurfaceDrawer: Story = {
  render: () => (
    <div style={{ width: '17rem', padding: '1rem', backgroundColor: 'var(--bg-1)', borderRadius: '0.5rem' }}>
      <UserProfileCard
        displayName="Maya Patel"
        roleName="HR Director"
        badgeText="EMP-1002"
        subtitle="maya.patel@oceanslate.io"
        surface="auto"
        onOpenProfile={() => {}}
        onSignOut={() => {}}
      />
    </div>
  ),
};

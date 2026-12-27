import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { LoginCard } from './LoginCard';

const meta: Meta<typeof LoginCard> = {
  title: 'Patterns/Login Card',
  component: LoginCard,
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof LoginCard>;

export const Default: Story = {
  render: () => {
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    return (
      <div className="d-flex justify-content-center py-4">
        <LoginCard
          loading={loading}
          error={error}
          quickAccounts={[
            {
              label: 'Elena Rostova',
              role: 'Super Admin',
              identifier: 'elena.rostova',
              password: 'SamplePassword!1',
            },
            {
              label: 'Maya Patel',
              role: 'HR Director',
              identifier: 'maya.patel',
              password: 'SamplePassword!1',
            },
          ]}
          onSubmit={({ identifier }) => {
            setError(null);
            setLoading(true);
            setTimeout(() => {
              setLoading(false);
              if (identifier.toLowerCase().includes('invalid')) {
                setError('Invalid username/email or password.');
              }
            }, 600);
          }}
          footer="Need help accessing your account? Contact People Operations."
        />
      </div>
    );
  },
};

export const WithAuthenticationError: Story = {
  args: {
    defaultIdentifier: 'elena.rostova',
    error: 'Invalid username/email or password. Please verify your credentials.',
    onSubmit: () => {},
  },
};

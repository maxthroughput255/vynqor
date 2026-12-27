import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Alert } from './Alert';
import { Button } from '../Button/Button';

const meta: Meta<typeof Alert> = {
  title: 'Components/Alert',
  component: Alert,
  tags: ['autodocs'],
  args: {
    tone: 'primary',
    title: 'Ocean Slate Theme Active',
    children: 'All components inherit Inter typography and Bootstrap 6 semantic tokens.',
    dismissible: true,
  },
};

export default meta;
type Story = StoryObj<typeof Alert>;

export const Playground: Story = {};

export const AllTones: Story = {
  render: () => {
    const [visible, setVisible] = useState(true);

    return (
      <div className="d-flex flex-column gap-3">
        {visible ? (
          <Alert
            tone="primary"
            title="Primary Notice (#0F4C75 / #BBE1FA)"
            dismissible
            onClose={() => setVisible(false)}
          >
            This alert uses Bootstrap 6&apos;s subtle ice-blue tint and ocean foreground tokens.
          </Alert>
        ) : (
          <div>
            <Button size="sm" variant="outline" onClick={() => setVisible(true)}>
              Restore Dismissible Alert
            </Button>
          </div>
        )}
        <Alert tone="secondary" title="Secondary Update (#3282B8)">
          Synced design tokens across 12 UI primitives.
        </Alert>
        <Alert tone="info" title="Informational Tip">
          Toggle Light / Dark mode from the Storybook toolbar above.
        </Alert>
        <Alert tone="success" title="Build Passed">
          Bootstrap 6 SCSS compiled with zero warnings.
        </Alert>
        <Alert tone="warning" title="Alpha Notice">
          Built against bootstrap@6.0.0-alpha.2.
        </Alert>
        <Alert tone="danger" title="Validation Error">
          Please review highlighted form fields before continuing.
        </Alert>
      </div>
    );
  },
};

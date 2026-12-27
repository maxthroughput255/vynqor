import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Dialog } from './Dialog';
import { Button } from '../Button/Button';
import { TextField } from '../Form/FormControls';

const meta: Meta<typeof Dialog> = {
  title: 'Components/Dialog',
  component: Dialog,
  tags: ['autodocs'],
  args: {
    title: 'Create Design Token',
    size: 'md',
    animation: 'slide-down',
    scrollable: false,
    closeOnBackdropClick: true,
    open: false,
  },
};

export default meta;
type Story = StoryObj<typeof Dialog>;

export const InteractiveModal: Story = {
  render: (args) => {
    const [open, setOpen] = useState(false);

    return (
      <div>
        <Button onClick={() => setOpen(true)}>Open Bootstrap 6 Dialog</Button>
        <Dialog
          {...args}
          open={open}
          onClose={() => setOpen(false)}
          footer={
            <>
              <Button variant="subtle" tone="secondary" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button onClick={() => setOpen(false)}>Save Token</Button>
            </>
          }
        >
          <div className="d-flex flex-column gap-3">
            <p className="mb-0 small" style={{ color: 'var(--fg-2)' }}>
              Bootstrap 6 uses the native HTML <code>&lt;dialog&gt;</code> element with{' '}
              <code>showModal()</code>, <code>::backdrop</code> blur, and Escape-key support.
            </p>
            <TextField label="Token Name" defaultValue="--ds-ocean-accent" />
            <TextField label="Hex Value" defaultValue="#3282B8" />
          </div>
        </Dialog>
      </div>
    );
  },
};

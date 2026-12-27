import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Toast } from './Toast';
import { Button } from '../Button/Button';

const meta: Meta<typeof Toast> = {
  title: 'Components/Toast',
  component: Toast,
  tags: ['autodocs'],
  args: {
    open: true,
    title: 'Payroll Batch Approved',
    meta: 'Just now',
    tone: 'primary',
    children: 'December 2026 payroll for 284 employees has been queued for disbursement.',
  },
};

export default meta;
type Story = StoryObj<typeof Toast>;

export const InteractiveToasts: Story = {
  render: () => {
    const [openPrimary, setOpenPrimary] = useState(true);
    const [openSuccess, setOpenSuccess] = useState(true);

    return (
      <div className="d-flex flex-column gap-3">
        <div className="d-flex gap-2">
          <Button size="sm" variant="outline" onClick={() => { setOpenPrimary(true); setOpenSuccess(true); }}>
            Show Notifications
          </Button>
        </div>
        <Toast
          open={openPrimary}
          onClose={() => setOpenPrimary(false)}
          title="Payroll Batch Approved"
          meta="2 mins ago"
          tone="primary"
        >
          December 2026 payroll for 284 employees is ready for disbursement.
        </Toast>
        <Toast
          open={openSuccess}
          onClose={() => setOpenSuccess(false)}
          title="Leave Approved"
          meta="Just now"
          tone="success"
        >
          Liam O’Connor’s PTO (Dec 28–30) was approved by Maya Patel.
        </Toast>
      </div>
    );
  },
};

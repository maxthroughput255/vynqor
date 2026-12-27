import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Drawer } from './Drawer';
import { Button } from '../Button/Button';
import { TextField, SelectField } from '../Form/FormControls';

const meta: Meta<typeof Drawer> = {
  title: 'Components/Drawer',
  component: Drawer,
  tags: ['autodocs'],
  args: {
    open: false,
    title: 'New Leave Request',
    subtitle: 'EMP-1001 · Aarav Mehta',
    placement: 'end',
  },
};

export default meta;
type Story = StoryObj<typeof Drawer>;

export const SlideOverDrawer: Story = {
  render: (args) => {
    const [open, setOpen] = useState(false);

    return (
      <div>
        <Button onClick={() => setOpen(true)}>Open Leave Request Drawer</Button>
        <Drawer
          {...args}
          open={open}
          onClose={() => setOpen(false)}
          footer={
            <>
              <Button variant="subtle" tone="secondary" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button onClick={() => setOpen(false)}>Submit Request</Button>
            </>
          }
        >
          <SelectField
            label="Leave Type"
            options={[
              { value: 'annual', label: 'Annual Paid Leave (14 days left)' },
              { value: 'sick', label: 'Sick Leave (8 days left)' },
              { value: 'wfh', label: 'Work From Home' },
            ]}
          />
          <TextField label="Start Date" type="date" defaultValue="2026-12-28" />
          <TextField label="End Date" type="date" defaultValue="2026-12-30" />
          <TextField label="Reason / Handover Notes" placeholder="Coverage arranged with Kenji" />
        </Drawer>
      </div>
    );
  },
};

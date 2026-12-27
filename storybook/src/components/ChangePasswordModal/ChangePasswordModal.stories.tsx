import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { Button } from '../Button/Button';
import { ChangePasswordModal } from './ChangePasswordModal';

const meta: Meta<typeof ChangePasswordModal> = {
  title: 'Security & Auth/ChangePasswordModal',
  component: ChangePasswordModal,
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof ChangePasswordModal>;

export const Interactive: Story = {
  render: () => {
    const [open, setOpen] = useState(true);
    return (
      <>
        <Button onClick={() => setOpen(true)}>Change Password</Button>
        <ChangePasswordModal
          open={open}
          onClose={() => setOpen(false)}
          userName="Elena Rostova"
          onSubmit={() => setOpen(false)}
        />
      </>
    );
  },
};

import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button } from '../Button/Button';
import { SelectField, TextField } from '../Form/FormControls';
import { Modal, useModal, type ModalSize } from './Modal';

const meta: Meta<typeof Modal> = {
  title: 'Components/Modal',
  component: Modal,
  tags: ['autodocs'],
  args: {
    title: 'Employee Compensation Review',
    subtitle: 'Cycle Q4 2026 · Bootstrap 6 native <dialog>',
    size: 'md',
    animation: 'slide-down',
    backdrop: true,
    scrollable: false,
    open: false,
  },
};

export default meta;
type Story = StoryObj<typeof Modal>;

export const InteractiveModalSizes: Story = {
  render: (args) => {
    const modal = useModal(false);
    const [activeSize, setActiveSize] = useState<ModalSize>('md');
    const [staticBackdrop, setStaticBackdrop] = useState(false);

    const openWith = (size: ModalSize, isStatic = false) => {
      setActiveSize(size);
      setStaticBackdrop(isStatic);
      modal.openModal();
    };

    return (
      <div className="d-flex flex-wrap gap-2">
        <Button onClick={() => openWith('sm')}>Small Modal</Button>
        <Button onClick={() => openWith('md')}>Medium Modal</Button>
        <Button onClick={() => openWith('lg')}>Large Modal</Button>
        <Button variant="outline" tone="secondary" onClick={() => openWith('md', true)}>
          Static Backdrop (Bounce)
        </Button>
        <Button variant="subtle" tone="primary" onClick={() => openWith('fullscreen')}>
          Fullscreen Modal
        </Button>

        <Modal
          {...args}
          open={modal.isOpen}
          onClose={modal.closeModal}
          size={activeSize}
          backdrop={staticBackdrop ? 'static' : true}
          headerTone={staticBackdrop ? 'primary' : undefined}
          footer={
            <>
              <Button variant="subtle" tone="secondary" onClick={modal.closeModal}>
                Cancel
              </Button>
              <Button onClick={modal.closeModal}>Save Changes</Button>
            </>
          }
        >
          <div className="d-flex flex-column gap-3">
            <p className="small mb-0" style={{ color: 'var(--fg-2)' }}>
              {staticBackdrop
                ? 'Static backdrop enabled: clicking outside triggers Bootstrap 6’s bounce feedback instead of closing.'
                : 'Built on Bootstrap 6.0 native <dialog> with blurred ::backdrop, keyboard Escape support, and Ocean Slate styling.'}
            </p>
            <TextField label="Employee" defaultValue="Aarav Mehta (EMP-1001)" readOnly />
            <SelectField
              label="Adjustment Type"
              options={[
                { value: 'merit', label: 'Annual Merit Increase (+6%)' },
                { value: 'promo', label: 'Promotion Band Adjustment (+12%)' },
                { value: 'bonus', label: 'One-Time Spot Bonus' },
              ]}
            />
            <TextField label="Effective Date" type="date" defaultValue="2027-01-01" />
          </div>
        </Modal>
      </div>
    );
  },
};

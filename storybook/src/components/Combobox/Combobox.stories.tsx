import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Combobox } from './Combobox';

const departmentOptions = [
  { value: 'eng', label: 'Engineering', description: 'Platform, Core & Frontend' },
  { value: 'hr', label: 'HR & Talent', description: 'People Ops & Recruiting' },
  { value: 'design', label: 'Product Design', description: 'UX, UI & Research' },
  { value: 'finance', label: 'Finance & Payroll', description: 'Accounting & Compliance' },
  { value: 'ops', label: 'Workplace Ops', description: 'Facilities & IT' },
];

const meta: Meta<typeof Combobox> = {
  title: 'Components/Combobox',
  component: Combobox,
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof Combobox>;

export const MultiSelectDepartments: Story = {
  render: () => {
    const [selected, setSelected] = useState<string[]>(['eng', 'hr']);

    return (
      <div style={{ maxWidth: '30rem', minHeight: '19rem' }}>
        <Combobox
          label="Assign Policy to Departments"
          options={departmentOptions}
          value={selected}
          onChange={setSelected}
          placeholder="Search departments..."
          helperText="Type to filter or press Backspace to remove the last chip."
        />
      </div>
    );
  },
};

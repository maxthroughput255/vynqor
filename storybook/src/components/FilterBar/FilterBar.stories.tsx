import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { FilterBar, type FilterChipItem } from './FilterBar';
import { Button } from '../Button/Button';

const meta: Meta<typeof FilterBar> = {
  title: 'HRMS/FilterBar',
  component: FilterBar,
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof FilterBar>;

export const DirectoryFilters: Story = {
  render: () => {
    const [search, setSearch] = useState('');
    const [department, setDepartment] = useState('Engineering');
    const [status, setStatus] = useState('all');

    const activeFilters: FilterChipItem[] = [
      ...(department !== 'all' ? [{ key: 'department', label: 'Department', value: department }] : []),
      ...(status !== 'all' ? [{ key: 'status', label: 'Status', value: status }] : []),
    ];

    return (
      <FilterBar
        searchValue={search}
        onSearchChange={setSearch}
        filters={[
          {
            id: 'dept',
            label: 'Department',
            value: department,
            onChange: setDepartment,
            options: [
              { value: 'all', label: 'All Departments' },
              { value: 'Engineering', label: 'Engineering' },
              { value: 'HR & Talent', label: 'HR & Talent' },
              { value: 'Design', label: 'Design' },
            ],
          },
          {
            id: 'status',
            label: 'Attendance Status',
            value: status,
            onChange: setStatus,
            options: [
              { value: 'all', label: 'All Statuses' },
              { value: 'Present', label: 'Present' },
              { value: 'Remote', label: 'Remote' },
              { value: 'On Leave', label: 'On Leave' },
            ],
          },
        ]}
        activeFilters={activeFilters}
        onRemoveFilter={(key) => {
          if (key === 'department') setDepartment('all');
          if (key === 'status') setStatus('all');
        }}
        onClearAll={() => {
          setSearch('');
          setDepartment('all');
          setStatus('all');
        }}
        actions={<Button size="sm">Export CSV</Button>}
      />
    );
  },
};

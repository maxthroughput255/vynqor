import type { Meta, StoryObj } from '@storybook/react-vite';
import { Badge } from '../Badge/Badge';
import { DetailList } from './DetailList';

const meta: Meta<typeof DetailList> = {
  title: 'Components/DetailList',
  component: DetailList,
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof DetailList>;

export const EmployeeAndPayrollDetails: Story = {
  render: () => (
    <div className="d-flex flex-column gap-4" style={{ maxWidth: '42rem' }}>
      <DetailList
        title="Employee Profile Summary"
        columns={2}
        items={[
          { label: 'Employee ID', value: 'EMP-1001' },
          { label: 'Department', value: <Badge variant="subtle" tone="secondary" pill>Engineering</Badge> },
          { label: 'Role', value: 'Staff Frontend Engineer' },
          { label: 'Location', value: 'Bengaluru' },
          { label: 'Base Compensation', value: '$142,000 / yr' },
          { label: 'Manager', value: 'Kenji Takahashi' },
          { label: 'Email', value: 'aarav.mehta@oceanslate.io', fullWidth: true },
        ]}
      />
    </div>
  ),
};

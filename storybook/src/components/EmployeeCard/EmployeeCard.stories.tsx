import type { Meta, StoryObj } from '@storybook/react-vite';
import { EmployeeCard } from './EmployeeCard';

const meta: Meta<typeof EmployeeCard> = {
  title: 'HRMS/EmployeeCard',
  component: EmployeeCard,
  tags: ['autodocs'],
  args: {
    name: 'Maya Patel',
    role: 'People Operations Lead',
    department: 'HR & Talent',
    employeeId: 'EMP-1002',
    email: 'maya.patel@oceanslate.io',
    location: 'New York (Hybrid)',
    manager: 'Elena Rossi',
    status: 'online',
    tags: ['Onboarding', 'Benefits', 'DEI'],
  },
};

export default meta;
type Story = StoryObj<typeof EmployeeCard>;

export const Playground: Story = {};

export const DirectoryGrid: Story = {
  render: () => (
    <div className="row g-3">
      <div className="col-12 md:col-4">
        <EmployeeCard
          name="Aarav Mehta"
          role="Staff Frontend Engineer"
          department="Engineering"
          employeeId="EMP-1001"
          email="aarav.mehta@oceanslate.io"
          location="Bengaluru"
          manager="Kenji Takahashi"
          status="online"
          departmentTone="primary"
          tags={['Design Systems', 'React 19']}
          onViewProfile={() => {}}
          onMessage={() => {}}
        />
      </div>
      <div className="col-12 md:col-4">
        <EmployeeCard
          name="Maya Patel"
          role="People Operations Lead"
          department="HR & Talent"
          employeeId="EMP-1002"
          email="maya.patel@oceanslate.io"
          location="Remote (US)"
          manager="VP People"
          status="away"
          departmentTone="secondary"
          tags={['Leave Policy', 'HRIS']}
          onViewProfile={() => {}}
          onMessage={() => {}}
        />
      </div>
      <div className="col-12 md:col-4">
        <EmployeeCard
          name="Liam O’Connor"
          role="Product Designer"
          department="Design"
          employeeId="EMP-1003"
          email="liam.oconnor@oceanslate.io"
          location="Dublin"
          manager="Aarav Mehta"
          status="busy"
          departmentTone="info"
          tags={['Figma', 'Accessibility']}
          onViewProfile={() => {}}
          onMessage={() => {}}
        />
      </div>
    </div>
  ),
};

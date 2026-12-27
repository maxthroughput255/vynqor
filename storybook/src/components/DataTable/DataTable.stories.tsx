import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { DataTable, type DataTableColumn } from './DataTable';
import { Avatar } from '../Avatar/Avatar';
import { Badge } from '../Badge/Badge';
import { Button } from '../Button/Button';
import { Drawer } from '../Drawer/Drawer';
import { AttendanceStatusBadge, type HRMSStatus } from '../HRMS/HRMSWidgets';

interface EmployeeRecord {
  id: string;
  name: string;
  initials: string;
  email: string;
  role: string;
  department: string;
  location: string;
  status: HRMSStatus;
  salary: string;
}

const employees: EmployeeRecord[] = [
  { id: 'EMP-1001', name: 'Aarav Mehta', initials: 'AM', email: 'aarav.mehta@oceanslate.io', role: 'Staff Frontend Engineer', department: 'Engineering', location: 'Bengaluru', status: 'present', salary: '$142,000' },
  { id: 'EMP-1002', name: 'Maya Patel', initials: 'MP', email: 'maya.patel@oceanslate.io', role: 'People Operations Lead', department: 'HR & Talent', location: 'Remote (US)', status: 'remote', salary: '$118,000' },
  { id: 'EMP-1003', name: 'Liam O’Connor', initials: 'LO', email: 'liam.oconnor@oceanslate.io', role: 'Product Designer', department: 'Design', location: 'Dublin', status: 'on-leave', salary: '$110,000' },
  { id: 'EMP-1004', name: 'Sofia Alvarez', initials: 'SA', email: 'sofia.alvarez@oceanslate.io', role: 'Payroll Specialist', department: 'Finance', location: 'Madrid', status: 'present', salary: '$94,000' },
  { id: 'EMP-1005', name: 'Kenji Takahashi', initials: 'KT', email: 'kenji.takahashi@oceanslate.io', role: 'Engineering Manager', department: 'Engineering', location: 'Tokyo', status: 'remote', salary: '$165,000' },
  { id: 'EMP-1006', name: 'Nadia Brooks', initials: 'NB', email: 'nadia.brooks@oceanslate.io', role: 'Technical Recruiter', department: 'HR & Talent', location: 'London', status: 'half-day', salary: '$88,000' },
  { id: 'EMP-1007', name: 'Daniel Kim', initials: 'DK', email: 'daniel.kim@oceanslate.io', role: 'Platform Engineer', department: 'Engineering', location: 'Toronto', status: 'onboarding', salary: '$128,000' },
  { id: 'EMP-1008', name: 'Elena Rossi', initials: 'ER', email: 'elena.rossi@oceanslate.io', role: 'HR Business Partner', department: 'HR & Talent', location: 'Milan', status: 'present', salary: '$104,000' },
];

const columns: DataTableColumn<EmployeeRecord>[] = [
  {
    key: 'name',
    header: 'Employee',
    sortValue: (r) => r.name,
    render: (r) => (
      <div className="d-flex align-items-center gap-2">
        <Avatar size="sm" initials={r.initials} tone="primary" />
        <div>
          <div className="fw-semibold">{r.name}</div>
          <div className="small" style={{ color: 'var(--fg-3)' }}>{r.email}</div>
        </div>
      </div>
    ),
  },
  {
    key: 'id',
    header: 'ID',
    sortValue: (r) => r.id,
    render: (r) => <span className="small fw-semibold">{r.id}</span>,
  },
  {
    key: 'department',
    header: 'Department',
    sortValue: (r) => r.department,
    render: (r) => (
      <div>
        <Badge variant="subtle" tone="secondary" pill>{r.department}</Badge>
        <div className="small mt-1" style={{ color: 'var(--fg-3)' }}>{r.role}</div>
      </div>
    ),
  },
  {
    key: 'location',
    header: 'Location',
    sortValue: (r) => r.location,
    render: (r) => <span className="small">{r.location}</span>,
  },
  {
    key: 'status',
    header: 'Attendance',
    sortValue: (r) => r.status,
    render: (r) => <AttendanceStatusBadge status={r.status} />,
  },
];

const meta: Meta<typeof DataTable<EmployeeRecord>> = {
  title: 'HRMS/DataTable',
  component: DataTable,
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof DataTable<EmployeeRecord>>;

export const EmployeeDirectory: Story = {
  render: () => {
    const [activeEmployee, setActiveEmployee] = useState<EmployeeRecord | null>(null);

    return (
      <>
        <DataTable
          title="Employee Directory"
          data={employees}
          columns={columns}
          getRowKey={(r) => r.id}
          searchable
          searchPlaceholder="Search name, role, or department..."
          selectable
          pageSize={5}
          onRowClick={(row) => setActiveEmployee(row)}
          toolbarActions={
            <Button size="sm" variant="solid" tone="primary">
              + Add Employee
            </Button>
          }
        />

        <Drawer
          open={Boolean(activeEmployee)}
          onClose={() => setActiveEmployee(null)}
          title={activeEmployee?.name ?? ''}
          subtitle={activeEmployee ? `${activeEmployee.id} · ${activeEmployee.role}` : ''}
          footer={
            <>
              <Button variant="subtle" tone="secondary" onClick={() => setActiveEmployee(null)}>
                Close
              </Button>
              <Button onClick={() => setActiveEmployee(null)}>Edit Record</Button>
            </>
          }
        >
          {activeEmployee && (
            <div className="d-flex flex-column gap-3">
              <div className="d-flex align-items-center gap-3">
                <Avatar size="xl" initials={activeEmployee.initials} tone="primary" />
                <div>
                  <div className="fw-bold fs-5">{activeEmployee.name}</div>
                  <div className="small" style={{ color: 'var(--fg-2)' }}>{activeEmployee.email}</div>
                  <div className="mt-2">
                    <AttendanceStatusBadge status={activeEmployee.status} />
                  </div>
                </div>
              </div>
              <div className="card">
                <div className="card-body small d-flex flex-column gap-2">
                  <div className="d-flex justify-content-between">
                    <span style={{ color: 'var(--fg-3)' }}>Department</span>
                    <span className="fw-semibold">{activeEmployee.department}</span>
                  </div>
                  <div className="d-flex justify-content-between">
                    <span style={{ color: 'var(--fg-3)' }}>Location</span>
                    <span className="fw-semibold">{activeEmployee.location}</span>
                  </div>
                  <div className="d-flex justify-content-between">
                    <span style={{ color: 'var(--fg-3)' }}>Annual Compensation</span>
                    <span className="fw-semibold">{activeEmployee.salary}</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </Drawer>
      </>
    );
  },
};

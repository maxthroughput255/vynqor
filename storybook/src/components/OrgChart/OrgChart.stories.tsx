import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Avatar } from '../Avatar/Avatar';
import { Badge } from '../Badge/Badge';
import { Button } from '../Button/Button';
import { Drawer } from '../Drawer/Drawer';
import { OrgChart, type OrgNodeData } from './OrgChart';

const orgTree: OrgNodeData = {
  id: 'ceo',
  name: 'Elena Rostova',
  role: 'Chief Executive Officer',
  department: 'Executive',
  employeeId: 'EMP-0001',
  location: 'New York HQ',
  email: 'elena@oceanslate.io',
  status: 'online',
  tone: 'inverse',
  children: [
    {
      id: 'vp-eng',
      name: 'Kenji Takahashi',
      role: 'VP of Engineering',
      department: 'Engineering',
      employeeId: 'EMP-0102',
      location: 'Tokyo',
      email: 'kenji@oceanslate.io',
      status: 'online',
      tone: 'primary',
      children: [
        {
          id: 'staff-fe',
          name: 'Aarav Mehta',
          role: 'Staff Frontend Engineer',
          department: 'Engineering',
          employeeId: 'EMP-1001',
          location: 'Bengaluru',
          email: 'aarav.mehta@oceanslate.io',
          status: 'online',
          tone: 'primary',
          children: [
            {
              id: 'fe-1',
              name: 'Daniel Kim',
              role: 'Platform Engineer',
              department: 'Engineering',
              employeeId: 'EMP-1007',
              location: 'Toronto',
              status: 'away',
              tone: 'secondary',
            },
            {
              id: 'fe-2',
              name: 'Lucas Weber',
              role: 'Site Reliability Engineer',
              department: 'Engineering',
              employeeId: 'EMP-1011',
              location: 'Berlin',
              status: 'online',
              tone: 'secondary',
            },
          ],
        },
        {
          id: 'des-lead',
          name: 'Liam O’Connor',
          role: 'Lead Product Designer',
          department: 'Design',
          employeeId: 'EMP-1003',
          location: 'Dublin',
          status: 'busy',
          tone: 'info',
          children: [
            {
              id: 'ux-1',
              name: 'Priya Nair',
              role: 'UX Researcher',
              department: 'Design',
              employeeId: 'EMP-1010',
              location: 'Bengaluru',
              status: 'online',
              tone: 'info',
            },
          ],
        },
      ],
    },
    {
      id: 'vp-people',
      name: 'Maya Patel',
      role: 'Head of People Ops',
      department: 'HR & Talent',
      employeeId: 'EMP-1002',
      location: 'Remote (US)',
      email: 'maya.patel@oceanslate.io',
      status: 'online',
      tone: 'secondary',
      children: [
        {
          id: 'rec-1',
          name: 'Nadia Brooks',
          role: 'Technical Recruiter',
          department: 'HR & Talent',
          employeeId: 'EMP-1006',
          location: 'London',
          status: 'away',
          tone: 'secondary',
        },
        {
          id: 'hrbp-1',
          name: 'Sofia Alvarez',
          role: 'Payroll Specialist',
          department: 'Finance',
          employeeId: 'EMP-1004',
          location: 'Madrid',
          status: 'online',
          tone: 'primary',
        },
      ],
    },
  ],
};

const meta: Meta<typeof OrgChart> = {
  title: 'HRMS/OrgChart & Employee Tree',
  component: OrgChart,
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof OrgChart>;

export const InteractiveOrgChart: Story = {
  render: () => {
    const [selected, setSelected] = useState<OrgNodeData | null>(null);

    return (
      <>
        <OrgChart
          title="OceanSlate Organization Chart"
          subtitle="Switch between Org Chart diagram and indented Employee Tree View, or click any employee"
          data={orgTree}
          defaultView="chart"
          defaultExpandDepth={3}
          selectedId={selected?.id}
          onSelectNode={(node) => setSelected(node)}
        />

        <Drawer
          open={Boolean(selected)}
          onClose={() => setSelected(null)}
          title={selected?.name ?? ''}
          subtitle={selected ? `${selected.employeeId ?? ''} · ${selected.role}` : ''}
          footer={<Button onClick={() => setSelected(null)}>Close</Button>}
        >
          {selected && (
            <div className="d-flex flex-column gap-3">
              <div className="d-flex align-items-center gap-3">
                <Avatar
                  size="xl"
                  initials={selected.name.split(' ').map((p) => p[0]).slice(0, 2).join('')}
                  tone={selected.tone ?? 'primary'}
                  status={selected.status}
                />
                <div>
                  <div className="fw-bold fs-5">{selected.name}</div>
                  <div className="small" style={{ color: 'var(--fg-2)' }}>{selected.role}</div>
                  <div className="mt-2">
                    <Badge variant="subtle" tone={selected.tone ?? 'primary'} pill>
                      {selected.department}
                    </Badge>
                  </div>
                </div>
              </div>
              <div className="card">
                <div className="card-body small d-flex flex-column gap-2">
                  {selected.location && (
                    <div className="d-flex justify-content-between">
                      <span style={{ color: 'var(--fg-3)' }}>Location</span>
                      <span className="fw-semibold">{selected.location}</span>
                    </div>
                  )}
                  {selected.email && (
                    <div className="d-flex justify-content-between">
                      <span style={{ color: 'var(--fg-3)' }}>Email</span>
                      <span className="fw-semibold">{selected.email}</span>
                    </div>
                  )}
                  <div className="d-flex justify-content-between">
                    <span style={{ color: 'var(--fg-3)' }}>Direct Reports</span>
                    <span className="fw-semibold">{selected.children?.length ?? 0}</span>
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

export const EmployeeTreeView: Story = {
  render: () => {
    const [selectedId, setSelectedId] = useState('staff-fe');

    return (
      <OrgChart
        title="Employee Reporting Tree View"
        subtitle="Compact indented directory tree with direct-report counts"
        data={orgTree}
        defaultView="tree"
        defaultExpandDepth={3}
        selectedId={selectedId}
        onSelectNode={(n) => setSelectedId(n.id)}
      />
    );
  },
};

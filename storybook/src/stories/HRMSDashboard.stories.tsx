import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Avatar } from '../components/Avatar/Avatar';
import { Badge } from '../components/Badge/Badge';
import { Button } from '../components/Button/Button';
import { DataTable, type DataTableColumn } from '../components/DataTable/DataTable';
import { Dialog } from '../components/Dialog/Dialog';
import { Drawer } from '../components/Drawer/Drawer';
import { SelectField, TextField } from '../components/Form/FormControls';
import { AttendanceStatusBadge, LeaveBalanceCard, type HRMSStatus } from '../components/HRMS/HRMSWidgets';
import { Navbar } from '../components/Navbar/Navbar';
import { Breadcrumb, Stepper } from '../components/Navigation/Navigation';
import { SidebarNav } from '../components/SidebarNav/SidebarNav';
import { StatCard } from '../components/StatCard/StatCard';
import { Timeline } from '../components/Timeline/Timeline';
import { Toast } from '../components/Toast/Toast';

interface EmployeeRow {
  id: string;
  name: string;
  initials: string;
  role: string;
  department: string;
  location: string;
  status: HRMSStatus;
}

const directoryData: EmployeeRow[] = [
  { id: 'EMP-1001', name: 'Aarav Mehta', initials: 'AM', role: 'Staff Frontend Engineer', department: 'Engineering', location: 'Bengaluru', status: 'present' },
  { id: 'EMP-1002', name: 'Maya Patel', initials: 'MP', role: 'People Operations Lead', department: 'HR & Talent', location: 'Remote (US)', status: 'remote' },
  { id: 'EMP-1003', name: 'Liam O’Connor', initials: 'LO', role: 'Product Designer', department: 'Design', location: 'Dublin', status: 'on-leave' },
  { id: 'EMP-1004', name: 'Sofia Alvarez', initials: 'SA', role: 'Payroll Specialist', department: 'Finance', location: 'Madrid', status: 'present' },
  { id: 'EMP-1005', name: 'Daniel Kim', initials: 'DK', role: 'Platform Engineer', department: 'Engineering', location: 'Toronto', status: 'onboarding' },
];

const HRMSWorkspace = () => {
  const [navId, setNavId] = useState('directory');
  const [selectedEmp, setSelectedEmp] = useState<EmployeeRow | null>(null);
  const [leaveModalOpen, setLeaveModalOpen] = useState(false);
  const [toastOpen, setToastOpen] = useState(false);

  const columns: DataTableColumn<EmployeeRow>[] = [
    {
      key: 'name',
      header: 'Employee',
      sortValue: (r) => r.name,
      render: (r) => (
        <div className="d-flex align-items-center gap-2">
          <Avatar size="sm" initials={r.initials} tone="primary" />
          <div>
            <div className="fw-semibold">{r.name}</div>
            <div className="small" style={{ color: 'var(--fg-3)' }}>{r.role}</div>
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
      render: (r) => <Badge variant="subtle" tone="secondary" pill>{r.department}</Badge>,
    },
    {
      key: 'location',
      header: 'Location',
      sortValue: (r) => r.location,
      render: (r) => <span className="small">{r.location}</span>,
    },
    {
      key: 'status',
      header: 'Today',
      sortValue: (r) => r.status,
      render: (r) => <AttendanceStatusBadge status={r.status} />,
    },
  ];

  return (
    <div className="d-flex flex-column gap-3">
      <Navbar
        brand="Vynqor"
        tone="primary"
        links={[
          { label: 'People Ops', href: '#people', active: true },
          { label: 'Payroll', href: '#payroll' },
          { label: 'Recruiting', href: '#recruiting' },
        ]}
        actions={
          <div className="d-flex align-items-center gap-2">
            <Button size="sm" variant="subtle" tone="info" onClick={() => setLeaveModalOpen(true)}>
              + Request Leave
            </Button>
            <Avatar size="sm" initials="MP" tone="secondary" status="online" />
          </div>
        }
      />

      <div className="d-flex flex-column lg:flex-row gap-4 align-items-stretch">
        <SidebarNav
          tone="ink"
          header={<div className="fw-bold small text-uppercase" style={{ letterSpacing: '0.06em' }}>HRMS Workspace</div>}
          sections={[
            {
              title: 'People',
              items: [
                { id: 'overview', label: 'Overview', active: navId === 'overview' },
                { id: 'directory', label: 'Directory', badge: 284, active: navId === 'directory' },
                { id: 'onboarding', label: 'Onboarding', badge: 6, active: navId === 'onboarding' },
              ],
            },
            {
              title: 'Time & Pay',
              items: [
                { id: 'leave', label: 'Leave Requests', badge: 4, active: navId === 'leave' },
                { id: 'payroll', label: 'Payroll', active: navId === 'payroll' },
              ],
            },
          ]}
          onSelect={setNavId}
        />

        <main className="flex-grow-1 d-flex flex-column gap-4 min-w-0">
          <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
            <div>
              <Breadcrumb
                items={[
                  { label: 'Vynqor', href: '#home' },
                  { label: 'Workforce', href: '#workforce' },
                  { label: 'Employee Directory' },
                ]}
              />
              <h2 className="fw-extrabold mb-0 mt-1">People Operations</h2>
            </div>
            <Button onClick={() => setLeaveModalOpen(true)}>New Leave Request</Button>
          </div>

          <div className="row g-3">
            <div className="col-12 sm:col-4">
              <StatCard label="Active Workforce" value="284" delta="+3.6%" deltaDirection="up" helperText="Click any row below" tone="primary" />
            </div>
            <div className="col-12 sm:col-4">
              <StatCard label="Present / Remote" value="96.1%" delta="273 active" deltaDirection="up" helperText="11 on planned leave" tone="secondary" />
            </div>
            <div className="col-12 sm:col-4">
              <StatCard label="Pending Approvals" value="4" delta="Due today" deltaDirection="neutral" helperText="Leave & expense items" tone="info" />
            </div>
          </div>

          <DataTable
            title="Team Members"
            data={directoryData}
            columns={columns}
            getRowKey={(r) => r.id}
            searchable
            selectable
            pageSize={5}
            onRowClick={(emp) => setSelectedEmp(emp)}
          />

          <div className="row g-3">
            <div className="col-12 xl:col-6">
              <LeaveBalanceCard
                quotas={[
                  { id: 'annual', type: 'Annual Paid Leave', used: 6, total: 20, tone: 'primary' },
                  { id: 'sick', type: 'Sick & Wellness', used: 2, total: 10, tone: 'secondary' },
                ]}
                onRequestLeave={() => setLeaveModalOpen(true)}
              />
            </div>
            <div className="col-12 xl:col-6">
              <div className="card h-100">
                <div className="card-header fw-bold">Recent HR Audit Log</div>
                <div className="card-body">
                  <Timeline
                    events={[
                      { id: '1', title: 'New Hire Onboarding Started', statusLabel: 'Onboarding', timestamp: 'Today, 10:15 AM', actor: 'Maya Patel', tone: 'primary' },
                      { id: '2', title: 'Annual Leave Approved', statusLabel: 'Approved', timestamp: 'Yesterday', actor: 'Aarav Mehta', tone: 'success' },
                    ]}
                  />
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>

      <Drawer
        open={Boolean(selectedEmp)}
        onClose={() => setSelectedEmp(null)}
        title={selectedEmp?.name ?? ''}
        subtitle={selectedEmp ? `${selectedEmp.id} · ${selectedEmp.department}` : ''}
        footer={<Button onClick={() => setSelectedEmp(null)}>Done</Button>}
      >
        {selectedEmp && (
          <div className="d-flex flex-column gap-3">
            <div className="d-flex align-items-center gap-3">
              <Avatar size="lg" initials={selectedEmp.initials} tone="primary" />
              <div>
                <div className="fw-bold">{selectedEmp.role}</div>
                <div className="small" style={{ color: 'var(--fg-3)' }}>{selectedEmp.location}</div>
              </div>
            </div>
            <Stepper
              orientation="vertical"
              steps={[
                { id: '1', title: 'Profile Verified', subtitle: 'Completed', completed: true },
                { id: '2', title: 'Payroll & Benefits Active', subtitle: 'Enrolled', completed: true },
                { id: '3', title: 'Q4 Performance Review', subtitle: 'Scheduled', current: true },
              ]}
            />
          </div>
        )}
      </Drawer>

      <Dialog
        open={leaveModalOpen}
        onClose={() => setLeaveModalOpen(false)}
        title="Submit Leave Request"
        footer={
          <>
            <Button variant="subtle" tone="secondary" onClick={() => setLeaveModalOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                setLeaveModalOpen(false);
                setToastOpen(true);
              }}
            >
              Submit Request
            </Button>
          </>
        }
      >
        <div className="d-flex flex-column gap-3">
          <SelectField
            label="Leave Policy"
            options={[
              { value: 'annual', label: 'Annual Paid Leave' },
              { value: 'sick', label: 'Sick Leave' },
              { value: 'parental', label: 'Parental Leave' },
            ]}
          />
          <TextField label="From" type="date" defaultValue="2026-12-28" />
          <TextField label="To" type="date" defaultValue="2026-12-30" />
        </div>
      </Dialog>

      {toastOpen && (
        <div style={{ position: 'fixed', bottom: '1.25rem', right: '1.25rem', zIndex: 1080 }}>
          <Toast
            open={toastOpen}
            onClose={() => setToastOpen(false)}
            title="Leave Request Submitted"
            meta="Just now"
            tone="success"
          >
            Your manager has been notified for approval.
          </Toast>
        </div>
      )}
    </div>
  );
};

const meta: Meta<typeof HRMSWorkspace> = {
  title: 'HRMS/Full Workspace',
  component: HRMSWorkspace,
  parameters: {
    layout: 'fullscreen',
  },
};

export default meta;
type Story = StoryObj<typeof HRMSWorkspace>;

export const PeopleOperations: Story = {};

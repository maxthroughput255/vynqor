import { useMemo, useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import type { ColDef, ICellRendererParams } from 'ag-grid-community';
import { Avatar } from '../Avatar/Avatar';
import { Badge } from '../Badge/Badge';
import { Button } from '../Button/Button';
import { TextField, SelectField } from '../Form/FormControls';
import { AttendanceStatusBadge, type HRMSStatus } from '../HRMS/HRMSWidgets';
import { Modal, useModal } from '../Modal/Modal';
import { DataGrid } from './DataGrid';

interface EmployeeGridRow {
  id: string;
  name: string;
  initials: string;
  department: string;
  role: string;
  location: string;
  salary: number;
  status: HRMSStatus;
  joinDate: string;
}

const initialRows: EmployeeGridRow[] = [
  { id: 'EMP-1001', name: 'Aarav Mehta', initials: 'AM', department: 'Engineering', role: 'Staff Frontend Engineer', location: 'Bengaluru', salary: 142000, status: 'present', joinDate: '2022-03-14' },
  { id: 'EMP-1002', name: 'Maya Patel', initials: 'MP', department: 'HR & Talent', role: 'People Operations Lead', location: 'New York', salary: 118000, status: 'remote', joinDate: '2021-08-02' },
  { id: 'EMP-1003', name: 'Liam O’Connor', initials: 'LO', department: 'Design', role: 'Product Designer', location: 'Dublin', salary: 110000, status: 'on-leave', joinDate: '2023-01-19' },
  { id: 'EMP-1004', name: 'Sofia Alvarez', initials: 'SA', department: 'Finance', role: 'Payroll Specialist', location: 'Madrid', salary: 94000, status: 'present', joinDate: '2022-11-07' },
  { id: 'EMP-1005', name: 'Kenji Takahashi', initials: 'KT', department: 'Engineering', role: 'Engineering Manager', location: 'Tokyo', salary: 165000, status: 'remote', joinDate: '2020-05-11' },
  { id: 'EMP-1006', name: 'Nadia Brooks', initials: 'NB', department: 'HR & Talent', role: 'Technical Recruiter', location: 'London', salary: 88000, status: 'half-day', joinDate: '2024-02-26' },
  { id: 'EMP-1007', name: 'Daniel Kim', initials: 'DK', department: 'Engineering', role: 'Platform Engineer', location: 'Toronto', salary: 128000, status: 'onboarding', joinDate: '2026-12-01' },
  { id: 'EMP-1008', name: 'Elena Rossi', initials: 'ER', department: 'HR & Talent', role: 'HR Business Partner', location: 'Milan', salary: 104000, status: 'present', joinDate: '2023-07-10' },
  { id: 'EMP-1009', name: 'Marcus Vance', initials: 'MV', department: 'Finance', role: 'Compensation Analyst', location: 'Chicago', salary: 109000, status: 'present', joinDate: '2024-06-15' },
  { id: 'EMP-1010', name: 'Priya Nair', initials: 'PN', department: 'Design', role: 'UX Researcher', location: 'Bengaluru', salary: 98000, status: 'remote', joinDate: '2023-09-18' },
  { id: 'EMP-1011', name: 'Lucas Weber', initials: 'LW', department: 'Engineering', role: 'Site Reliability Engineer', location: 'Berlin', salary: 136000, status: 'present', joinDate: '2022-04-22' },
  { id: 'EMP-1012', name: 'Chloe Martin', initials: 'CM', department: 'Operations', role: 'Workplace Manager', location: 'Paris', salary: 91000, status: 'present', joinDate: '2021-10-04' },
];

const meta: Meta<typeof DataGrid<EmployeeGridRow>> = {
  title: 'Data Grid/AG Grid Community',
  component: DataGrid,
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof DataGrid<EmployeeGridRow>>;

export const HRMSDirectoryGrid: Story = {
  render: () => {
    const [rows, setRows] = useState<EmployeeGridRow[]>(initialRows);
    const [selectedRows, setSelectedRows] = useState<EmployeeGridRow[]>([]);
    const addModal = useModal(false);

    const [newName, setNewName] = useState('');
    const [newDept, setNewDept] = useState('Engineering');
    const [newRole, setNewRole] = useState('');
    const [newLocation, setNewLocation] = useState('Remote');

    const columnDefs = useMemo<ColDef<EmployeeGridRow>[]>(
      () => [
        {
          field: 'id',
          headerName: 'Emp ID',
          width: 115,
          flex: 0,
          pinned: 'left',
        },
        {
          field: 'name',
          headerName: 'Employee',
          minWidth: 190,
          cellRenderer: (params: ICellRendererParams<EmployeeGridRow>) => {
            if (!params.data) return null;
            return (
              <div className="d-flex align-items-center gap-2 h-100">
                <Avatar size="xs" initials={params.data.initials} tone="primary" />
                <span className="fw-semibold">{params.data.name}</span>
              </div>
            );
          },
        },
        {
          field: 'department',
          headerName: 'Department',
          filter: true,
          cellRenderer: (params: ICellRendererParams<EmployeeGridRow>) =>
            params.value ? (
              <Badge variant="subtle" tone="secondary" pill>
                {params.value}
              </Badge>
            ) : null,
        },
        {
          field: 'role',
          headerName: 'Role',
          editable: true,
          minWidth: 180,
        },
        {
          field: 'location',
          headerName: 'Location',
          editable: true,
        },
        {
          field: 'salary',
          headerName: 'Base Salary',
          editable: true,
          filter: 'agNumberColumnFilter',
          valueFormatter: (p) =>
            typeof p.value === 'number' ? `$${p.value.toLocaleString()}` : '',
        },
        {
          field: 'status',
          headerName: 'Status',
          cellRenderer: (params: ICellRendererParams<EmployeeGridRow, HRMSStatus>) =>
            params.value ? <AttendanceStatusBadge status={params.value} /> : null,
        },
        {
          field: 'joinDate',
          headerName: 'Hire Date',
        },
      ],
      []
    );

    const handleAddEmployee = () => {
      if (!newName.trim()) return;
      const initials = newName
        .trim()
        .split(' ')
        .map((p) => p[0])
        .slice(0, 2)
        .join('')
        .toUpperCase();
      setRows((prev) => [
        {
          id: `EMP-${1001 + prev.length}`,
          name: newName.trim(),
          initials,
          department: newDept,
          role: newRole.trim() || 'Specialist',
          location: newLocation.trim() || 'Remote',
          salary: 105000,
          status: 'onboarding',
          joinDate: '2026-12-24',
        },
        ...prev,
      ]);
      setNewName('');
      setNewRole('');
      addModal.closeModal();
    };

    return (
      <>
        <DataGrid<EmployeeGridRow>
          title="Workforce Master Grid (AG Grid Community)"
          subtitle="MIT-licensed AG Grid v37 · Double-click Role, Location, or Salary cells to edit inline"
          rowData={rows}
          columnDefs={columnDefs}
          defaultColDef={{ floatingFilter: true }}
          selectionMode="multiple"
          onSelectionChange={setSelectedRows}
          pagination
          paginationPageSize={8}
          toolbarActions={
            <div className="d-flex gap-2">
              {selectedRows.length > 0 && (
                <Button
                  size="sm"
                  variant="outline"
                  tone="danger"
                  onClick={() => {
                    const ids = new Set(selectedRows.map((r) => r.id));
                    setRows((prev) => prev.filter((r) => !ids.has(r.id)));
                  }}
                >
                  Remove ({selectedRows.length})
                </Button>
              )}
              <Button size="sm" onClick={addModal.openModal}>
                + Add Employee
              </Button>
            </div>
          }
        />

        <Modal
          open={addModal.isOpen}
          onClose={addModal.closeModal}
          title="Add Employee to Grid"
          subtitle="Appends directly into AG Grid Community state"
          footer={
            <>
              <Button variant="subtle" tone="secondary" onClick={addModal.closeModal}>
                Cancel
              </Button>
              <Button onClick={handleAddEmployee}>Add Record</Button>
            </>
          }
        >
          <div className="d-flex flex-column gap-3">
            <TextField
              label="Full Name"
              placeholder="e.g. Ananya Rao"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
            />
            <SelectField
              label="Department"
              value={newDept}
              onChange={(e) => setNewDept(e.target.value)}
              options={[
                { value: 'Engineering', label: 'Engineering' },
                { value: 'HR & Talent', label: 'HR & Talent' },
                { value: 'Design', label: 'Design' },
                { value: 'Finance', label: 'Finance' },
              ]}
            />
            <TextField
              label="Role"
              placeholder="e.g. Senior Backend Engineer"
              value={newRole}
              onChange={(e) => setNewRole(e.target.value)}
            />
            <TextField
              label="Location"
              value={newLocation}
              onChange={(e) => setNewLocation(e.target.value)}
            />
          </div>
        </Modal>
      </>
    );
  },
};

import { useMemo, useState } from 'react';
import type { ColDef, ICellRendererParams } from 'ag-grid-community';
import {
  AttendanceStatusBadge,
  Avatar,
  Badge,
  Button,
  Card,
  DataGrid,
  EmptyState,
  EntityAndContractorCard,
  Modal,
  SelectField,
  Tabs,
  TextField,
} from '@oceanslate/ui';
import {
  getApiErrorMessage,
  useGetDepartmentsQuery,
  useGetEmployeeJobChangesQuery,
  useRecordEmployeeJobChangeMutation,
  type EmployeeDto,
} from '../../store/hrmsApi';
import { useAppDispatch } from '../../store/hooks';
import { showToast } from '../../store/uiSlice';
import { isoDateOffset, toHrmsStatus } from '../../utils/hrmsHelpers';

interface EmployeesGridWorkspaceProps {
  employees: EmployeeDto[];
  canManageEmployees: boolean;
  onSelectionChange: (selected: EmployeeDto[]) => void;
  onInspectEmployee: (id: string) => void;
}

export function EmployeesGridWorkspace({
  employees,
  canManageEmployees,
  onSelectionChange,
  onInspectEmployee,
}: EmployeesGridWorkspaceProps) {
  const dispatch = useAppDispatch();
  const { data: departments = [] } = useGetDepartmentsQuery();
  const { data: jobChanges = [] } = useGetEmployeeJobChangesQuery();
  const [recordJobChange, { isLoading: savingTransfer }] = useRecordEmployeeJobChangeMutation();
  const [transferModalOpen, setTransferModalOpen] = useState(false);
  const [transferForm, setTransferForm] = useState({
    employeeId: '',
    changeType: 'Promotion',
    newRole: '',
    newDepartmentId: '',
    newLocation: '',
    costCenterCode: 'CC-100',
    effectiveDate: isoDateOffset(0),
    reason: '',
  });

  const handleSaveJobChange = async () => {
    const empId = transferForm.employeeId || employees[0]?.id;
    if (!empId || !transferForm.newRole.trim()) return;
    try {
      await recordJobChange({
        employeeId: empId,
        changeType: transferForm.changeType,
        newRole: transferForm.newRole.trim(),
        newDepartmentId: transferForm.newDepartmentId || undefined,
        newLocation: transferForm.newLocation.trim() || undefined,
        costCenterCode: transferForm.costCenterCode,
        effectiveDate: transferForm.effectiveDate,
        reason: transferForm.reason.trim(),
      }).unwrap();
      setTransferModalOpen(false);
      setTransferForm((p) => ({ ...p, newRole: '', reason: '' }));
      dispatch(
        showToast({
          title: 'Job Movement Recorded',
          body: 'Updated employee profile and job timeline.',
          tone: 'success',
        })
      );
    } catch (err) {
      dispatch(showToast({ title: 'Update Failed', body: getApiErrorMessage(err), tone: 'danger' }));
    }
  };

  const employeeColumns = useMemo<ColDef<EmployeeDto>[]>(
    () => [
      { field: 'employeeCode', headerName: 'ID', width: 115, flex: 0, pinned: 'left' },
      {
        field: 'fullName',
        headerName: 'Employee',
        minWidth: 200,
        cellRenderer: (p: ICellRendererParams<EmployeeDto>) => {
          if (!p.data) return null;
          const initials = p.data.fullName
            .split(' ')
            .map((s) => s[0])
            .slice(0, 2)
            .join('');
          return (
            <div className="d-flex align-items-center gap-2 h-100">
              <Avatar
                size="xs"
                src={p.data.avatarUrl ?? undefined}
                alt={p.data.fullName}
                initials={initials}
                tone="primary"
              />
              <span className="fw-semibold">{p.data.fullName}</span>
            </div>
          );
        },
      },
      {
        field: 'departmentName',
        headerName: 'Department',
        cellRenderer: (p: ICellRendererParams<EmployeeDto>) =>
          p.value ? (
            <Badge variant="subtle" tone="secondary" pill>
              {p.value}
            </Badge>
          ) : null,
      },
      { field: 'role', headerName: 'Role', minWidth: 180 },
      { field: 'location', headerName: 'Location' },
      {
        field: 'baseSalary',
        headerName: 'Base Salary',
        filter: 'agNumberColumnFilter',
        valueFormatter: (p) =>
          typeof p.value === 'number' ? `$${p.value.toLocaleString()}` : '',
      },
      {
        field: 'attendanceStatus',
        headerName: 'Status',
        cellRenderer: (p: ICellRendererParams<EmployeeDto>) =>
          p.value ? <AttendanceStatusBadge status={toHrmsStatus(String(p.value))} /> : null,
      },
    ],
    []
  );

  return (
    <Card>
      <Tabs
        variant="underline"
        items={[
          {
            id: 'roster',
            label: `Staff Roster (${employees.length})`,
            content: (
              <div className="pt-3">
                <DataGrid<EmployeeDto>
                  title="Staff Roster"
                  subtitle="Click any row to open Employee 360° Quick View"
                  rowData={employees}
                  columnDefs={employeeColumns}
                  selectionMode={canManageEmployees ? 'multiple' : 'none'}
                  onSelectionChange={onSelectionChange}
                  onRowClick={(emp) => onInspectEmployee(emp.id)}
                  pagination
                  paginationPageSize={10}
                />
              </div>
            ),
          },
          {
            id: 'job-history',
            label: `Promotions & Transfers (${jobChanges.length})`,
            content: (
              <div className="d-flex flex-column gap-3 pt-3">
                <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
                  <div className="small" style={{ color: 'var(--fg-2)' }}>
                    Effective-dated audit trail of role promotions, department transfers, locations, and cost center moves.
                  </div>
                  {canManageEmployees && (
                    <Button
                      size="sm"
                      tone="primary"
                      onClick={() => {
                        const first = employees[0];
                        const firstDeptId = departments.find((d) => d.name === first?.departmentName)?.id ?? departments[0]?.id ?? '';
                        setTransferForm({
                          employeeId: first?.id ?? '',
                          changeType: 'Promotion',
                          newRole: first?.role ?? '',
                          newDepartmentId: firstDeptId,
                          newLocation: first?.location ?? '',
                          costCenterCode: 'CC-100',
                          effectiveDate: isoDateOffset(0),
                          reason: '',
                        });
                        setTransferModalOpen(true);
                      }}
                    >
                      + Record Promotion / Transfer
                    </Button>
                  )}
                </div>
                {jobChanges.length === 0 ? (
                  <EmptyState
                    title="No job changes recorded"
                    description="Log promotions, title changes, and inter-department transfers here."
                  />
                ) : (
                  <div className="row g-3">
                    {jobChanges.map((jc) => (
                      <div key={jc.id} className="col-12 md:col-6">
                        <EntityAndContractorCard
                          kind="JobTransfer"
                          title={jc.employeeName}
                          code={jc.employeeCode}
                          subtitle={`${jc.previousRole} -> ${jc.newRole}`}
                          status={jc.changeType}
                          badgeLabel="Job Movement"
                          effectiveDateOrTerm={`Effective ${jc.effectiveDate}`}
                          metricLabel={jc.costCenterCode}
                          details={`${jc.previousDepartmentName} (${jc.previousLocation}) -> ${jc.newDepartmentName} (${jc.newLocation}) · ${jc.reason || 'Role progression'} (by ${jc.changedBy})`}
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ),
          },
        ]}
      />

      <Modal
        open={transferModalOpen}
        onClose={() => setTransferModalOpen(false)}
        size="md"
        headerTone="primary"
        title="Record Effective-Dated Promotion or Transfer"
        footer={
          <>
            <Button size="sm" variant="subtle" tone="secondary" onClick={() => setTransferModalOpen(false)}>
              Cancel
            </Button>
            <Button size="sm" tone="primary" loading={savingTransfer} onClick={() => void handleSaveJobChange()}>
              Apply Job Movement
            </Button>
          </>
        }
      >
        <div className="row g-3">
          <div className="col-12 md:col-6">
            <SelectField
              controlSize="sm"
              label="Employee"
              value={transferForm.employeeId}
              onChange={(e) => {
                const picked = employees.find((x) => x.id === e.target.value);
                const pickedDeptId = departments.find((d) => d.name === picked?.departmentName)?.id;
                setTransferForm((p) => ({
                  ...p,
                  employeeId: e.target.value,
                  newRole: picked?.role ?? p.newRole,
                  newDepartmentId: pickedDeptId ?? p.newDepartmentId,
                  newLocation: picked?.location ?? p.newLocation,
                }));
              }}
              options={employees.map((e) => ({ value: e.id, label: `${e.fullName} (${e.employeeCode})` }))}
            />
          </div>
          <div className="col-12 md:col-6">
            <SelectField
              controlSize="sm"
              label="Movement Type"
              value={transferForm.changeType}
              onChange={(e) => setTransferForm((p) => ({ ...p, changeType: e.target.value }))}
              options={[
                { value: 'Promotion', label: 'Promotion' },
                { value: 'Department Transfer', label: 'Department Transfer' },
                { value: 'Location Relocation', label: 'Location Relocation' },
                { value: 'Cost Center Move', label: 'Cost Center Move' },
              ]}
            />
          </div>
          <div className="col-12 md:col-6">
            <TextField
              controlSize="sm"
              label="New Job Title"
              value={transferForm.newRole}
              onChange={(e) => setTransferForm((p) => ({ ...p, newRole: e.target.value }))}
            />
          </div>
          <div className="col-12 md:col-6">
            <SelectField
              controlSize="sm"
              label="Target Department"
              value={transferForm.newDepartmentId}
              onChange={(e) => setTransferForm((p) => ({ ...p, newDepartmentId: e.target.value }))}
              options={departments.map((d) => ({ value: d.id, label: d.name }))}
            />
          </div>
          <div className="col-12 md:col-4">
            <TextField
              controlSize="sm"
              label="Location"
              value={transferForm.newLocation}
              onChange={(e) => setTransferForm((p) => ({ ...p, newLocation: e.target.value }))}
            />
          </div>
          <div className="col-6 md:col-4">
            <TextField
              controlSize="sm"
              label="Cost Center"
              value={transferForm.costCenterCode}
              onChange={(e) => setTransferForm((p) => ({ ...p, costCenterCode: e.target.value }))}
            />
          </div>
          <div className="col-6 md:col-4">
            <TextField
              controlSize="sm"
              label="Effective Date"
              type="date"
              value={transferForm.effectiveDate}
              onChange={(e) => setTransferForm((p) => ({ ...p, effectiveDate: e.target.value }))}
            />
          </div>
          <div className="col-12">
            <TextField
              controlSize="sm"
              label="Rationale"
              value={transferForm.reason}
              onChange={(e) => setTransferForm((p) => ({ ...p, reason: e.target.value }))}
            />
          </div>
        </div>
      </Modal>
    </Card>
  );
}

import { useMemo, useState } from 'react';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  FilterBar,
  Modal,
  SelectField,
  ShiftRosterCard,
  StatCard,
  Tabs,
  TextField,
  TimezoneCoverageMap,
} from '@oceanslate/ui';
import {
  getApiErrorMessage,
  useCreateShiftMutation,
  useDecideShiftSwapMutation,
  useGetShiftsQuery,
  useGetShiftSwapsQuery,
  useRequestShiftSwapMutation,
  type EmployeeDto,
  type GlobalWorkforceFootprintDto,
  type ShiftAssignmentDto,
} from '../../store/hrmsApi';
import { useAppDispatch } from '../../store/hooks';
import { showToast } from '../../store/uiSlice';

interface ShiftsWorkspaceProps {
  employees: EmployeeDto[];
  currentEmployeeId?: string | null;
  canManageShifts: boolean;
  globalFootprint?: GlobalWorkforceFootprintDto;
}

export function ShiftsWorkspace({
  employees,
  currentEmployeeId,
  canManageShifts,
  globalFootprint,
}: ShiftsWorkspaceProps) {
  const dispatch = useAppDispatch();
  const [selectedUtcHour, setSelectedUtcHour] = useState(
    globalFootprint?.recommendedUtcHour ?? 14
  );
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('All');
  const [createOpen, setCreateOpen] = useState(false);
  const [swapTarget, setSwapTarget] = useState<ShiftAssignmentDto | null>(null);
  const [swapForm, setSwapForm] = useState({ targetEmployeeId: '', reason: '' });
  const [shiftForm, setShiftForm] = useState({
    employeeId: employees[0]?.id ?? '',
    shiftDate: new Date().toISOString().slice(0, 10),
    shiftType: 'Day',
    startTime: '09:00',
    endTime: '17:00',
    workLocation: 'HQ',
    notes: '',
  });

  const { data: shifts = [] } = useGetShiftsQuery();
  const { data: swaps = [] } = useGetShiftSwapsQuery();
  const [createShift, { isLoading: creating }] = useCreateShiftMutation();
  const [requestSwap, { isLoading: requestingSwap }] = useRequestShiftSwapMutation();
  const [decideSwap] = useDecideShiftSwapMutation();

  const filteredShifts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return shifts.filter((s) => {
      if (typeFilter !== 'All' && s.shiftType !== typeFilter) return false;
      if (!q) return true;
      return (
        s.employeeName.toLowerCase().includes(q) ||
        s.employeeCode.toLowerCase().includes(q) ||
        s.workLocation.toLowerCase().includes(q)
      );
    });
  }, [shifts, typeFilter, search]);

  const pendingSwaps = swaps.filter((s) => s.status === 'Pending');
  const swapByShiftId = new Map(swaps.map((sw) => [sw.shiftAssignmentId, sw.status]));

  const handleCreateShift = async () => {
    const empId = shiftForm.employeeId || employees[0]?.id;
    if (!empId) return;
    try {
      await createShift({ ...shiftForm, employeeId: empId }).unwrap();
      setCreateOpen(false);
      dispatch(
        showToast({
          title: 'Shift Scheduled',
          body: 'Work shift assignment added to roster.',
          tone: 'success',
        })
      );
    } catch (err) {
      dispatch(
        showToast({
          title: 'Scheduling Failed',
          body: getApiErrorMessage(err, 'Unable to schedule shift.'),
          tone: 'danger',
        })
      );
    }
  };

  const handleSubmitSwap = async () => {
    if (!swapTarget || !swapForm.targetEmployeeId) return;
    try {
      await requestSwap({
        shiftAssignmentId: swapTarget.id,
        targetEmployeeId: swapForm.targetEmployeeId,
        reason: swapForm.reason,
      }).unwrap();
      setSwapTarget(null);
      setSwapForm({ targetEmployeeId: '', reason: '' });
      dispatch(
        showToast({
          title: 'Swap Requested',
          body: 'Manager will review your shift swap request.',
          tone: 'success',
        })
      );
    } catch (err) {
      dispatch(
        showToast({
          title: 'Swap Request Failed',
          body: getApiErrorMessage(err, 'Unable to submit swap request.'),
          tone: 'danger',
        })
      );
    }
  };

  return (
    <div className="d-flex flex-column gap-4">
      <div className="row g-3">
        <div className="col-12 md:col-4">
          <StatCard label="Scheduled Shifts" value={shifts.length} helperText="Active roster coverage" tone="primary" />
        </div>
        <div className="col-12 md:col-4">
          <StatCard
            label="On-Call Shifts"
            value={shifts.filter((s) => s.shiftType === 'OnCall').length}
            helperText="Escalation rotations"
            tone="secondary"
          />
        </div>
        <div className="col-12 md:col-4">
          <StatCard
            label="Pending Swaps"
            value={pendingSwaps.length}
            helperText="Awaiting approval"
            tone={pendingSwaps.length > 0 ? 'warning' : 'success'}
          />
        </div>
      </div>

      <Tabs
        variant="underline"
        items={[
          {
            id: 'roster',
            label: `Shift Roster (${shifts.length})`,
            content: (
              <div className="d-flex flex-column gap-3 pt-3">
                <FilterBar
                  searchValue={search}
                  onSearchChange={setSearch}
                  searchPlaceholder="Search employee, ID, or location..."
                  filters={[
                    {
                      id: 'shift-type',
                      label: 'Shift Type',
                      value: typeFilter,
                      onChange: setTypeFilter,
                      options: [
                        { value: 'All', label: 'All Shifts' },
                        { value: 'Morning', label: 'Morning' },
                        { value: 'Day', label: 'Day' },
                        { value: 'Evening', label: 'Evening' },
                        { value: 'Night', label: 'Night' },
                        { value: 'OnCall', label: 'On-Call' },
                      ],
                    },
                  ]}
                  actions={
                    canManageShifts ? (
                      <Button size="sm" variant="solid" tone="primary" onClick={() => setCreateOpen(true)}>
                        + Schedule Shift
                      </Button>
                    ) : undefined
                  }
                />

                {filteredShifts.length === 0 ? (
                  <EmptyState
                    title="No shifts scheduled"
                    description="Schedule shifts or switch filters to inspect roster coverage."
                  />
                ) : (
                  <div className="row g-3">
                    {filteredShifts.map((s) => {
                      const canSwapOwn = currentEmployeeId === s.employeeId;
                      const otherEmps = employees.filter((e) => e.id !== s.employeeId);
                      return (
                        <div key={s.id} className="col-12 md:col-6 lg:col-4">
                          <ShiftRosterCard
                            employeeName={s.employeeName}
                            employeeCode={s.employeeCode}
                            departmentName={s.departmentName}
                            shiftType={s.shiftType}
                            shiftDate={s.shiftDate.slice(0, 10)}
                            startTime={s.startTime}
                            endTime={s.endTime}
                            workLocation={s.workLocation}
                            swapStatus={swapByShiftId.get(s.id)}
                            onRequestSwap={
                              canSwapOwn && otherEmps.length > 0
                                ? () => {
                                    setSwapTarget(s);
                                    setSwapForm({ targetEmployeeId: otherEmps[0].id, reason: '' });
                                  }
                                : undefined
                            }
                          />
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            ),
          },
          {
            id: 'swaps',
            label: `Swap Requests (${swaps.length})`,
            content: (
              <div className="d-flex flex-column gap-3 pt-3">
                {swaps.length === 0 ? (
                  <EmptyState
                    title="No shift swap requests"
                    description="Shift coverage swaps submitted by staff will appear here."
                  />
                ) : (
                  swaps.map((sw) => (
                    <Card key={sw.id}>
                      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
                        <div>
                          <div className="fw-semibold">
                            {sw.requestedByName} → {sw.targetEmployeeName} ({sw.shiftType} ·{' '}
                            {sw.shiftDate.slice(0, 10)})
                          </div>
                          <div className="small" style={{ color: 'var(--fg-3)' }}>
                            Reason: {sw.reason}
                          </div>
                        </div>
                        <div className="d-flex align-items-center gap-2">
                          <Badge
                            variant="subtle"
                            tone={
                              sw.status === 'Approved'
                                ? 'success'
                                : sw.status === 'Rejected'
                                  ? 'danger'
                                  : 'warning'
                            }
                            pill
                          >
                            {sw.status}
                          </Badge>
                          {canManageShifts && sw.status === 'Pending' && (
                            <>
                              <Button
                                size="xs"
                                variant="solid"
                                tone="success"
                                onClick={() => void decideSwap({ id: sw.id, approve: true })}
                              >
                                Approve
                              </Button>
                              <Button
                                size="xs"
                                variant="outline"
                                tone="danger"
                                onClick={() => void decideSwap({ id: sw.id, approve: false })}
                              >
                                Decline
                              </Button>
                            </>
                          )}
                        </div>
                      </div>
                    </Card>
                  ))
                )}
              </div>
            ),
          },
          {
            id: 'timezone-overlap',
            label: 'Timezone Coverage',
            content: (
              <div className="pt-3">
                {globalFootprint && globalFootprint.hubs.length > 0 ? (
                  <TimezoneCoverageMap
                    hubs={globalFootprint.hubs.map((h) => ({
                      id: h.id,
                      city: h.name,
                      country: h.countryShort,
                      utcOffset: h.utcOffset,
                      headcount: h.headcount,
                    }))}
                    highlightUtcHour={selectedUtcHour}
                    onSelectUtcHour={setSelectedUtcHour}
                    title="Follow-the-Sun Shift & Timezone Overlap"
                    subtitle="Select any UTC hour to verify active hub handoffs and scheduling coverage"
                  />
                ) : (
                  <EmptyState
                    title="No timezone hub coverage data"
                    description="Active employee hub locations will populate follow-the-sun shift overlap windows."
                  />
                )}
              </div>
            ),
          },
        ]}
      />

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        size="md"
        headerTone="primary"
        title="Schedule Staff Shift"
        footer={
          <>
            <Button size="sm" variant="subtle" tone="secondary" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button size="sm" loading={creating} onClick={() => void handleCreateShift()}>
              Save Shift
            </Button>
          </>
        }
      >
        <div className="d-flex flex-column gap-3">
          <SelectField
            controlSize="sm"
            label="Employee"
            value={shiftForm.employeeId || employees[0]?.id || ''}
            onChange={(e) => setShiftForm((p) => ({ ...p, employeeId: e.target.value }))}
            options={employees.map((e) => ({ value: e.id, label: `${e.fullName} (${e.employeeCode})` }))}
          />
          <div className="row g-2">
            <div className="col-12 sm:col-6">
              <TextField
                controlSize="sm"
                type="date"
                label="Shift Date"
                value={shiftForm.shiftDate}
                onChange={(e) => setShiftForm((p) => ({ ...p, shiftDate: e.target.value }))}
              />
            </div>
            <div className="col-12 sm:col-6">
              <SelectField
                controlSize="sm"
                label="Shift Pattern"
                value={shiftForm.shiftType}
                onChange={(e) => setShiftForm((p) => ({ ...p, shiftType: e.target.value }))}
                options={[
                  { value: 'Morning', label: 'Morning' },
                  { value: 'Day', label: 'Day' },
                  { value: 'Evening', label: 'Evening' },
                  { value: 'Night', label: 'Night' },
                  { value: 'OnCall', label: 'On-Call' },
                ]}
              />
            </div>
          </div>
          <div className="row g-2">
            <div className="col-12 sm:col-6">
              <TextField
                controlSize="sm"
                label="Start Time"
                value={shiftForm.startTime}
                onChange={(e) => setShiftForm((p) => ({ ...p, startTime: e.target.value }))}
              />
            </div>
            <div className="col-12 sm:col-6">
              <TextField
                controlSize="sm"
                label="End Time"
                value={shiftForm.endTime}
                onChange={(e) => setShiftForm((p) => ({ ...p, endTime: e.target.value }))}
              />
            </div>
          </div>
          <TextField
            controlSize="sm"
            label="Work Location"
            value={shiftForm.workLocation}
            onChange={(e) => setShiftForm((p) => ({ ...p, workLocation: e.target.value }))}
          />
        </div>
      </Modal>

      <Modal
        open={Boolean(swapTarget)}
        onClose={() => setSwapTarget(null)}
        size="sm"
        headerTone="primary"
        title="Request Shift Swap"
        subtitle={`${swapTarget?.shiftType ?? ''} · ${swapTarget?.shiftDate.slice(0, 10) ?? ''}`}
        footer={
          <>
            <Button size="sm" variant="subtle" tone="secondary" onClick={() => setSwapTarget(null)}>
              Cancel
            </Button>
            <Button size="sm" loading={requestingSwap} onClick={() => void handleSubmitSwap()}>
              Submit Swap
            </Button>
          </>
        }
      >
        <div className="d-flex flex-column gap-3">
          <SelectField
            controlSize="sm"
            label="Swap With Colleague"
            value={swapForm.targetEmployeeId}
            onChange={(e) => setSwapForm((p) => ({ ...p, targetEmployeeId: e.target.value }))}
            options={employees
              .filter((e) => e.id !== swapTarget?.employeeId)
              .map((e) => ({ value: e.id, label: `${e.fullName} (${e.employeeCode})` }))}
          />
          <TextField
            controlSize="sm"
            label="Reason"
            value={swapForm.reason}
            onChange={(e) => setSwapForm((p) => ({ ...p, reason: e.target.value }))}
          />
        </div>
      </Modal>
    </div>
  );
}

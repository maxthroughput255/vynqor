import { useEffect, useMemo, useRef, useState } from 'react';
import type { ColDef, ICellRendererParams } from 'ag-grid-community';
import {
  AttendanceRequestCard,
  Badge,
  Button,
  Card,
  Checkbox,
  DataGrid,
  EmptyState,
  Modal,
  PunchTimelineCard,
  SelectField,
  StatCard,
  Tabs,
  TeamCalendar,
  TextField,
  useModal,
  type CalendarEventItem,
} from '@oceanslate/ui';
import {
  getApiErrorMessage,
  useCreateHolidayMutation,
  useCreateOfficeGeoZoneMutation,
  useDecideCompOffMutation,
  useDecideRegularizationMutation,
  useDeleteHolidayMutation,
  useGetAttendancePunchesQuery,
  useGetCompOffCreditsQuery,
  useGetOfficeGeoZonesQuery,
  useGetRegularizationsQuery,
  useLogTimesheetMutation,
  useRecordAttendancePunchMutation,
  useSubmitCompOffMutation,
  useSubmitRegularizationMutation,
  type AttendanceLogDto,
  type CompanyHolidayDto,
  type EmployeeDto,
  type LeaveRequestDto,
} from '../../store/hrmsApi';
import { useAppDispatch } from '../../store/hooks';
import { showToast } from '../../store/uiSlice';
import { isoDateOffset } from '../../utils/hrmsHelpers';

interface AttendanceWorkspaceProps {
  attendanceLogs: AttendanceLogDto[];
  employees: EmployeeDto[];
  currentEmployeeId?: string | null;
  canManageEmployees: boolean;
  canApproveRequests?: boolean;
  myTodayAttendance: AttendanceLogDto | null;
  attendanceWorkMode: string;
  onChangeWorkMode: (mode: string) => void;
  clockingIn: boolean;
  clockingOut: boolean;
  onClockIn: () => void;
  onClockOut: () => void;
}

export function AttendanceWorkspace({
  attendanceLogs,
  employees,
  currentEmployeeId,
  canManageEmployees,
  canApproveRequests = false,
  myTodayAttendance,
  attendanceWorkMode,
  onChangeWorkMode,
  clockingIn,
  clockingOut,
  onClockIn,
  onClockOut,
}: AttendanceWorkspaceProps) {
  const dispatch = useAppDispatch();
  const [timesheetForm, setTimesheetForm] = useState({
    employeeId: '',
    workDate: isoDateOffset(0),
    totalHours: '8',
    workMode: 'Office',
    notes: '',
  });
  const [regModalOpen, setRegModalOpen] = useState(false);
  const [compModalOpen, setCompModalOpen] = useState(false);
  const [geoZoneModalOpen, setGeoZoneModalOpen] = useState(false);
  const [geoZoneForm, setGeoZoneForm] = useState({
    name: '',
    city: '',
    latitude: '40.7128',
    longitude: '-74.0060',
    radiusMeters: '500',
    allowedIpPrefix: '10.10.',
  });
  const [selectedGeoZoneId, setSelectedGeoZoneId] = useState('');
  const [regForm, setRegForm] = useState({
    employeeId: currentEmployeeId ?? '',
    workDate: isoDateOffset(-1),
    requestType: 'MissedPunch',
    requestedCheckIn: '09:00',
    requestedCheckOut: '18:00',
    requestedHours: '9',
    locationLabel: 'HQ Office Wi-Fi',
    reason: '',
  });
  const [compForm, setCompForm] = useState({
    employeeId: currentEmployeeId ?? '',
    workedDate: isoDateOffset(-2),
    hoursWorked: '8',
    reason: '',
  });

  const [logTimesheet, { isLoading: loggingTimesheet }] = useLogTimesheetMutation();
  const { data: regularizations = [] } = useGetRegularizationsQuery();
  const { data: compOffs = [] } = useGetCompOffCreditsQuery();
  const [submitReg, { isLoading: submittingReg }] = useSubmitRegularizationMutation();
  const [decideReg] = useDecideRegularizationMutation();
  const [submitCompOff, { isLoading: submittingComp }] = useSubmitCompOffMutation();
  const [decideCompOff] = useDecideCompOffMutation();
  const { data: punches = [] } = useGetAttendancePunchesQuery();
  const { data: geoZones = [] } = useGetOfficeGeoZonesQuery();
  const [recordPunch, { isLoading: recordingPunch }] = useRecordAttendancePunchMutation();
  const [createGeoZone, { isLoading: creatingGeoZone }] = useCreateOfficeGeoZoneMutation();
  const canDecide = canApproveRequests || canManageEmployees;

  const groupedPunches = useMemo(() => {
    const map = new Map<
      string,
      {
        key: string;
        employeeName: string;
        employeeCode: string;
        departmentName: string;
        workDate: string;
        events: typeof punches;
      }
    >();
    for (const p of punches) {
      const wd = p.workDate.slice(0, 10);
      const key = `${p.employeeId}::${wd}`;
      const existing = map.get(key) ?? {
        key,
        employeeName: p.employeeName,
        employeeCode: p.employeeCode,
        departmentName: p.departmentName,
        workDate: wd,
        events: [],
      };
      existing.events.push(p);
      map.set(key, existing);
    }
    return Array.from(map.values());
  }, [punches]);

  const handleQuickPunch = async (punchType: 'IN' | 'BreakStart' | 'BreakEnd' | 'OUT') => {
    const chosenZone = geoZones.find((z) => z.id === selectedGeoZoneId) ?? geoZones[0];
    try {
      await recordPunch({
        punchType,
        latitude: chosenZone?.latitude,
        longitude: chosenZone?.longitude,
        geoZoneName: chosenZone?.name ?? 'Web Check-In',
        source: chosenZone ? 'MobileGeo' : 'Web',
      }).unwrap();
      dispatch(
        showToast({
          title: `Punch Recorded (${punchType})`,
          body: chosenZone ? `Verified inside ${chosenZone.name} perimeter.` : 'Recorded daily punch.',
          tone: 'success',
        })
      );
    } catch (err) {
      dispatch(showToast({ title: 'Punch Failed', body: getApiErrorMessage(err), tone: 'danger' }));
    }
  };

  const handleCreateGeoZone = async () => {
    if (!geoZoneForm.name.trim() || !geoZoneForm.city.trim()) return;
    try {
      await createGeoZone({
        name: geoZoneForm.name.trim(),
        city: geoZoneForm.city.trim(),
        latitude: Number(geoZoneForm.latitude) || 0,
        longitude: Number(geoZoneForm.longitude) || 0,
        radiusMeters: Number(geoZoneForm.radiusMeters) || 500,
        allowedIpPrefix: geoZoneForm.allowedIpPrefix.trim(),
      }).unwrap();
      setGeoZoneModalOpen(false);
      setGeoZoneForm((p) => ({ ...p, name: '', city: '' }));
      dispatch(showToast({ title: 'Office Geo-Zone Added', body: 'Geofence perimeter is now active for check-ins.', tone: 'success' }));
    } catch (err) {
      dispatch(showToast({ title: 'Create Failed', body: getApiErrorMessage(err), tone: 'danger' }));
    }
  };

  const attendanceTotals = useMemo(
    () =>
      attendanceLogs.reduce(
        (acc, row) => ({
          shifts: acc.shifts + 1,
          hours: acc.hours + row.totalHours,
          overtime: acc.overtime + row.overtimeHours,
        }),
        { shifts: 0, hours: 0, overtime: 0 }
      ),
    [attendanceLogs]
  );

  const attendanceColumns = useMemo<ColDef<AttendanceLogDto>[]>(
    () => [
      { field: 'employeeCode', headerName: 'Emp ID', width: 105, flex: 0 },
      { field: 'employeeName', headerName: 'Employee', minWidth: 170 },
      { field: 'departmentName', headerName: 'Department', minWidth: 130 },
      {
        field: 'workDate',
        headerName: 'Date',
        valueFormatter: (p) => (p.value ? String(p.value).slice(0, 10) : ''),
      },
      {
        field: 'workMode',
        headerName: 'Mode',
        cellRenderer: (p: ICellRendererParams<AttendanceLogDto>) =>
          p.value ? (
            <Badge variant="subtle" tone={p.value === 'Remote' ? 'info' : 'primary'} pill>
              {p.value}
            </Badge>
          ) : null,
      },
      {
        field: 'totalHours',
        headerName: 'Hours',
        valueFormatter: (p) => (typeof p.value === 'number' ? `${p.value.toFixed(2)}h` : '—'),
      },
      {
        field: 'overtimeHours',
        headerName: 'Overtime',
        valueFormatter: (p) =>
          typeof p.value === 'number' && p.value > 0 ? `+${p.value.toFixed(2)}h` : '0.00h',
      },
      {
        field: 'locationLabel',
        headerName: 'Location / Check-In',
        minWidth: 145,
        cellRenderer: (p: ICellRendererParams<AttendanceLogDto>) =>
          p.data ? (
            <div className="d-flex align-items-center gap-1 h-100">
              <span>{p.data.locationLabel || 'HQ / Web'}</span>
              {p.data.geoVerified && (
                <Badge variant="subtle" tone="success" pill>
                  Verified
                </Badge>
              )}
            </div>
          ) : null,
      },
      { field: 'notes', headerName: 'Notes', minWidth: 170 },
    ],
    []
  );

  const handleLogTimesheet = async () => {
    const hrs = Number(timesheetForm.totalHours);
    if (Number.isNaN(hrs) || hrs <= 0 || hrs > 24) {
      dispatch(
        showToast({
          title: 'Invalid Hours',
          body: 'Enter hours between 0.25 and 24.',
          tone: 'danger',
        })
      );
      return;
    }
    try {
      await logTimesheet({
        employeeId: canManageEmployees && timesheetForm.employeeId ? timesheetForm.employeeId : undefined,
        workDate: timesheetForm.workDate,
        totalHours: hrs,
        workMode: timesheetForm.workMode,
        notes: timesheetForm.notes || undefined,
      }).unwrap();
      setTimesheetForm((p) => ({ ...p, notes: '' }));
      dispatch(
        showToast({
          title: 'Timesheet Saved',
          body: `Logged ${hrs.toFixed(2)}h for ${timesheetForm.workDate}.`,
          tone: 'success',
        })
      );
    } catch (err) {
      dispatch(showToast({ title: 'Save Failed', body: getApiErrorMessage(err), tone: 'danger' }));
    }
  };

  const handleSubmitReg = async () => {
    if (!regForm.reason.trim()) {
      dispatch(
        showToast({ title: 'Missing Reason', body: 'Explain the punch correction request.', tone: 'danger' })
      );
      return;
    }
    try {
      await submitReg({
        employeeId: canManageEmployees && regForm.employeeId ? regForm.employeeId : undefined,
        workDate: regForm.workDate,
        requestType: regForm.requestType,
        requestedCheckIn: regForm.requestedCheckIn,
        requestedCheckOut: regForm.requestedCheckOut,
        requestedHours: Number(regForm.requestedHours) || 8,
        locationLabel: regForm.locationLabel,
        reason: regForm.reason.trim(),
      }).unwrap();
      setRegModalOpen(false);
      setRegForm((p) => ({ ...p, reason: '' }));
      dispatch(showToast({ title: 'Regularization Submitted', body: 'Correction sent for manager approval.', tone: 'success' }));
    } catch (err) {
      dispatch(showToast({ title: 'Submission Failed', body: getApiErrorMessage(err), tone: 'danger' }));
    }
  };

  const handleSubmitComp = async () => {
    if (!compForm.reason.trim()) {
      dispatch(
        showToast({ title: 'Missing Details', body: 'Describe the weekend or holiday work completed.', tone: 'danger' })
      );
      return;
    }
    try {
      await submitCompOff({
        employeeId: canManageEmployees && compForm.employeeId ? compForm.employeeId : undefined,
        workedDate: compForm.workedDate,
        hoursWorked: Number(compForm.hoursWorked) || 8,
        reason: compForm.reason.trim(),
      }).unwrap();
      setCompModalOpen(false);
      setCompForm((p) => ({ ...p, reason: '' }));
      dispatch(showToast({ title: 'Comp-Off Claimed', body: 'Submitted for 1-day annual leave credit.', tone: 'success' }));
    } catch (err) {
      dispatch(showToast({ title: 'Claim Rejected', body: getApiErrorMessage(err), tone: 'danger' }));
    }
  };

  return (
    <div className="d-flex flex-column gap-4">
      <div className="row g-3">
        <div className="col-12 sm:col-6 xl:col-3">
          <StatCard label="Recorded Shifts" value={attendanceTotals.shifts} tone="primary" />
        </div>
        <div className="col-12 sm:col-6 xl:col-3">
          <StatCard
            label="Total Logged Hours"
            value={`${attendanceTotals.hours.toFixed(1)}h`}
            tone="info"
          />
        </div>
        <div className="col-12 sm:col-6 xl:col-3">
          <StatCard
            label="Pending Regularizations"
            value={regularizations.filter((r) => r.status === 'Pending').length}
            tone="warning"
          />
        </div>
        <div className="col-12 sm:col-6 xl:col-3">
          <StatCard
            label="Approved Comp-Off Days"
            value={compOffs.filter((c) => c.status === 'Approved').reduce((a, c) => a + c.daysCredited, 0)}
            tone="success"
          />
        </div>
      </div>

      <Tabs
        variant="underline"
        items={[
          {
            id: 'logs',
            label: `Attendance Register (${attendanceLogs.length})`,
            content: (
              <div className="pt-3 d-flex flex-column gap-4">

      <div className="row g-3 align-items-stretch">
        {currentEmployeeId && (
          <div className="col-12 lg:col-5">
            <Card
              title="Daily Clock-In / Clock-Out"
              subtitle={
                myTodayAttendance
                  ? `Started ${new Date(myTodayAttendance.checkInUtc).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} (${myTodayAttendance.workMode})`
                  : 'Start your workday timer and update today’s attendance status'
              }
              className="h-100"
            >
              <div className="d-flex flex-column gap-3">
                <SelectField
                  controlSize="sm"
                  label="Work Mode"
                  value={attendanceWorkMode}
                  disabled={Boolean(myTodayAttendance)}
                  onChange={(e) => onChangeWorkMode(e.target.value)}
                  options={[
                    { value: 'Office', label: 'Office' },
                    { value: 'Remote', label: 'Remote' },
                    { value: 'HalfDay', label: 'Half Day' },
                  ]}
                />
                <div className="d-flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    loading={clockingIn}
                    disabled={Boolean(myTodayAttendance)}
                    onClick={onClockIn}
                  >
                    Clock In
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    tone="secondary"
                    loading={clockingOut}
                    disabled={!myTodayAttendance || Boolean(myTodayAttendance.checkOutUtc)}
                    onClick={onClockOut}
                  >
                    Clock Out
                  </Button>
                </div>
              </div>
            </Card>
          </div>
        )}

        <div className={currentEmployeeId ? 'col-12 lg:col-7' : 'col-12'}>
          <Card
            title="Log Timesheet Entry"
            subtitle="Hours above 8.0h automatically count toward overtime"
            className="h-100"
          >
            <div className="row g-2 align-items-end">
              {canManageEmployees && (
                <div className="col-12 sm:col-6 md:col-4">
                  <SelectField
                    controlSize="sm"
                    label="Employee"
                    value={timesheetForm.employeeId || currentEmployeeId || ''}
                    onChange={(e) => setTimesheetForm((p) => ({ ...p, employeeId: e.target.value }))}
                    options={employees.map((e) => ({ value: e.id, label: e.fullName }))}
                  />
                </div>
              )}
              <div className="col-12 sm:col-6 md:col-3">
                <TextField
                  controlSize="sm"
                  label="Work Date"
                  type="date"
                  value={timesheetForm.workDate}
                  onChange={(e) => setTimesheetForm((p) => ({ ...p, workDate: e.target.value }))}
                />
              </div>
              <div className="col-6 sm:col-4 md:col-2">
                <TextField
                  controlSize="sm"
                  label="Hours"
                  type="number"
                  step="0.5"
                  min="0.5"
                  max="24"
                  value={timesheetForm.totalHours}
                  onChange={(e) => setTimesheetForm((p) => ({ ...p, totalHours: e.target.value }))}
                />
              </div>
              <div className="col-6 sm:col-4 md:col-3">
                <SelectField
                  controlSize="sm"
                  label="Mode"
                  value={timesheetForm.workMode}
                  onChange={(e) => setTimesheetForm((p) => ({ ...p, workMode: e.target.value }))}
                  options={[
                    { value: 'Office', label: 'Office' },
                    { value: 'Remote', label: 'Remote' },
                    { value: 'HalfDay', label: 'Half Day' },
                  ]}
                />
              </div>
              <div className="col-12 sm:col-8 md:col-9">
                <TextField
                  controlSize="sm"
                  label="Notes"
                  placeholder="Sprint work, on-call coverage, etc."
                  value={timesheetForm.notes}
                  onChange={(e) => setTimesheetForm((p) => ({ ...p, notes: e.target.value }))}
                />
              </div>
              <div className="col-12 sm:col-4 md:col-3 d-flex justify-content-end">
                <Button
                  size="sm"
                  loading={loggingTimesheet}
                  onClick={() => void handleLogTimesheet()}
                >
                  Save Entry
                </Button>
              </div>
            </div>
          </Card>
        </div>
      </div>

      <DataGrid<AttendanceLogDto>
        title="Attendance & Timesheet Register"
        rowData={attendanceLogs}
        columnDefs={attendanceColumns}
        height={400}
        pagination
        paginationPageSize={10}
      />
              </div>
            ),
          },
          {
            id: 'regularizations',
            label: `Regularizations (${regularizations.length})`,
            content: (
              <div className="pt-3 d-flex flex-column gap-3">
                <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">
                  <div className="small" style={{ color: 'var(--fg-2)' }}>
                    Submit missed-punch or timing adjustments; approved requests automatically update attendance logs.
                  </div>
                  <Button
                    size="sm"
                    disabled={!currentEmployeeId && !canManageEmployees}
                    onClick={() => {
                      setRegForm((p) => ({ ...p, employeeId: currentEmployeeId ?? employees[0]?.id ?? '' }));
                      setRegModalOpen(true);
                    }}
                  >
                    + Request Regularization
                  </Button>
                </div>

                {regularizations.length === 0 ? (
                  <Card>
                    <EmptyState
                      title="No regularization requests"
                      description="Use Request Regularization whenever a badge punch or check-out swipe was missed."
                    />
                  </Card>
                ) : (
                  <div className="row g-3">
                    {regularizations.map((r) => (
                      <div key={r.id} className="col-12 md:col-6 xl:col-4">
                        <AttendanceRequestCard
                          kind="Regularization"
                          employeeName={r.employeeName}
                          employeeCode={r.employeeCode}
                          departmentName={r.departmentName}
                          workDate={r.workDate.slice(0, 10)}
                          requestLabel={r.requestType}
                          timeWindowOrHours={`${r.requestedCheckIn} -> ${r.requestedCheckOut} (${r.requestedHours}h)`}
                          locationLabel={r.locationLabel}
                          geoVerified
                          reason={r.reason}
                          status={r.status}
                          reviewerNotes={r.reviewerNotes}
                          onApprove={
                            canDecide && r.employeeId !== currentEmployeeId
                              ? () => void decideReg({ id: r.id, approve: true })
                              : undefined
                          }
                          onReject={
                            canDecide && r.employeeId !== currentEmployeeId
                              ? () => void decideReg({ id: r.id, approve: false })
                              : undefined
                          }
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ),
          },
          {
            id: 'compoff',
            label: `Comp-Off Credits (${compOffs.length})`,
            content: (
              <div className="pt-3 d-flex flex-column gap-3">
                <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">
                  <div className="small" style={{ color: 'var(--fg-2)' }}>
                    Claim compensatory time-off days for verified weekend or holiday work (credits annual leave balance upon approval).
                  </div>
                  <Button
                    size="sm"
                    disabled={!currentEmployeeId && !canManageEmployees}
                    onClick={() => {
                      setCompForm((p) => ({ ...p, employeeId: currentEmployeeId ?? employees[0]?.id ?? '' }));
                      setCompModalOpen(true);
                    }}
                  >
                    + Claim Comp-Off
                  </Button>
                </div>

                {compOffs.length === 0 ? (
                  <Card>
                    <EmptyState
                      title="No Comp-Off requests"
                      description="Employees working 4+ hours on weekends or holidays can claim compensatory leave credits."
                    />
                  </Card>
                ) : (
                  <div className="row g-3">
                    {compOffs.map((c) => (
                      <div key={c.id} className="col-12 md:col-6 xl:col-4">
                        <AttendanceRequestCard
                          kind="CompOff"
                          employeeName={c.employeeName}
                          employeeCode={c.employeeCode}
                          departmentName={c.departmentName}
                          workDate={c.workedDate.slice(0, 10)}
                          requestLabel={`Comp-Off (+${c.daysCredited} Day)`}
                          timeWindowOrHours={`${c.hoursWorked} hrs · Expires ${c.expiresOn.slice(0, 10)}`}
                          reason={c.reason}
                          status={c.status}
                          reviewerNotes={c.reviewerNotes}
                          onApprove={
                            canDecide && c.employeeId !== currentEmployeeId
                              ? () => void decideCompOff({ id: c.id, approve: true })
                              : undefined
                          }
                          onReject={
                            canDecide && c.employeeId !== currentEmployeeId
                              ? () => void decideCompOff({ id: c.id, approve: false })
                              : undefined
                          }
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ),
          },
          {
            id: 'punches',
            label: `Punches & Geo-Zones (${punches.length})`,
            content: (
              <div className="pt-3 d-flex flex-column gap-4">
                <Card
                  title="Multi-Punch & Office Geofence Control"
                  subtitle="Record daily IN / Break / OUT swipes validated against configured office perimeters"
                >
                  <div className="row g-3 align-items-end">
                    <div className="col-12 md:col-5">
                      <SelectField
                        controlSize="sm"
                        label="Active Check-In Perimeter"
                        value={selectedGeoZoneId || geoZones[0]?.id || ''}
                        onChange={(e) => setSelectedGeoZoneId(e.target.value)}
                        options={
                          geoZones.length > 0
                            ? geoZones.map((z) => ({
                                value: z.id,
                                label: `${z.name} (${z.city} · ${z.radiusMeters}m)`,
                              }))
                            : [{ value: '', label: 'Web Check-In' }]
                        }
                      />
                    </div>
                    <div className="col-12 md:col-7 d-flex flex-wrap gap-2 justify-content-md-end">
                      <Button
                        size="sm"
                        tone="success"
                        loading={recordingPunch}
                        disabled={!currentEmployeeId}
                        onClick={() => void handleQuickPunch('IN')}
                      >
                        Punch IN
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        tone="info"
                        loading={recordingPunch}
                        disabled={!currentEmployeeId}
                        onClick={() => void handleQuickPunch('BreakStart')}
                      >
                        Start Break
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        tone="info"
                        loading={recordingPunch}
                        disabled={!currentEmployeeId}
                        onClick={() => void handleQuickPunch('BreakEnd')}
                      >
                        End Break
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        tone="primary"
                        loading={recordingPunch}
                        disabled={!currentEmployeeId}
                        onClick={() => void handleQuickPunch('OUT')}
                      >
                        Punch OUT
                      </Button>
                      {canManageEmployees && (
                        <Button
                          size="sm"
                          variant="subtle"
                          tone="secondary"
                          onClick={() => setGeoZoneModalOpen(true)}
                        >
                          + Add Geo-Zone
                        </Button>
                      )}
                    </div>
                  </div>
                </Card>

                {groupedPunches.length === 0 ? (
                  <Card>
                    <EmptyState
                      title="No biometric or web punches recorded"
                      description="Use Punch IN / Break / OUT to log multiple daily timestamps."
                    />
                  </Card>
                ) : (
                  <div className="row g-3">
                    {groupedPunches.map((grp) => (
                      <div key={grp.key} className="col-12 md:col-6 xl:col-4">
                        <PunchTimelineCard
                          employeeName={grp.employeeName}
                          employeeCode={grp.employeeCode}
                          departmentName={grp.departmentName}
                          workDate={grp.workDate}
                          punches={grp.events}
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
        open={regModalOpen}
        onClose={() => setRegModalOpen(false)}
        size="md"
        headerTone="primary"
        title="Request Attendance Regularization"
        subtitle="Correct a missed swipe, late check-in, or remote session window"
        footer={
          <>
            <Button size="sm" variant="subtle" tone="secondary" onClick={() => setRegModalOpen(false)}>
              Cancel
            </Button>
            <Button size="sm" loading={submittingReg} onClick={() => void handleSubmitReg()}>
              Submit Request
            </Button>
          </>
        }
      >
        <div className="row g-3">
          {canManageEmployees && (
            <div className="col-12">
              <SelectField
                controlSize="sm"
                label="Employee"
                value={regForm.employeeId}
                onChange={(e) => setRegForm((p) => ({ ...p, employeeId: e.target.value }))}
                options={employees.map((e) => ({ value: e.id, label: `${e.fullName} (${e.employeeCode})` }))}
              />
            </div>
          )}
          <div className="col-12 sm:col-6">
            <TextField
              controlSize="sm"
              label="Work Date"
              type="date"
              value={regForm.workDate}
              onChange={(e) => setRegForm((p) => ({ ...p, workDate: e.target.value }))}
            />
          </div>
          <div className="col-12 sm:col-6">
            <SelectField
              controlSize="sm"
              label="Correction Type"
              value={regForm.requestType}
              onChange={(e) => setRegForm((p) => ({ ...p, requestType: e.target.value }))}
              options={[
                { value: 'MissedPunch', label: 'Missed Punch' },
                { value: 'LateArrival', label: 'Late Check-In Exemption' },
                { value: 'RemoteCheckIn', label: 'Remote Network Sync' },
                { value: 'ShiftAdjustment', label: 'Shift Window Adjustment' },
              ]}
            />
          </div>
          <div className="col-12 sm:col-4">
            <TextField
              controlSize="sm"
              label="Actual Check-In"
              type="time"
              value={regForm.requestedCheckIn}
              onChange={(e) => setRegForm((p) => ({ ...p, requestedCheckIn: e.target.value }))}
            />
          </div>
          <div className="col-12 sm:col-4">
            <TextField
              controlSize="sm"
              label="Actual Check-Out"
              type="time"
              value={regForm.requestedCheckOut}
              onChange={(e) => setRegForm((p) => ({ ...p, requestedCheckOut: e.target.value }))}
            />
          </div>
          <div className="col-12 sm:col-4">
            <TextField
              controlSize="sm"
              label="Total Hours"
              type="number"
              step="0.25"
              min="0.5"
              max="24"
              value={regForm.requestedHours}
              onChange={(e) => setRegForm((p) => ({ ...p, requestedHours: e.target.value }))}
            />
          </div>
          <div className="col-12">
            <TextField
              controlSize="sm"
              label="Location / Network Zone"
              value={regForm.locationLabel}
              onChange={(e) => setRegForm((p) => ({ ...p, locationLabel: e.target.value }))}
            />
          </div>
          <div className="col-12">
            <TextField
              controlSize="sm"
              label="Justification"
              placeholder="Explain missed swipe or client-site session..."
              value={regForm.reason}
              onChange={(e) => setRegForm((p) => ({ ...p, reason: e.target.value }))}
            />
          </div>
        </div>
      </Modal>

      <Modal
        open={compModalOpen}
        onClose={() => setCompModalOpen(false)}
        size="md"
        headerTone="primary"
        title="Claim Compensatory Off Credit"
        subtitle="Minimum 4 hours required on a weekend or public holiday"
        footer={
          <>
            <Button size="sm" variant="subtle" tone="secondary" onClick={() => setCompModalOpen(false)}>
              Cancel
            </Button>
            <Button size="sm" loading={submittingComp} onClick={() => void handleSubmitComp()}>
              Submit Claim
            </Button>
          </>
        }
      >
        <div className="row g-3">
          {canManageEmployees && (
            <div className="col-12">
              <SelectField
                controlSize="sm"
                label="Employee"
                value={compForm.employeeId}
                onChange={(e) => setCompForm((p) => ({ ...p, employeeId: e.target.value }))}
                options={employees.map((e) => ({ value: e.id, label: `${e.fullName} (${e.employeeCode})` }))}
              />
            </div>
          )}
          <div className="col-12 sm:col-6">
            <TextField
              controlSize="sm"
              label="Holiday / Weekend Date Worked"
              type="date"
              value={compForm.workedDate}
              onChange={(e) => setCompForm((p) => ({ ...p, workedDate: e.target.value }))}
            />
          </div>
          <div className="col-12 sm:col-6">
            <TextField
              controlSize="sm"
              label="Hours Worked"
              type="number"
              min="4"
              max="24"
              step="0.5"
              value={compForm.hoursWorked}
              onChange={(e) => setCompForm((p) => ({ ...p, hoursWorked: e.target.value }))}
            />
          </div>
          <div className="col-12">
            <TextField
              controlSize="sm"
              label="Work Completed"
              placeholder="Release deployment, outage support, or audit run..."
              value={compForm.reason}
              onChange={(e) => setCompForm((p) => ({ ...p, reason: e.target.value }))}
            />
          </div>
        </div>
      </Modal>

      <Modal
        open={geoZoneModalOpen}
        onClose={() => setGeoZoneModalOpen(false)}
        size="md"
        headerTone="primary"
        title="Add Office Geo-Fence Zone"
        subtitle="Configure GPS radius and corporate IP prefix for verified office check-ins"
        footer={
          <>
            <Button size="sm" variant="subtle" tone="secondary" onClick={() => setGeoZoneModalOpen(false)}>
              Cancel
            </Button>
            <Button size="sm" loading={creatingGeoZone} onClick={() => void handleCreateGeoZone()}>
              Save Geo-Zone
            </Button>
          </>
        }
      >
        <div className="row g-3">
          <div className="col-12 sm:col-6">
            <TextField
              controlSize="sm"
              label="Campus / Hub Name"
              placeholder="Austin Engineering Hub"
              value={geoZoneForm.name}
              onChange={(e) => setGeoZoneForm((p) => ({ ...p, name: e.target.value }))}
            />
          </div>
          <div className="col-12 sm:col-6">
            <TextField
              controlSize="sm"
              label="City"
              placeholder="Austin"
              value={geoZoneForm.city}
              onChange={(e) => setGeoZoneForm((p) => ({ ...p, city: e.target.value }))}
            />
          </div>
          <div className="col-6 sm:col-4">
            <TextField
              controlSize="sm"
              label="Latitude"
              type="number"
              step="0.0001"
              value={geoZoneForm.latitude}
              onChange={(e) => setGeoZoneForm((p) => ({ ...p, latitude: e.target.value }))}
            />
          </div>
          <div className="col-6 sm:col-4">
            <TextField
              controlSize="sm"
              label="Longitude"
              type="number"
              step="0.0001"
              value={geoZoneForm.longitude}
              onChange={(e) => setGeoZoneForm((p) => ({ ...p, longitude: e.target.value }))}
            />
          </div>
          <div className="col-12 sm:col-4">
            <TextField
              controlSize="sm"
              label="Radius (Meters)"
              type="number"
              min="50"
              max="50000"
              value={geoZoneForm.radiusMeters}
              onChange={(e) => setGeoZoneForm((p) => ({ ...p, radiusMeters: e.target.value }))}
            />
          </div>
          <div className="col-12">
            <TextField
              controlSize="sm"
              label="Corporate Wi-Fi IP Prefix (Optional)"
              placeholder="10.40."
              value={geoZoneForm.allowedIpPrefix}
              onChange={(e) => setGeoZoneForm((p) => ({ ...p, allowedIpPrefix: e.target.value }))}
            />
          </div>
        </div>
      </Modal>
    </div>
  );
}

interface HolidaysWorkspaceProps {
  holidays: CompanyHolidayDto[];
  leaveRequests: LeaveRequestDto[];
  canManageHolidays: boolean;
  addTrigger?: number;
}

export function HolidaysWorkspace({
  holidays,
  leaveRequests,
  canManageHolidays,
  addTrigger = 0,
}: HolidaysWorkspaceProps) {
  const dispatch = useAppDispatch();
  const holidayModal = useModal(false);
  const [holidayForm, setHolidayForm] = useState({
    name: '',
    holidayDate: isoDateOffset(14),
    region: 'Global',
    isOptional: false,
  });

  const [createHoliday, { isLoading: creatingHoliday }] = useCreateHolidayMutation();
  const [deleteHoliday] = useDeleteHolidayMutation();

  const lastTriggerRef = useRef(addTrigger);
  useEffect(() => {
    if (addTrigger > 0 && addTrigger !== lastTriggerRef.current) {
      lastTriggerRef.current = addTrigger;
      holidayModal.openModal();
    }
  }, [addTrigger, holidayModal]);

  const calendarEvents = useMemo<CalendarEventItem[]>(() => {
    const holidayItems: CalendarEventItem[] = holidays.map((h) => ({
      id: `hol-${h.id}`,
      title: h.name,
      startDate: h.holidayDate.slice(0, 10),
      endDate: h.holidayDate.slice(0, 10),
      kind: 'holiday',
      subtitle: `${h.region}${h.isOptional ? ' · Optional' : ''}`,
    }));
    const leaveItems: CalendarEventItem[] = leaveRequests
      .filter((l) => l.status !== 'Rejected' && l.status !== 'Cancelled')
      .map((l) => ({
        id: `lv-${l.id}`,
        title: `${l.employeeName}`,
        startDate: l.startDate.slice(0, 10),
        endDate: l.endDate.slice(0, 10),
        kind: l.status === 'Approved' ? 'approved-leave' : 'pending-leave',
        subtitle: `${l.leaveType} (${l.daysCount}d)`,
      }));
    return [...holidayItems, ...leaveItems];
  }, [holidays, leaveRequests]);

  const handleCreateHoliday = async () => {
    if (!holidayForm.name.trim() || !holidayForm.holidayDate) return;
    try {
      await createHoliday({
        name: holidayForm.name.trim(),
        holidayDate: holidayForm.holidayDate,
        region: holidayForm.region.trim() || 'Global',
        isOptional: holidayForm.isOptional,
      }).unwrap();
      holidayModal.closeModal();
      setHolidayForm({
        name: '',
        holidayDate: isoDateOffset(14),
        region: 'Global',
        isOptional: false,
      });
      dispatch(
        showToast({
          title: 'Holiday Added',
          body: 'Company holiday added to the shared calendar.',
          tone: 'success',
        })
      );
    } catch (err) {
      dispatch(showToast({ title: 'Holiday Failed', body: getApiErrorMessage(err), tone: 'danger' }));
    }
  };

  return (
    <div className="d-flex flex-column gap-4">
      <TeamCalendar
        events={calendarEvents}
        onSelectEvent={(ev) => {
          dispatch(
            showToast({
              title: ev.title,
              body: `${ev.startDate}${ev.endDate !== ev.startDate ? ` → ${ev.endDate}` : ''}${ev.subtitle ? ` · ${ev.subtitle}` : ''}`,
              tone: 'primary',
            })
          );
        }}
      />

      <Card
        title="Company Holidays"
        subtitle="Official organization holidays included in calendar planning"
      >
        {holidays.length === 0 ? (
          <EmptyState
            title="No holidays configured"
            description="Add public or regional holidays to share them with all teams."
          />
        ) : (
          <div className="row g-2">
            {holidays.map((h) => (
              <div key={h.id} className="col-12 md:col-6">
                <div
                  className="p-3 rounded-3 d-flex align-items-center justify-content-between gap-2"
                  style={{
                    backgroundColor: 'var(--bg-1)',
                    border: '1px solid var(--border-color)',
                  }}
                >
                  <div>
                    <div className="fw-semibold d-flex align-items-center gap-2 flex-wrap">
                      <span>{h.name}</span>
                      <Badge variant="subtle" tone="info" pill>
                        {h.region}
                      </Badge>
                      {h.isOptional && (
                        <Badge variant="subtle" tone="secondary" pill>
                          Optional
                        </Badge>
                      )}
                    </div>
                    <div className="small" style={{ color: 'var(--fg-3)' }}>
                      {h.holidayDate.slice(0, 10)}
                    </div>
                  </div>

                  {canManageHolidays && (
                    <Button
                      size="xs"
                      variant="subtle"
                      tone="danger"
                      onClick={() => void deleteHoliday(h.id)}
                    >
                      Remove
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Modal
        open={holidayModal.isOpen}
        onClose={holidayModal.closeModal}
        title="Add Company Holiday"
        subtitle="Publish a global or regional holiday to the shared team calendar"
        footer={
          <>
            <Button variant="subtle" tone="secondary" onClick={holidayModal.closeModal}>
              Cancel
            </Button>
            <Button loading={creatingHoliday} onClick={() => void handleCreateHoliday()}>
              Save Holiday
            </Button>
          </>
        }
      >
        <div className="d-flex flex-column gap-3">
          <TextField
            label="Holiday Name"
            placeholder="Independence Day"
            value={holidayForm.name}
            onChange={(e) => setHolidayForm((p) => ({ ...p, name: e.target.value }))}
          />
          <TextField
            label="Holiday Date"
            type="date"
            value={holidayForm.holidayDate}
            onChange={(e) => setHolidayForm((p) => ({ ...p, holidayDate: e.target.value }))}
          />
          <TextField
            label="Region"
            placeholder="Global, US, India, Europe"
            value={holidayForm.region}
            onChange={(e) => setHolidayForm((p) => ({ ...p, region: e.target.value }))}
          />
          <Checkbox
            label="Optional floating holiday"
            checked={holidayForm.isOptional}
            onChange={(e) => setHolidayForm((p) => ({ ...p, isOptional: e.target.checked }))}
          />
        </div>
      </Modal>
    </div>
  );
}

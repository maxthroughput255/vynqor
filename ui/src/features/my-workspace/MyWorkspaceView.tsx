import { useMemo, useState } from 'react';
import {
  Avatar,
  Badge,
  Button,
  Card,
  EmptyState,
  LeaveBalanceCard,
  PayslipSummaryCard,
  Stepper,
} from '@oceanslate/ui';
import {
  useToggleOnboardingTaskMutation,
  type AttendanceLogDto,
  type AuthUserDto,
  type CompanyAnnouncementDto,
  type EmployeeDto,
  type LeaveRequestDto,
  type OnboardingTaskDto,
  type PayrollRecordDto,
  type WorkspaceContextDto,
} from '../../store/hrmsApi';
import { useAppDispatch } from '../../store/hooks';
import { setSection } from '../../store/uiSlice';
import { buildPayslipEarnings, printPayslipStatement } from '../../utils/hrmsHelpers';

interface MyWorkspaceViewProps {
  currentUser: AuthUserDto;
  selfEmployee: EmployeeDto | null;
  operatorInitials: string;
  workspace?: WorkspaceContextDto;
  orgBrandName: string;
  myTodayAttendance: AttendanceLogDto | null;
  attendanceWorkMode: string;
  clockingIn: boolean;
  clockingOut: boolean;
  canSubmitLeave: boolean;
  myOnboardingTasks: OnboardingTaskDto[];
  myPayrollRecords: PayrollRecordDto[];
  myLeaveRequests: LeaveRequestDto[];
  announcements: CompanyAnnouncementDto[];
  onClockIn: () => void;
  onClockOut: () => void;
  onOpenAccountDrawer: () => void;
  onPrintVerificationLetter: (employeeId: string) => void;
  onRequestLeave: () => void;
}

export function MyWorkspaceView({
  currentUser,
  selfEmployee,
  operatorInitials,
  workspace,
  orgBrandName,
  myTodayAttendance,
  attendanceWorkMode,
  clockingIn,
  clockingOut,
  canSubmitLeave,
  myOnboardingTasks,
  myPayrollRecords,
  myLeaveRequests,
  announcements,
  onClockIn,
  onClockOut,
  onOpenAccountDrawer,
  onPrintVerificationLetter,
  onRequestLeave,
}: MyWorkspaceViewProps) {
  const dispatch = useAppDispatch();
  const [selectedSelfPayslipId, setSelectedSelfPayslipId] = useState<string | null>(null);
  const [toggleOnboardingTask] = useToggleOnboardingTaskMutation();

  const selectedSelfPayslip = useMemo(
    () =>
      myPayrollRecords.find((r) => r.id === selectedSelfPayslipId) ?? myPayrollRecords[0] ?? null,
    [myPayrollRecords, selectedSelfPayslipId]
  );

  return (
    <div className="d-flex flex-column gap-4">
      <Card variant="subtle" tone="primary">
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-3">
          <div className="d-flex align-items-center gap-3 min-w-0">
            <Avatar
              size="xl"
              src={currentUser.avatarUrl ?? undefined}
              alt={currentUser.displayName}
              initials={operatorInitials}
              tone="primary"
              status="online"
            />
            <div className="min-w-0">
              <div className="d-flex flex-wrap align-items-center gap-2">
                <h5 className="fw-bold mb-0">{currentUser.displayName}</h5>
                <Badge variant="subtle" tone="primary" pill>
                  {currentUser.roleName}
                </Badge>
                {currentUser.employeeCode && (
                  <Badge variant="subtle" tone="secondary" pill>
                    {currentUser.employeeCode}
                  </Badge>
                )}
              </div>
              <div className="small mt-1" style={{ color: 'var(--fg-2)' }}>
                {currentUser.jobTitle || 'Team Member'}
                {currentUser.departmentName ? ` · ${currentUser.departmentName}` : ''}
                {currentUser.location ? ` · ${currentUser.location}` : ''}
              </div>
              <div className="small" style={{ color: 'var(--fg-3)' }}>
                {currentUser.email}
              </div>
            </div>
          </div>

          <div className="d-flex flex-wrap align-items-center gap-2">
            {currentUser.employeeId &&
              (myTodayAttendance && !myTodayAttendance.checkOutUtc ? (
                <Button
                  size="sm"
                  variant="solid"
                  tone="secondary"
                  loading={clockingOut}
                  onClick={onClockOut}
                >
                  Clock Out ({attendanceWorkMode})
                </Button>
              ) : !myTodayAttendance ? (
                <Button
                  size="sm"
                  variant="solid"
                  tone="success"
                  loading={clockingIn}
                  onClick={onClockIn}
                >
                  Clock In Today
                </Button>
              ) : (
                <Badge variant="subtle" tone="success" pill dot>
                  Shift Logged ({myTodayAttendance.totalHours.toFixed(2)}h)
                </Badge>
              ))}
            <Button size="sm" variant="outline" tone="primary" onClick={onOpenAccountDrawer}>
              My Account & Photo
            </Button>
            {currentUser.employeeId && (
              <Button
                size="sm"
                variant="outline"
                tone="secondary"
                onClick={() => onPrintVerificationLetter(currentUser.employeeId!)}
              >
                Verification Letter
              </Button>
            )}
            {canSubmitLeave && currentUser.employeeId && (
              <Button size="sm" onClick={onRequestLeave}>
                + Request Leave
              </Button>
            )}
          </div>
        </div>
      </Card>

      {selfEmployee ? (
        <div className="row g-3 align-items-stretch">
          <div className="col-12 lg:col-5">
            <LeaveBalanceCard
              title="My Leave Balances"
              period={workspace?.fiscalYearLabel ?? 'Current Year'}
              quotas={[
                {
                  id: 'annual',
                  type: 'Annual Leave',
                  used: Math.max(
                    0,
                    (workspace?.annualLeaveQuota ?? 20) - selfEmployee.annualLeaveBalance
                  ),
                  total: workspace?.annualLeaveQuota ?? 20,
                  tone: 'primary',
                },
                {
                  id: 'sick',
                  type: 'Sick Leave',
                  used: Math.max(
                    0,
                    (workspace?.sickLeaveQuota ?? 10) - selfEmployee.sickLeaveBalance
                  ),
                  total: workspace?.sickLeaveQuota ?? 10,
                  tone: 'secondary',
                },
              ]}
              onRequestLeave={canSubmitLeave ? onRequestLeave : undefined}
            />
          </div>

          <div className="col-12 lg:col-7">
            <Card
              title="My Onboarding Milestones"
              subtitle={`${myOnboardingTasks.filter((t) => t.isCompleted).length} of ${myOnboardingTasks.length} completed`}
              className="h-100"
            >
              {myOnboardingTasks.length === 0 ? (
                <EmptyState
                  title="All caught up"
                  description="No pending onboarding tasks assigned to your profile."
                />
              ) : (
                <Stepper
                  orientation="vertical"
                  tone="primary"
                  steps={myOnboardingTasks.map((t, idx) => {
                    const firstPending = myOnboardingTasks.findIndex((x) => !x.isCompleted);
                    return {
                      id: t.id,
                      title: t.title,
                      subtitle: `${t.category} · ${t.isCompleted ? 'Completed' : 'Pending'}`,
                      completed: t.isCompleted,
                      current: idx === firstPending,
                    };
                  })}
                  onStepClick={(step) => {
                    if (!currentUser.employeeId) return;
                    void toggleOnboardingTask({
                      employeeId: currentUser.employeeId,
                      taskId: step.id,
                    });
                  }}
                />
              )}
            </Card>
          </div>
        </div>
      ) : null}

      <div className="row g-3 align-items-stretch">
        <div className="col-12 xl:col-6">
          <Card
            title="My Payslips"
            subtitle="Your personal monthly earnings & deductions"
            className="h-100"
          >
            {myPayrollRecords.length === 0 ? (
              <EmptyState
                title="No payslips generated yet"
                description="Payslips appear here once monthly payroll is processed."
              />
            ) : (
              <div className="d-flex flex-column gap-3">
                <div className="d-flex flex-wrap gap-2">
                  {myPayrollRecords.map((rec) => {
                    const label = `${rec.year}-${String(rec.month).padStart(2, '0')}`;
                    const active = selectedSelfPayslip?.id === rec.id;
                    return (
                      <Button
                        key={rec.id}
                        size="xs"
                        variant={active ? 'solid' : 'outline'}
                        tone="primary"
                        onClick={() => setSelectedSelfPayslipId(rec.id)}
                      >
                        {label} · ${rec.netPay.toLocaleString()}
                      </Button>
                    );
                  })}
                </div>

                {selectedSelfPayslip && (
                  <PayslipSummaryCard
                    period={`${selectedSelfPayslip.year}-${String(selectedSelfPayslip.month).padStart(2, '0')}`}
                    payDate={selectedSelfPayslip.payDate.slice(0, 10)}
                    employeeName={selectedSelfPayslip.employeeName}
                    employeeId={selectedSelfPayslip.employeeCode}
                    grossPay={`$${(selectedSelfPayslip.grossPay + (selectedSelfPayslip.reimbursementPay ?? 0)).toLocaleString()}`}
                    totalDeductions={`$${(selectedSelfPayslip.taxDeduction + selectedSelfPayslip.benefitDeduction).toLocaleString()}`}
                    netPay={`$${selectedSelfPayslip.netPay.toLocaleString()}`}
                    paid={selectedSelfPayslip.isDisbursed}
                    earnings={buildPayslipEarnings(selectedSelfPayslip)}
                    deductions={[
                      {
                        label: `Income Tax (${workspace?.incomeTaxRatePercent ?? 18}%)`,
                        amount: `$${selectedSelfPayslip.taxDeduction.toLocaleString()}`,
                      },
                      {
                        label: `Benefits & PF (${workspace?.benefitRatePercent ?? 6}%)`,
                        amount: `$${selectedSelfPayslip.benefitDeduction.toLocaleString()}`,
                      },
                    ]}
                    onDownload={() =>
                      printPayslipStatement(
                        selectedSelfPayslip,
                        orgBrandName,
                        workspace?.incomeTaxRatePercent ?? 18,
                        workspace?.benefitRatePercent ?? 6
                      )
                    }
                  />
                )}
              </div>
            )}
          </Card>
        </div>

        <div className="col-12 xl:col-6">
          <Card
            title="My Leave Requests"
            subtitle="Recent time-off applications & reviewer decisions"
            className="h-100"
          >
            {myLeaveRequests.length === 0 ? (
              <EmptyState
                title="No leave requests submitted"
                description="Use Request Leave above to plan time off."
              />
            ) : (
              <div className="d-flex flex-column gap-2">
                {myLeaveRequests.map((lr) => (
                  <div
                    key={lr.id}
                    className="p-3 rounded-3 d-flex flex-wrap align-items-center justify-content-between gap-2"
                    style={{
                      backgroundColor: 'var(--bg-1)',
                      border: '1px solid var(--border-color)',
                    }}
                  >
                    <div>
                      <div className="fw-semibold">
                        {lr.leaveType} Leave · {lr.daysCount} day(s)
                      </div>
                      <div className="small" style={{ color: 'var(--fg-3)' }}>
                        {lr.startDate.slice(0, 10)} → {lr.endDate.slice(0, 10)}
                        {lr.reason ? ` · ${lr.reason}` : ''}
                      </div>
                    </div>
                    <Badge
                      variant="subtle"
                      tone={
                        lr.status === 'Approved'
                          ? 'success'
                          : lr.status === 'Rejected'
                            ? 'danger'
                            : 'warning'
                      }
                      pill
                      dot
                    >
                      {lr.status}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>

      {announcements.length > 0 && (
        <Card
          title="Company Announcements"
          subtitle="Latest people updates, benefits notices, and policy reminders"
          header={
            <div className="d-flex align-items-center justify-content-between gap-2">
              <span className="fw-semibold">Company Announcements</span>
              <Button
                size="xs"
                variant="subtle"
                tone="primary"
                onClick={() => dispatch(setSection('helpdesk'))}
              >
                Open Helpdesk & News
              </Button>
            </div>
          }
        >
          <div className="row g-3">
            {announcements.slice(0, 2).map((ann) => (
              <div key={ann.id} className="col-12 md:col-6">
                <div
                  className="p-3 rounded-3 h-100"
                  style={{
                    backgroundColor: 'var(--bg-1)',
                    border: '1px solid var(--border-color)',
                  }}
                >
                  <div className="d-flex align-items-center justify-content-between gap-2 mb-1">
                    <span className="fw-semibold">{ann.title}</span>
                    <Badge variant="subtle" tone={ann.isPinned ? 'primary' : 'info'} pill>
                      {ann.category}
                    </Badge>
                  </div>
                  <p className="small mb-1" style={{ color: 'var(--fg-2)' }}>
                    {ann.body}
                  </p>
                  <div className="small" style={{ color: 'var(--fg-3)' }}>
                    {ann.publishedByName} · {ann.publishedAtUtc.slice(0, 10)}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}

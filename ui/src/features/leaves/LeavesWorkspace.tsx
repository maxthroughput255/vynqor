import { useState } from 'react';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  LeaveApprovalCard,
  Modal,
  SelectField,
  Tabs,
  TextField,
} from '@oceanslate/ui';
import {
  getApiErrorMessage,
  useCreateApprovalDelegationMutation,
  useGetApprovalDelegationsQuery,
  useRevokeApprovalDelegationMutation,
  useRunLeaveYearEndRolloverMutation,
  type EmployeeDto,
  type LeaveRequestDto,
} from '../../store/hrmsApi';
import { useAppDispatch } from '../../store/hooks';
import { showToast } from '../../store/uiSlice';
import { isoDateOffset } from '../../utils/hrmsHelpers';

interface LeavesWorkspaceProps {
  leaveRequests: LeaveRequestDto[];
  employees?: EmployeeDto[];
  currentEmployeeId?: string | null;
  canApproveLeave: boolean;
  onDecideLeave: (id: string, approve: boolean) => void;
}

export function LeavesWorkspace({
  leaveRequests,
  employees = [],
  currentEmployeeId,
  canApproveLeave,
  onDecideLeave,
}: LeavesWorkspaceProps) {
  const dispatch = useAppDispatch();
  const [delegationModalOpen, setDelegationModalOpen] = useState(false);
  const [delForm, setDelForm] = useState({
    delegatorEmployeeId: currentEmployeeId ?? '',
    delegateEmployeeId: '',
    scope: 'All Approvals',
    startDate: isoDateOffset(0),
    endDate: isoDateOffset(7),
    reason: '',
  });

  const { data: delegations = [] } = useGetApprovalDelegationsQuery();
  const [createDelegation, { isLoading: savingDelegation }] =
    useCreateApprovalDelegationMutation();
  const [revokeDelegation] = useRevokeApprovalDelegationMutation();
  const [runRollover, { isLoading: runningRollover }] = useRunLeaveYearEndRolloverMutation();
  const [rolloverModalOpen, setRolloverModalOpen] = useState(false);
  const [rolloverForm, setRolloverForm] = useState({
    maxCarryForwardDays: '10',
    baseAnnualGrant: '20',
    encashExcess: true,
  });

  const handleRunRollover = async () => {
    try {
      const res = await runRollover({
        maxCarryForwardDays: Number(rolloverForm.maxCarryForwardDays) || 10,
        baseAnnualGrant: Number(rolloverForm.baseAnnualGrant) || 20,
        encashExcess: rolloverForm.encashExcess,
      }).unwrap();
      setRolloverModalOpen(false);
      dispatch(
        showToast({
          title: 'Year-End Leave Rollover Complete',
          body: `Processed ${res.employeesProcessed} staff: ${res.totalCarriedForwardDays}d carried forward, ${res.totalEncashedDays}d encashed ($${res.estimatedEncashmentPayout.toLocaleString()}).`,
          tone: 'success',
        })
      );
    } catch (err) {
      dispatch(
        showToast({
          title: 'Rollover Failed',
          body: getApiErrorMessage(err, 'Unable to execute leave rollover.'),
          tone: 'danger',
        })
      );
    }
  };

  const handleSaveDelegation = async () => {
    const delegateId =
      delForm.delegateEmployeeId ||
      employees.find((e) => e.id !== (delForm.delegatorEmployeeId || currentEmployeeId))?.id;
    if (!delegateId) {
      dispatch(
        showToast({
          title: 'Select Proxy Approver',
          body: 'Choose a colleague to cover leave approvals while away.',
          tone: 'danger',
        })
      );
      return;
    }
    try {
      await createDelegation({
        delegatorEmployeeId: canApproveLeave && delForm.delegatorEmployeeId ? delForm.delegatorEmployeeId : undefined,
        delegateEmployeeId: delegateId,
        scope: delForm.scope,
        startDate: delForm.startDate,
        endDate: delForm.endDate,
        reason: delForm.reason.trim(),
      }).unwrap();
      setDelegationModalOpen(false);
      setDelForm((p) => ({ ...p, reason: '' }));
      dispatch(
        showToast({
          title: 'Approval Delegation Saved',
          body: 'Proxy manager now has temporary approval coverage.',
          tone: 'success',
        })
      );
    } catch (err) {
      dispatch(
        showToast({
          title: 'Delegation Failed',
          body: getApiErrorMessage(err, 'Unable to create delegation.'),
          tone: 'danger',
        })
      );
    }
  };

  return (
    <div className="d-flex flex-column gap-3">
      <Tabs
        variant="underline"
        items={[
          {
            id: 'requests',
            label: `Leave Requests (${leaveRequests.length})`,
            content: (
              <div className="pt-3 d-flex flex-column gap-3">
                {canApproveLeave && (
                  <div className="d-flex justify-content-end">
                    <Button
                      size="sm"
                      variant="outline"
                      tone="secondary"
                      onClick={() => setRolloverModalOpen(true)}
                    >
                      Year-End Carry-Forward & Encashment
                    </Button>
                  </div>
                )}
                {leaveRequests.length === 0 ? (
                  <EmptyState
                    title="No leave requests"
                    description="Submit a new leave request to track employee time off."
                  />
                ) : (
                  <div className="row g-3">
                    {leaveRequests.map((lr) => (
                      <div key={lr.id} className="col-12 xl:col-6">
                        <LeaveApprovalCard
                          employeeName={lr.employeeName}
                          employeeMeta={`${lr.employeeCode} · ${lr.departmentName}`}
                          leaveType={`${lr.leaveType} Leave`}
                          dateRange={`${lr.startDate.slice(0, 10)} → ${lr.endDate.slice(0, 10)}`}
                          daysCount={lr.daysCount}
                          reason={lr.reason ?? undefined}
                          status={
                            lr.status === 'Approved'
                              ? 'approved'
                              : lr.status === 'Rejected'
                                ? 'rejected'
                                : 'pending'
                          }
                          onApprove={canApproveLeave ? () => onDecideLeave(lr.id, true) : undefined}
                          onReject={canApproveLeave ? () => onDecideLeave(lr.id, false) : undefined}
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ),
          },
          {
            id: 'delegations',
            label: `Approval Delegations (${delegations.filter((d) => d.isActive).length})`,
            content: (
              <div className="pt-3 d-flex flex-column gap-3">
                <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">
                  <div className="small" style={{ color: 'var(--fg-2)' }}>
                    Assign a temporary out-of-office proxy approver so team requests keep moving smoothly.
                  </div>
                  {canApproveLeave && (
                    <Button
                      size="sm"
                      disabled={employees.length < 2}
                      onClick={() => {
                        setDelForm((p) => ({
                          ...p,
                          delegatorEmployeeId: currentEmployeeId ?? employees[0]?.id ?? '',
                          delegateEmployeeId:
                            employees.find((e) => e.id !== (currentEmployeeId ?? employees[0]?.id))?.id ?? '',
                        }));
                        setDelegationModalOpen(true);
                      }}
                    >
                      + Delegate Approvals
                    </Button>
                  )}
                </div>

                {delegations.length === 0 ? (
                  <Card>
                    <EmptyState
                      title="No active approval delegations"
                      description="Delegate leave approval authority to a peer manager before scheduled time off."
                    />
                  </Card>
                ) : (
                  <div className="row g-3">
                    {delegations.map((del) => (
                      <div key={del.id} className="col-12 md:col-6">
                        <Card className="h-100">
                          <div className="d-flex flex-column gap-2">
                            <div className="d-flex justify-content-between align-items-start gap-2">
                              <div>
                                <div className="fw-bold">
                                  {del.delegatorName} → {del.delegateName}
                                </div>
                                <div className="small" style={{ color: 'var(--fg-2)' }}>
                                  {del.scope} · {del.startDate.slice(0, 10)} to {del.endDate.slice(0, 10)}
                                </div>
                              </div>
                              <Badge variant="subtle" tone={del.isActive ? 'success' : 'secondary'} pill dot>
                                {del.isActive ? 'Active' : 'Revoked'}
                              </Badge>
                            </div>
                            {del.reason && (
                              <div className="small" style={{ color: 'var(--fg-2)' }}>
                                {del.reason}
                              </div>
                            )}
                            {canApproveLeave && del.isActive && (
                              <div className="d-flex justify-content-end pt-2 border-top mt-auto">
                                <Button
                                  size="xs"
                                  variant="outline"
                                  tone="danger"
                                  onClick={() => void revokeDelegation(del.id)}
                                >
                                  Revoke Delegation
                                </Button>
                              </div>
                            )}
                          </div>
                        </Card>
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
        open={delegationModalOpen}
        onClose={() => setDelegationModalOpen(false)}
        size="md"
        headerTone="primary"
        title="Out-of-Office Approval Delegation"
        subtitle="Allow a proxy manager to review and approve team requests while you are away"
        footer={
          <>
            <Button size="sm" variant="subtle" tone="secondary" onClick={() => setDelegationModalOpen(false)}>
              Cancel
            </Button>
            <Button size="sm" loading={savingDelegation} onClick={() => void handleSaveDelegation()}>
              Activate Delegation
            </Button>
          </>
        }
      >
        <div className="row g-3">
          {canApproveLeave && (
            <div className="col-12">
              <SelectField
                controlSize="sm"
                label="Delegating Manager"
                value={delForm.delegatorEmployeeId}
                onChange={(e) => setDelForm((p) => ({ ...p, delegatorEmployeeId: e.target.value }))}
                options={employees.map((e) => ({ value: e.id, label: `${e.fullName} (${e.role})` }))}
              />
            </div>
          )}
          <div className="col-12">
            <SelectField
              controlSize="sm"
              label="Proxy Approver"
              value={delForm.delegateEmployeeId}
              onChange={(e) => setDelForm((p) => ({ ...p, delegateEmployeeId: e.target.value }))}
              options={employees
                .filter((e) => e.id !== delForm.delegatorEmployeeId)
                .map((e) => ({ value: e.id, label: `${e.fullName} (${e.role})` }))}
            />
          </div>
          <div className="col-12 sm:col-6">
            <TextField
              controlSize="sm"
              label="Start Date"
              type="date"
              value={delForm.startDate}
              onChange={(e) => setDelForm((p) => ({ ...p, startDate: e.target.value }))}
            />
          </div>
          <div className="col-12 sm:col-6">
            <TextField
              controlSize="sm"
              label="End Date"
              type="date"
              value={delForm.endDate}
              onChange={(e) => setDelForm((p) => ({ ...p, endDate: e.target.value }))}
            />
          </div>
          <div className="col-12">
            <TextField
              controlSize="sm"
              label="Coverage Reason (Optional)"
              placeholder="Annual leave or offsite travel coverage"
              value={delForm.reason}
              onChange={(e) => setDelForm((p) => ({ ...p, reason: e.target.value }))}
            />
          </div>
        </div>
      </Modal>

      <Modal
        open={rolloverModalOpen}
        onClose={() => setRolloverModalOpen(false)}
        size="sm"
        headerTone="primary"
        title="Year-End Leave Carry-Forward & Encashment"
        subtitle="Cap unused annual balances and grant next year's quota across active staff"
        footer={
          <>
            <Button size="sm" variant="subtle" tone="secondary" onClick={() => setRolloverModalOpen(false)}>
              Cancel
            </Button>
            <Button size="sm" loading={runningRollover} onClick={() => void handleRunRollover()}>
              Run Rollover Batch
            </Button>
          </>
        }
      >
        <div className="d-flex flex-column gap-3">
          <TextField
            controlSize="sm"
            label="Max Carry-Forward Cap (Days)"
            type="number"
            min="0"
            max="30"
            value={rolloverForm.maxCarryForwardDays}
            onChange={(e) => setRolloverForm((p) => ({ ...p, maxCarryForwardDays: e.target.value }))}
          />
          <TextField
            controlSize="sm"
            label="New Year Base Leave Grant (Days)"
            type="number"
            min="10"
            max="40"
            value={rolloverForm.baseAnnualGrant}
            onChange={(e) => setRolloverForm((p) => ({ ...p, baseAnnualGrant: e.target.value }))}
          />
        </div>
      </Modal>
    </div>
  );
}

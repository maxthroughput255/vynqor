import { useEffect, useRef, useState } from 'react';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  GoalProgressCard,
  MeritAndPipCard,
  Modal,
  NineBoxGrid,
  OneOnOneAndFeedbackCard,
  SelectField,
  Spinner,
  StatCard,
  Switch,
  Tabs,
  TextField,
  type GoalStatusKey,
  type NineBoxTalentItem,
} from '@oceanslate/ui';
import {
  getApiErrorMessage,
  useApplyMeritNominationMutation,
  useCompleteManagerReviewMutation,
  useCompleteOneOnOneMutation,
  useCreateMeritNominationMutation,
  useCreateOneOnOneMutation,
  useCreatePerformanceGoalMutation,
  useCreatePerformanceReviewMutation,
  useCreatePipPlanMutation,
  useDeleteSuccessionPlanMutation,
  useGetFeedback360Query,
  useGetMeritNominationsQuery,
  useGetOneOnOneMeetingsQuery,
  useGetPipPlansQuery,
  useGetSuccessionPlansQuery,
  useSubmitFeedback360Mutation,
  useSubmitSelfReviewMutation,
  useUpdatePerformanceGoalMutation,
  useUpdatePipPlanMutation,
  useUpsertSuccessionPlanMutation,
  type EmployeeDto,
  type PerformanceGoalDto,
  type PerformanceReviewDto,
} from '../../store/hrmsApi';
import { useAppDispatch } from '../../store/hooks';
import { showToast } from '../../store/uiSlice';
import { isoDateOffset } from '../../utils/hrmsHelpers';

interface PerformanceWorkspaceProps {
  performanceGoals: PerformanceGoalDto[];
  performanceReviews: PerformanceReviewDto[];
  loadingGoals: boolean;
  loadingReviews: boolean;
  employees: EmployeeDto[];
  currentEmployeeId?: string | null;
  canManagePerformance: boolean;
  addGoalTrigger?: number;
  startReviewTrigger?: number;
}

export function PerformanceWorkspace({
  performanceGoals,
  performanceReviews,
  loadingGoals,
  loadingReviews,
  employees,
  currentEmployeeId,
  canManagePerformance,
  addGoalTrigger = 0,
  startReviewTrigger = 0,
}: PerformanceWorkspaceProps) {
  const dispatch = useAppDispatch();
  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [goalForm, setGoalForm] = useState({
    employeeId: '',
    title: '',
    cycleLabel: 'FY 2026 Q4',
    metricTarget: '',
    ownerNote: '',
  });
  const [reviewCreateModalOpen, setReviewCreateModalOpen] = useState(false);
  const [reviewCreateForm, setReviewCreateForm] = useState({
    employeeId: '',
    cycleLabel: 'FY 2026 Annual',
    reviewerEmployeeId: '',
  });
  const [selfReviewTarget, setSelfReviewTarget] = useState<PerformanceReviewDto | null>(null);
  const [selfReviewForm, setSelfReviewForm] = useState({ selfRating: '5', selfSummary: '' });
  const [mgrReviewTarget, setMgrReviewTarget] = useState<PerformanceReviewDto | null>(null);
  const [mgrReviewForm, setMgrReviewForm] = useState({
    managerRating: '5',
    managerFeedback: '',
    proposedSalaryIncreasePercent: '8',
    applySalaryIncrease: false,
  });

  const [successionModalOpen, setSuccessionModalOpen] = useState(false);
  const [editingPlanId, setEditingPlanId] = useState<string | null>(null);
  const [successionForm, setSuccessionForm] = useState({
    employeeId: '',
    targetRoleTitle: '',
    performanceTier: '3',
    potentialTier: '3',
    readinessHorizon: 'Ready Now',
    retentionRisk: 'Low',
    backupEmployeeId: '',
    developmentFocus: '',
  });
  const [oneOnOneModalOpen, setOneOnOneModalOpen] = useState(false);
  const [oneOnOneForm, setOneOnOneForm] = useState({
    employeeId: employees[0]?.id ?? '',
    managerEmployeeId: currentEmployeeId ?? '',
    meetingDate: isoDateOffset(3),
    agenda: '',
    actionItems: '',
    moodRating: '4',
  });
  const [feedback360ModalOpen, setFeedback360ModalOpen] = useState(false);
  const [fbForm, setFbForm] = useState({
    subjectEmployeeId: employees[0]?.id ?? '',
    relationshipType: 'Peer',
    cycleLabel: 'FY 2026 Q4',
    rating: '5',
    strengths: '',
    growthAreas: '',
    isAnonymous: true,
  });

  const [createPerformanceGoal, { isLoading: creatingGoal }] = useCreatePerformanceGoalMutation();
  const [updatePerformanceGoal] = useUpdatePerformanceGoalMutation();
  const [createPerformanceReview, { isLoading: creatingReview }] =
    useCreatePerformanceReviewMutation();
  const [submitSelfReview, { isLoading: submittingSelfReview }] = useSubmitSelfReviewMutation();
  const [completeManagerReview, { isLoading: completingReview }] =
    useCompleteManagerReviewMutation();
  const { data: successionPlans = [], isLoading: loadingSuccession } = useGetSuccessionPlansQuery();
  const [upsertSuccessionPlan, { isLoading: savingSuccession }] = useUpsertSuccessionPlanMutation();
  const [deleteSuccessionPlan] = useDeleteSuccessionPlanMutation();
  const { data: oneOnOnes = [] } = useGetOneOnOneMeetingsQuery();
  const [createOneOnOne, { isLoading: creatingOneOnOne }] = useCreateOneOnOneMutation();
  const [completeOneOnOne] = useCompleteOneOnOneMutation();
  const { data: feedback360List = [] } = useGetFeedback360Query();
  const [submitFeedback360, { isLoading: submitting360 }] = useSubmitFeedback360Mutation();
  const { data: meritNominations = [] } = useGetMeritNominationsQuery();
  const [createMeritNomination, { isLoading: creatingMerit }] = useCreateMeritNominationMutation();
  const [applyMeritNomination] = useApplyMeritNominationMutation();
  const { data: pipPlans = [] } = useGetPipPlansQuery();
  const [createPipPlan, { isLoading: creatingPip }] = useCreatePipPlanMutation();
  const [updatePipPlan] = useUpdatePipPlanMutation();

  const [meritModalOpen, setMeritModalOpen] = useState(false);
  const [meritForm, setMeritForm] = useState({
    employeeId: '',
    cycleLabel: 'FY 2026 Annual Merit',
    meritIncreasePercent: '8',
    bonusAmount: '8000',
    compaRatioPercent: '100',
    calibrationRating: '5',
    justification: '',
  });
  const [pipModalOpen, setPipModalOpen] = useState(false);
  const [pipForm, setPipForm] = useState({
    employeeId: '',
    coachEmployeeId: '',
    title: '',
    durationDays: '60',
    startDate: isoDateOffset(0),
    milestonesSummary: '',
  });

  const handleCreateMerit = async () => {
    const empId = meritForm.employeeId || employees[0]?.id;
    if (!empId) return;
    try {
      await createMeritNomination({
        employeeId: empId,
        cycleLabel: meritForm.cycleLabel,
        meritIncreasePercent: Number(meritForm.meritIncreasePercent) || 0,
        bonusAmount: Number(meritForm.bonusAmount) || 0,
        compaRatioPercent: Number(meritForm.compaRatioPercent) || 100,
        calibrationRating: Number(meritForm.calibrationRating) || 4,
        justification: meritForm.justification.trim() || 'Annual calibration review',
      }).unwrap();
      setMeritModalOpen(false);
      setMeritForm((p) => ({ ...p, justification: '' }));
      dispatch(showToast({ title: 'Merit Nominated', body: 'Added nomination to compensation calibration.', tone: 'success' }));
    } catch (err) {
      dispatch(showToast({ title: 'Nomination Failed', body: getApiErrorMessage(err), tone: 'danger' }));
    }
  };

  const handleCreatePip = async () => {
    const empId = pipForm.employeeId || employees[0]?.id;
    if (!empId || !pipForm.title.trim()) {
      dispatch(showToast({ title: 'Missing PIP Details', body: 'Select an employee and enter a coaching plan title.', tone: 'danger' }));
      return;
    }
    try {
      await createPipPlan({
        employeeId: empId,
        coachEmployeeId: pipForm.coachEmployeeId || undefined,
        title: pipForm.title.trim(),
        durationDays: Number(pipForm.durationDays) || 60,
        startDate: pipForm.startDate,
        milestonesSummary: pipForm.milestonesSummary.trim(),
      }).unwrap();
      setPipModalOpen(false);
      setPipForm((p) => ({ ...p, title: '', milestonesSummary: '' }));
      dispatch(showToast({ title: 'PIP Created', body: 'Performance improvement milestones activated.', tone: 'success' }));
    } catch (err) {
      dispatch(showToast({ title: 'Create Failed', body: getApiErrorMessage(err), tone: 'danger' }));
    }
  };

  const handleCreateOneOnOne = async () => {
    const empId = oneOnOneForm.employeeId || employees[0]?.id;
    const mgrId = oneOnOneForm.managerEmployeeId || currentEmployeeId || employees[1]?.id;
    if (!empId || !mgrId || !oneOnOneForm.agenda.trim()) {
      dispatch(showToast({ title: 'Missing 1:1 Details', body: 'Select employee, coach, and meeting agenda.', tone: 'danger' }));
      return;
    }
    try {
      await createOneOnOne({
        employeeId: empId,
        managerEmployeeId: mgrId,
        meetingDate: oneOnOneForm.meetingDate,
        agenda: oneOnOneForm.agenda.trim(),
        actionItems: oneOnOneForm.actionItems.trim(),
        moodRating: Number(oneOnOneForm.moodRating) || 4,
      }).unwrap();
      setOneOnOneModalOpen(false);
      setOneOnOneForm((p) => ({ ...p, agenda: '', actionItems: '' }));
      dispatch(showToast({ title: '1-on-1 Scheduled', body: 'Added coaching session to performance timeline.', tone: 'success' }));
    } catch (err) {
      dispatch(showToast({ title: 'Schedule Failed', body: getApiErrorMessage(err), tone: 'danger' }));
    }
  };

  const handleSubmit360 = async () => {
    if (!fbForm.subjectEmployeeId || !fbForm.strengths.trim()) {
      dispatch(showToast({ title: 'Missing Feedback', body: 'Select colleague and highlight observed strengths.', tone: 'danger' }));
      return;
    }
    try {
      await submitFeedback360({
        subjectEmployeeId: fbForm.subjectEmployeeId,
        reviewerEmployeeId: currentEmployeeId ?? undefined,
        relationshipType: fbForm.relationshipType,
        cycleLabel: fbForm.cycleLabel,
        rating: Number(fbForm.rating) || 5,
        strengths: fbForm.strengths.trim(),
        growthAreas: fbForm.growthAreas.trim(),
        isAnonymous: fbForm.isAnonymous,
      }).unwrap();
      setFeedback360ModalOpen(false);
      setFbForm((p) => ({ ...p, strengths: '', growthAreas: '' }));
      dispatch(showToast({ title: '360° Feedback Submitted', body: 'Feedback recorded in continuous performance review cycle.', tone: 'success' }));
    } catch (err) {
      dispatch(showToast({ title: 'Feedback Failed', body: getApiErrorMessage(err), tone: 'danger' }));
    }
  };

  const openNominateSuccession = (existing?: NineBoxTalentItem) => {
    if (existing) {
      const full = successionPlans.find((s) => s.id === existing.id);
      setEditingPlanId(existing.id);
      setSuccessionForm({
        employeeId: existing.employeeId,
        targetRoleTitle: existing.targetRoleTitle,
        performanceTier: String(existing.performanceTier),
        potentialTier: String(existing.potentialTier),
        readinessHorizon: existing.readinessHorizon,
        retentionRisk: existing.retentionRisk,
        backupEmployeeId: full?.backupEmployeeId ?? '',
        developmentFocus: full?.developmentFocus ?? '',
      });
    } else {
      setEditingPlanId(null);
      setSuccessionForm({
        employeeId: employees[0]?.id ?? '',
        targetRoleTitle: '',
        performanceTier: '3',
        potentialTier: '3',
        readinessHorizon: 'Ready Now',
        retentionRisk: 'Low',
        backupEmployeeId: '',
        developmentFocus: '',
      });
    }
    setSuccessionModalOpen(true);
  };

  const handleSaveSuccession = async () => {
    if (!successionForm.employeeId || !successionForm.targetRoleTitle.trim()) {
      dispatch(
        showToast({
          title: 'Missing Calibration Fields',
          body: 'Select an employee and enter a target succession role.',
          tone: 'danger',
        })
      );
      return;
    }
    try {
      await upsertSuccessionPlan({
        employeeId: successionForm.employeeId,
        targetRoleTitle: successionForm.targetRoleTitle.trim(),
        performanceTier: Number(successionForm.performanceTier),
        potentialTier: Number(successionForm.potentialTier),
        readinessHorizon: successionForm.readinessHorizon,
        retentionRisk: successionForm.retentionRisk,
        backupEmployeeId: successionForm.backupEmployeeId || null,
        developmentFocus: successionForm.developmentFocus.trim(),
      }).unwrap();
      setSuccessionModalOpen(false);
      dispatch(
        showToast({
          title: 'Succession Plan Saved',
          body: 'Updated 9-Box talent calibration & backup pipeline.',
          tone: 'success',
        })
      );
    } catch (err) {
      dispatch(
        showToast({
          title: 'Calibration Failed',
          body: getApiErrorMessage(err, 'Unable to save succession plan.'),
          tone: 'danger',
        })
      );
    }
  };

  const lastGoalTriggerRef = useRef(addGoalTrigger);
  useEffect(() => {
    if (addGoalTrigger > 0 && addGoalTrigger !== lastGoalTriggerRef.current) {
      lastGoalTriggerRef.current = addGoalTrigger;
      setGoalForm({
        employeeId: currentEmployeeId ?? employees[0]?.id ?? '',
        title: '',
        cycleLabel: 'FY 2026 Q4',
        metricTarget: '',
        ownerNote: '',
      });
      setGoalModalOpen(true);
    }
  }, [addGoalTrigger, currentEmployeeId, employees]);

  const lastReviewTriggerRef = useRef(startReviewTrigger);
  useEffect(() => {
    if (startReviewTrigger > 0 && startReviewTrigger !== lastReviewTriggerRef.current) {
      lastReviewTriggerRef.current = startReviewTrigger;
      setReviewCreateForm({
        employeeId: employees[0]?.id ?? '',
        cycleLabel: 'FY 2026 Annual',
        reviewerEmployeeId: currentEmployeeId ?? '',
      });
      setReviewCreateModalOpen(true);
    }
  }, [startReviewTrigger, currentEmployeeId, employees]);

  const handleCreateGoal = async () => {
    try {
      await createPerformanceGoal({
        employeeId: goalForm.employeeId || currentEmployeeId || undefined,
        title: goalForm.title.trim(),
        cycleLabel: goalForm.cycleLabel.trim(),
        metricTarget: goalForm.metricTarget.trim(),
        ownerNote: goalForm.ownerNote.trim() || undefined,
      }).unwrap();
      setGoalModalOpen(false);
      dispatch(
        showToast({ title: 'OKR Goal Created', body: 'Goal added to active cycle.', tone: 'success' })
      );
    } catch (err) {
      dispatch(showToast({ title: 'Goal Failed', body: getApiErrorMessage(err), tone: 'danger' }));
    }
  };

  const handleCreateReviewCycle = async () => {
    try {
      await createPerformanceReview({
        employeeId: reviewCreateForm.employeeId || employees[0]?.id || '',
        cycleLabel: reviewCreateForm.cycleLabel.trim(),
        reviewerEmployeeId: reviewCreateForm.reviewerEmployeeId || undefined,
      }).unwrap();
      setReviewCreateModalOpen(false);
      dispatch(
        showToast({
          title: 'Review Initiated',
          body: 'Performance review cycle created.',
          tone: 'success',
        })
      );
    } catch (err) {
      dispatch(showToast({ title: 'Failed', body: getApiErrorMessage(err), tone: 'danger' }));
    }
  };

  const handleSubmitSelfReview = async () => {
    if (!selfReviewTarget) return;
    try {
      await submitSelfReview({
        id: selfReviewTarget.id,
        selfRating: Number(selfReviewForm.selfRating) || 4,
        selfSummary: selfReviewForm.selfSummary.trim(),
      }).unwrap();
      setSelfReviewTarget(null);
      dispatch(
        showToast({
          title: 'Self-Assessment Submitted',
          body: 'Your manager has been notified.',
          tone: 'success',
        })
      );
    } catch (err) {
      dispatch(showToast({ title: 'Submit Failed', body: getApiErrorMessage(err), tone: 'danger' }));
    }
  };

  const handleCompleteManagerReview = async () => {
    if (!mgrReviewTarget) return;
    try {
      await completeManagerReview({
        id: mgrReviewTarget.id,
        managerRating: Number(mgrReviewForm.managerRating) || 4,
        managerFeedback: mgrReviewForm.managerFeedback.trim(),
        proposedSalaryIncreasePercent: Number(mgrReviewForm.proposedSalaryIncreasePercent) || null,
        applySalaryIncrease: mgrReviewForm.applySalaryIncrease,
      }).unwrap();
      setMgrReviewTarget(null);
      dispatch(
        showToast({
          title: 'Review Completed',
          body: mgrReviewForm.applySalaryIncrease
            ? 'Review completed and salary calibration applied.'
            : 'Performance review finalized.',
          tone: 'success',
        })
      );
    } catch (err) {
      dispatch(showToast({ title: 'Completion Failed', body: getApiErrorMessage(err), tone: 'danger' }));
    }
  };

  return (
    <div className="d-flex flex-column gap-4">
      <div className="row g-3">
        <div className="col-12 sm:col-6 xl:col-3">
          <StatCard label="Tracked OKRs" value={performanceGoals.length} tone="primary" />
        </div>
        <div className="col-12 sm:col-6 xl:col-3">
          <StatCard
            label="Completed OKRs"
            value={performanceGoals.filter((g) => g.status === 'Completed').length}
            tone="success"
          />
        </div>
        <div className="col-12 sm:col-6 xl:col-3">
          <StatCard
            label="Active Reviews"
            value={performanceReviews.filter((r) => r.status !== 'Completed').length}
            tone="info"
          />
        </div>
        <div className="col-12 sm:col-6 xl:col-3">
          <StatCard
            label="Completed Reviews"
            value={performanceReviews.filter((r) => r.status === 'Completed').length}
            tone="secondary"
          />
        </div>
      </div>

      <Card>
        <Tabs
          variant="underline"
          items={[
            {
              id: 'goals',
              label: `OKR Goals (${performanceGoals.length})`,
              content: (
                <div className="pt-3">
                  {loadingGoals ? (
                    <div className="d-flex justify-content-center py-5">
                      <Spinner tone="primary" />
                    </div>
                  ) : performanceGoals.length === 0 ? (
                    <EmptyState
                      title="No OKRs tracked yet"
                      description="Create measurable quarterly objectives to track team progress."
                    />
                  ) : (
                    <div className="row g-3">
                      {performanceGoals.map((goal) => (
                        <div key={goal.id} className="col-12 lg:col-6">
                          <GoalProgressCard
                            title={goal.title}
                            employeeName={`${goal.employeeFullName} (${goal.departmentName})`}
                            cycleLabel={goal.cycleLabel}
                            metricTarget={goal.metricTarget}
                            progressPercent={goal.progressPercent}
                            status={goal.status as GoalStatusKey}
                            ownerNote={goal.ownerNote}
                            canUpdate={canManagePerformance || goal.employeeId === currentEmployeeId}
                            onUpdateProgress={(progressPercent, status) =>
                              void updatePerformanceGoal({
                                id: goal.id,
                                progressPercent,
                                status,
                              })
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
              id: 'reviews',
              label: `Performance Reviews (${performanceReviews.length})`,
              content: (
                <div className="pt-3">
                  {loadingReviews ? (
                    <div className="d-flex justify-content-center py-5">
                      <Spinner tone="primary" />
                    </div>
                  ) : performanceReviews.length === 0 ? (
                    <EmptyState
                      title="No active review cycles"
                      description="Start an appraisal cycle to collect self-assessments and manager calibration."
                    />
                  ) : (
                    <div className="row g-3">
                      {performanceReviews.map((rev) => (
                        <div key={rev.id} className="col-12 lg:col-6">
                          <Card variant="subtle" className="h-100">
                            <div className="d-flex flex-column gap-2">
                              <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
                                <div>
                                  <div className="fw-bold">{rev.employeeFullName}</div>
                                  <div className="small" style={{ color: 'var(--fg-3)' }}>
                                    {rev.employeeRole} · {rev.departmentName} · {rev.cycleLabel}
                                  </div>
                                </div>
                                <Badge
                                  variant="subtle"
                                  tone={
                                    rev.status === 'Completed'
                                      ? 'success'
                                      : rev.status === 'SelfSubmitted'
                                        ? 'primary'
                                        : 'info'
                                  }
                                  pill
                                  dot
                                >
                                  {rev.status === 'SelfSubmitted' ? 'Self-Submitted' : rev.status}
                                </Badge>
                              </div>

                              {rev.selfSummary && (
                                <div
                                  className="p-2 rounded-2 small"
                                  style={{
                                    backgroundColor: 'var(--bg-body)',
                                    border: '1px solid var(--border-color)',
                                  }}
                                >
                                  <div className="fw-semibold">
                                    Self Rating: ★ {rev.selfRating ?? '—'}/5
                                  </div>
                                  <div style={{ color: 'var(--fg-2)' }}>{rev.selfSummary}</div>
                                </div>
                              )}

                              {rev.managerFeedback && (
                                <div
                                  className="p-2 rounded-2 small"
                                  style={{
                                    backgroundColor: 'var(--bg-body)',
                                    border: '1px solid var(--primary-border)',
                                  }}
                                >
                                  <div className="fw-semibold">
                                    Manager Rating: ★ {rev.managerRating ?? '—'}/5
                                    {rev.proposedSalaryIncreasePercent
                                      ? ` · Raise +${rev.proposedSalaryIncreasePercent}%`
                                      : ''}
                                  </div>
                                  <div style={{ color: 'var(--fg-2)' }}>{rev.managerFeedback}</div>
                                </div>
                              )}

                              <div className="d-flex flex-wrap gap-2 pt-1">
                                {rev.employeeId === currentEmployeeId && rev.status === 'Draft' && (
                                  <Button
                                    size="xs"
                                    tone="primary"
                                    onClick={() => {
                                      setSelfReviewForm({ selfRating: '5', selfSummary: '' });
                                      setSelfReviewTarget(rev);
                                    }}
                                  >
                                    Submit Self-Assessment
                                  </Button>
                                )}
                                {canManagePerformance && rev.status !== 'Completed' && (
                                  <Button
                                    size="xs"
                                    tone="success"
                                    onClick={() => {
                                      setMgrReviewForm({
                                        managerRating: String(rev.selfRating ?? 5),
                                        managerFeedback: '',
                                        proposedSalaryIncreasePercent: '8',
                                        applySalaryIncrease: false,
                                      });
                                      setMgrReviewTarget(rev);
                                    }}
                                  >
                                    Complete & Calibrate
                                  </Button>
                                )}
                              </div>
                            </div>
                          </Card>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ),
            },
            {
              id: 'succession',
              label: `Succession & 9-Box Grid (${successionPlans.length})`,
              content: (
                <div className="pt-3 d-flex flex-column gap-3">
                  <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">
                    <div className="small" style={{ color: 'var(--fg-2)' }}>
                      Calibrate high-potential leaders, flag retention risks, and designate critical role backups.
                    </div>
                    {canManagePerformance && (
                      <Button
                        size="sm"
                        disabled={employees.length === 0}
                        onClick={() => openNominateSuccession()}
                      >
                        + Calibrate Talent
                      </Button>
                    )}
                  </div>

                  {loadingSuccession ? (
                    <div className="d-flex justify-content-center py-5">
                      <Spinner tone="primary" />
                    </div>
                  ) : (
                    <NineBoxGrid
                      items={successionPlans.map((s) => ({
                        id: s.id,
                        employeeId: s.employeeId,
                        employeeName: s.employeeName,
                        employeeCode: s.employeeCode,
                        currentRole: s.currentRole,
                        targetRoleTitle: s.targetRoleTitle,
                        departmentName: s.departmentName,
                        performanceTier: s.performanceTier,
                        potentialTier: s.potentialTier,
                        readinessHorizon: s.readinessHorizon,
                        retentionRisk: s.retentionRisk,
                        backupEmployeeName: s.backupEmployeeName,
                      }))}
                      onSelectTalent={
                        canManagePerformance ? (talent) => openNominateSuccession(talent) : undefined
                      }
                    />
                  )}
                </div>
              ),
            },
            {
              id: 'one-on-ones',
              label: `1-on-1 Coaching (${oneOnOnes.length})`,
              content: (
                <div className="pt-3 d-flex flex-column gap-3">
                  <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">
                    <div className="small" style={{ color: 'var(--fg-2)' }}>
                      Track recurring manager coaching notes, sentiment check-ins, and follow-up action items.
                    </div>
                    <Button
                      size="sm"
                      disabled={employees.length < 2}
                      onClick={() => {
                        const firstTarget = employees.find((e) => e.id !== currentEmployeeId)?.id ?? employees[0]?.id ?? '';
                        setOneOnOneForm((p) => ({
                          ...p,
                          employeeId: firstTarget,
                          managerEmployeeId: currentEmployeeId ?? employees.find((e) => e.id !== firstTarget)?.id ?? '',
                        }));
                        setOneOnOneModalOpen(true);
                      }}
                    >
                      + Schedule 1-on-1
                    </Button>
                  </div>

                  {oneOnOnes.length === 0 ? (
                    <EmptyState
                      title="No 1-on-1 sessions recorded"
                      description="Schedule coaching check-ins to track action items and team morale."
                    />
                  ) : (
                    <div className="row g-3">
                      {oneOnOnes.map((m) => (
                        <div key={m.id} className="col-12 md:col-6">
                          <OneOnOneAndFeedbackCard
                            kind="OneOnOne"
                            primaryName={m.employeeName}
                            secondaryName={m.managerName}
                            badgeText={m.status}
                            dateOrCycle={m.meetingDate.slice(0, 10)}
                            rating={m.moodRating}
                            headline={m.agenda}
                            details={m.actionItems}
                            status={m.status}
                            onComplete={
                              m.status === 'Scheduled'
                                ? () => void completeOneOnOne({ id: m.id, actionItems: m.actionItems, moodRating: m.moodRating })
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
              id: 'feedback-360',
              label: `360° Feedback (${feedback360List.length})`,
              content: (
                <div className="pt-3 d-flex flex-column gap-3">
                  <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">
                    <div className="small" style={{ color: 'var(--fg-2)' }}>
                      Collect confidential multi-rater peer, direct-report, and cross-functional feedback.
                    </div>
                    <Button
                      size="sm"
                      disabled={employees.length < 2}
                      onClick={() => {
                        const subj = employees.find((e) => e.id !== currentEmployeeId)?.id ?? employees[0]?.id ?? '';
                        setFbForm((p) => ({ ...p, subjectEmployeeId: subj }));
                        setFeedback360ModalOpen(true);
                      }}
                    >
                      + Give 360° Feedback
                    </Button>
                  </div>

                  {feedback360List.length === 0 ? (
                    <EmptyState
                      title="No 360° feedback submitted"
                      description="Share constructive peer or upward feedback across ongoing review cycles."
                    />
                  ) : (
                    <div className="row g-3">
                      {feedback360List.map((fb) => (
                        <div key={fb.id} className="col-12 md:col-6">
                          <OneOnOneAndFeedbackCard
                            kind="Peer360"
                            primaryName={fb.subjectEmployeeName}
                            secondaryName={fb.reviewerEmployeeName}
                            badgeText={fb.relationshipType}
                            dateOrCycle={`${fb.cycleLabel} · ${fb.relationshipType}`}
                            rating={fb.rating}
                            headline={fb.strengths}
                            details={fb.growthAreas ? `Growth area: ${fb.growthAreas}` : ''}
                            isAnonymous={fb.isAnonymous}
                          />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ),
            },
            {
              id: 'merit-cycles',
              label: `Merit Cycles (${meritNominations.length})`,
              content: (
                <div className="d-flex flex-column gap-3 pt-3">
                  <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
                    <div className="small" style={{ color: 'var(--fg-2)' }}>
                      Calibrate annual merit increments, bonus allocations, and compa-ratio adjustments across teams.
                    </div>
                    {canManagePerformance && (
                      <Button
                        size="sm"
                        tone="primary"
                        onClick={() => {
                          setMeritForm((p) => ({ ...p, employeeId: p.employeeId || employees[0]?.id || '' }));
                          setMeritModalOpen(true);
                        }}
                      >
                        + Nominate Merit Adjustment
                      </Button>
                    )}
                  </div>
                  {meritNominations.length === 0 ? (
                    <EmptyState
                      title="No merit nominations yet"
                      description="Create annual increment and bonus calibration proposals for your teams."
                    />
                  ) : (
                    <div className="row g-3">
                      {meritNominations.map((m) => (
                        <div key={m.id} className="col-12 md:col-6">
                          <MeritAndPipCard
                            kind="MeritNomination"
                            employeeName={m.employeeName}
                            employeeCode={m.employeeCode}
                            departmentName={m.departmentName}
                            roleTitle={m.roleTitle}
                            cycleOrTimelineLabel={`${m.cycleLabel} · Calibration ${m.calibrationRating}/5`}
                            status={m.status}
                            summaryMetricLabel={`+${m.meritIncreasePercent}% Base ($${m.currentSalary.toLocaleString()} -> $${m.proposedNewSalary.toLocaleString()})`}
                            secondaryMetricLabel={`Bonus $${m.bonusAmount.toLocaleString()} · Compa ${m.compaRatioPercent}%`}
                            details={m.justification || 'Aligned with annual performance cycle.'}
                            primaryActionLabel={canManagePerformance && m.status !== 'Applied' ? 'Apply Raise to Compensation' : undefined}
                            onPrimaryAction={
                              canManagePerformance && m.status !== 'Applied'
                                ? () => {
                                    void applyMeritNomination({ id: m.id, approveAndApply: true })
                                      .unwrap()
                                      .then(() =>
                                        dispatch(
                                          showToast({
                                            title: 'Compensation Updated',
                                            body: `Applied +${m.meritIncreasePercent}% merit adjustment for ${m.employeeName}.`,
                                            tone: 'success',
                                          })
                                        )
                                      )
                                      .catch((err) =>
                                        dispatch(showToast({ title: 'Apply Failed', body: getApiErrorMessage(err), tone: 'danger' }))
                                      );
                                  }
                                : undefined
                            }
                            secondaryActionLabel={canManagePerformance && m.status === 'Nominated' ? 'Mark Calibrated' : undefined}
                            onSecondaryAction={
                              canManagePerformance && m.status === 'Nominated'
                                ? () => void applyMeritNomination({ id: m.id, approveAndApply: false }).unwrap()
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
              id: 'pip-workflows',
              label: `PIP Workflows (${pipPlans.length})`,
              content: (
                <div className="d-flex flex-column gap-3 pt-3">
                  <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
                    <div className="small" style={{ color: 'var(--fg-2)' }}>
                      Track structured 30/60/90-day coaching milestones and remediation outcomes.
                    </div>
                    {canManagePerformance && (
                      <Button
                        size="sm"
                        tone="primary"
                        onClick={() => {
                          setPipForm((p) => ({
                            ...p,
                            employeeId: p.employeeId || employees[1]?.id || employees[0]?.id || '',
                            coachEmployeeId: p.coachEmployeeId || currentEmployeeId || employees[0]?.id || '',
                          }));
                          setPipModalOpen(true);
                        }}
                      >
                        + Start 30/60/90 PIP
                      </Button>
                    )}
                  </div>
                  {pipPlans.length === 0 ? (
                    <EmptyState
                      title="No active PIP workflows"
                      description="Structured coaching plans and milestone checkpoints will appear here when created."
                    />
                  ) : (
                    <div className="row g-3">
                      {pipPlans.map((p) => (
                        <div key={p.id} className="col-12 md:col-6">
                          <MeritAndPipCard
                            kind="PIP"
                            employeeName={p.employeeName}
                            employeeCode={p.employeeCode}
                            departmentName={p.departmentName}
                            roleTitle={p.roleTitle}
                            cycleOrTimelineLabel={`${p.durationDays}-Day Plan · ${p.startDate} -> ${p.targetEndDate}`}
                            status={p.status}
                            summaryMetricLabel={p.title}
                            secondaryMetricLabel={p.coachEmployeeName ? `Coach: ${p.coachEmployeeName}` : undefined}
                            progressPercent={p.progressPercent}
                            details={p.outcomeNotes || p.milestonesSummary || 'Milestone check-ins in progress.'}
                            primaryActionLabel={canManagePerformance && p.status !== 'Completed' && p.status !== 'Escalated' ? 'Complete Successfully' : undefined}
                            onPrimaryAction={
                              canManagePerformance && p.status !== 'Completed' && p.status !== 'Escalated'
                                ? () => {
                                    void updatePipPlan({
                                      id: p.id,
                                      progressPercent: 100,
                                      status: 'Completed',
                                      outcomeNotes: 'Successfully met all coaching objectives.',
                                    }).unwrap();
                                  }
                                : undefined
                            }
                            secondaryActionLabel={canManagePerformance && p.status !== 'Completed' && p.status !== 'Escalated' ? '+25% Progress' : undefined}
                            onSecondaryAction={
                              canManagePerformance && p.status !== 'Completed' && p.status !== 'Escalated'
                                ? () => {
                                    const nextProg = Math.min(100, p.progressPercent + 25);
                                    void updatePipPlan({
                                      id: p.id,
                                      progressPercent: nextProg,
                                      status: 'OnTrack',
                                      outcomeNotes: `Progress updated to ${nextProg}% on scheduled check-in.`,
                                    }).unwrap();
                                  }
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
          ]}
        />
      </Card>

      <Modal
        open={goalModalOpen}
        onClose={() => setGoalModalOpen(false)}
        size="md"
        headerTone="primary"
        title="Create OKR Goal"
        footer={
          <>
            <Button size="sm" variant="subtle" tone="secondary" onClick={() => setGoalModalOpen(false)}>
              Cancel
            </Button>
            <Button
              size="sm"
              loading={creatingGoal}
              disabled={!goalForm.title.trim() || !goalForm.metricTarget.trim()}
              onClick={() => void handleCreateGoal()}
            >
              Save Goal
            </Button>
          </>
        }
      >
        <div className="d-flex flex-column gap-3">
          {canManagePerformance && (
            <SelectField
              controlSize="sm"
              label="Owner"
              value={goalForm.employeeId}
              onChange={(e) => setGoalForm((p) => ({ ...p, employeeId: e.target.value }))}
              options={employees.map((e) => ({
                value: e.id,
                label: `${e.fullName} (${e.employeeCode})`,
              }))}
            />
          )}
          <TextField
            controlSize="sm"
            label="Objective Title"
            placeholder="e.g. Improve Deployment Reliability"
            value={goalForm.title}
            onChange={(e) => setGoalForm((p) => ({ ...p, title: e.target.value }))}
          />
          <TextField
            controlSize="sm"
            label="Cycle"
            value={goalForm.cycleLabel}
            onChange={(e) => setGoalForm((p) => ({ ...p, cycleLabel: e.target.value }))}
          />
          <TextField
            controlSize="sm"
            label="Measurable Key Result Target"
            placeholder="e.g. 99.95% uptime across core services"
            value={goalForm.metricTarget}
            onChange={(e) => setGoalForm((p) => ({ ...p, metricTarget: e.target.value }))}
          />
          <TextField
            controlSize="sm"
            label="Notes (Optional)"
            value={goalForm.ownerNote}
            onChange={(e) => setGoalForm((p) => ({ ...p, ownerNote: e.target.value }))}
          />
        </div>
      </Modal>

      <Modal
        open={reviewCreateModalOpen}
        onClose={() => setReviewCreateModalOpen(false)}
        size="md"
        headerTone="primary"
        title="Start Performance Review Cycle"
        footer={
          <>
            <Button
              size="sm"
              variant="subtle"
              tone="secondary"
              onClick={() => setReviewCreateModalOpen(false)}
            >
              Cancel
            </Button>
            <Button size="sm" loading={creatingReview} onClick={() => void handleCreateReviewCycle()}>
              Launch Review
            </Button>
          </>
        }
      >
        <div className="d-flex flex-column gap-3">
          <SelectField
            controlSize="sm"
            label="Employee"
            value={reviewCreateForm.employeeId}
            onChange={(e) => setReviewCreateForm((p) => ({ ...p, employeeId: e.target.value }))}
            options={employees.map((e) => ({ value: e.id, label: `${e.fullName} (${e.role})` }))}
          />
          <TextField
            controlSize="sm"
            label="Cycle Label"
            value={reviewCreateForm.cycleLabel}
            onChange={(e) => setReviewCreateForm((p) => ({ ...p, cycleLabel: e.target.value }))}
          />
          <SelectField
            controlSize="sm"
            label="Reviewer (Optional)"
            value={reviewCreateForm.reviewerEmployeeId}
            onChange={(e) =>
              setReviewCreateForm((p) => ({ ...p, reviewerEmployeeId: e.target.value }))
            }
            options={[
              { value: '', label: 'Default Reporting Manager' },
              ...employees.map((e) => ({ value: e.id, label: e.fullName })),
            ]}
          />
        </div>
      </Modal>

      <Modal
        open={Boolean(selfReviewTarget)}
        onClose={() => setSelfReviewTarget(null)}
        size="md"
        headerTone="primary"
        title="Submit Self-Assessment"
        subtitle={selfReviewTarget?.cycleLabel}
        footer={
          <>
            <Button
              size="sm"
              variant="subtle"
              tone="secondary"
              onClick={() => setSelfReviewTarget(null)}
            >
              Cancel
            </Button>
            <Button
              size="sm"
              loading={submittingSelfReview}
              disabled={!selfReviewForm.selfSummary.trim()}
              onClick={() => void handleSubmitSelfReview()}
            >
              Submit Assessment
            </Button>
          </>
        }
      >
        <div className="d-flex flex-column gap-3">
          <SelectField
            controlSize="sm"
            label="Self Rating"
            value={selfReviewForm.selfRating}
            onChange={(e) => setSelfReviewForm((p) => ({ ...p, selfRating: e.target.value }))}
            options={[
              { value: '5', label: '5 — Exceeds Expectations' },
              { value: '4', label: '4 — Strong Impact' },
              { value: '3', label: '3 — Meets Expectations' },
              { value: '2', label: '2 — Developing' },
            ]}
          />
          <TextField
            controlSize="sm"
            label="Accomplishments & Impact Summary"
            value={selfReviewForm.selfSummary}
            onChange={(e) => setSelfReviewForm((p) => ({ ...p, selfSummary: e.target.value }))}
          />
        </div>
      </Modal>

      <Modal
        open={Boolean(mgrReviewTarget)}
        onClose={() => setMgrReviewTarget(null)}
        size="md"
        headerTone="success"
        title="Complete Review & Calibrate Compensation"
        subtitle={
          mgrReviewTarget ? `${mgrReviewTarget.employeeFullName} · ${mgrReviewTarget.cycleLabel}` : ''
        }
        footer={
          <>
            <Button size="sm" variant="subtle" tone="secondary" onClick={() => setMgrReviewTarget(null)}>
              Cancel
            </Button>
            <Button
              size="sm"
              tone="success"
              loading={completingReview}
              disabled={!mgrReviewForm.managerFeedback.trim()}
              onClick={() => void handleCompleteManagerReview()}
            >
              Finalize Review
            </Button>
          </>
        }
      >
        <div className="d-flex flex-column gap-3">
          <SelectField
            controlSize="sm"
            label="Manager Rating"
            value={mgrReviewForm.managerRating}
            onChange={(e) => setMgrReviewForm((p) => ({ ...p, managerRating: e.target.value }))}
            options={[
              { value: '5', label: '5 — Exceptional' },
              { value: '4', label: '4 — Exceeds Expectations' },
              { value: '3', label: '3 — Meets Expectations' },
              { value: '2', label: '2 — Needs Improvement' },
            ]}
          />
          <TextField
            controlSize="sm"
            label="Manager Feedback"
            value={mgrReviewForm.managerFeedback}
            onChange={(e) => setMgrReviewForm((p) => ({ ...p, managerFeedback: e.target.value }))}
          />
          <TextField
            controlSize="sm"
            label="Proposed Merit Salary Increase (%)"
            type="number"
            step="0.5"
            min="0"
            max="50"
            value={mgrReviewForm.proposedSalaryIncreasePercent}
            onChange={(e) =>
              setMgrReviewForm((p) => ({ ...p, proposedSalaryIncreasePercent: e.target.value }))
            }
          />
          <Switch
            controlSize="sm"
            label="Apply Salary Revision Immediately"
            checked={mgrReviewForm.applySalaryIncrease}
            onChange={(e) =>
              setMgrReviewForm((p) => ({ ...p, applySalaryIncrease: e.target.checked }))
            }
          />
        </div>
      </Modal>

      <Modal
        open={successionModalOpen}
        onClose={() => setSuccessionModalOpen(false)}
        size="md"
        headerTone="primary"
        title={editingPlanId ? 'Update 9-Box Talent Calibration' : 'Nominate Critical Role Successor'}
        subtitle="Place key talent across Performance x Potential and assign a readiness timeline"
        footer={
          <div className="d-flex justify-content-between align-items-center w-100 gap-2">
            <div>
              {editingPlanId && canManagePerformance && (
                <Button
                  size="sm"
                  variant="subtle"
                  tone="danger"
                  onClick={() => {
                    const idToRemove = editingPlanId;
                    setSuccessionModalOpen(false);
                    void deleteSuccessionPlan(idToRemove);
                  }}
                >
                  Remove
                </Button>
              )}
            </div>
            <div className="d-flex align-items-center gap-2">
              <Button size="sm" variant="subtle" tone="secondary" onClick={() => setSuccessionModalOpen(false)}>
                Cancel
              </Button>
              <Button size="sm" loading={savingSuccession} onClick={() => void handleSaveSuccession()}>
                Save Calibration
              </Button>
            </div>
          </div>
        }
      >
        <div className="row g-3">
          <div className="col-12">
            <SelectField
              controlSize="sm"
              label="Talent Profile"
              value={successionForm.employeeId}
              disabled={Boolean(editingPlanId)}
              onChange={(e) => setSuccessionForm((p) => ({ ...p, employeeId: e.target.value }))}
              options={employees.map((e) => ({
                value: e.id,
                label: `${e.fullName} — ${e.role}`,
              }))}
            />
          </div>
          <div className="col-12">
            <TextField
              controlSize="sm"
              label="Target Succession Role"
              placeholder="e.g. VP of Engineering, Head of Product Design"
              value={successionForm.targetRoleTitle}
              onChange={(e) => setSuccessionForm((p) => ({ ...p, targetRoleTitle: e.target.value }))}
            />
          </div>
          <div className="col-12 sm:col-6">
            <SelectField
              controlSize="sm"
              label="Performance Tier"
              value={successionForm.performanceTier}
              onChange={(e) => setSuccessionForm((p) => ({ ...p, performanceTier: e.target.value }))}
              options={[
                { value: '3', label: '3 — Exceeds Expectations' },
                { value: '2', label: '2 — Strong Performer' },
                { value: '1', label: '1 — Developing' },
              ]}
            />
          </div>
          <div className="col-12 sm:col-6">
            <SelectField
              controlSize="sm"
              label="Potential Tier"
              value={successionForm.potentialTier}
              onChange={(e) => setSuccessionForm((p) => ({ ...p, potentialTier: e.target.value }))}
              options={[
                { value: '3', label: '3 — High Leadership Potential' },
                { value: '2', label: '2 — Moderate Growth Potential' },
                { value: '1', label: '1 — Emerging / Specialist' },
              ]}
            />
          </div>
          <div className="col-12 sm:col-6">
            <SelectField
              controlSize="sm"
              label="Readiness Horizon"
              value={successionForm.readinessHorizon}
              onChange={(e) => setSuccessionForm((p) => ({ ...p, readinessHorizon: e.target.value }))}
              options={[
                { value: 'Ready Now', label: 'Ready Now' },
                { value: '6-12 Months', label: '6-12 Months' },
                { value: '1-2 Years', label: '1-2 Years' },
              ]}
            />
          </div>
          <div className="col-12 sm:col-6">
            <SelectField
              controlSize="sm"
              label="Retention Risk"
              value={successionForm.retentionRisk}
              onChange={(e) => setSuccessionForm((p) => ({ ...p, retentionRisk: e.target.value }))}
              options={[
                { value: 'Low', label: 'Low' },
                { value: 'Medium', label: 'Medium' },
                { value: 'High', label: 'High' },
              ]}
            />
          </div>
          <div className="col-12">
            <SelectField
              controlSize="sm"
              label="Designated Backup Successor (Optional)"
              value={successionForm.backupEmployeeId}
              onChange={(e) => setSuccessionForm((p) => ({ ...p, backupEmployeeId: e.target.value }))}
              options={[
                { value: '', label: 'None assigned' },
                ...employees
                  .filter((e) => e.id !== successionForm.employeeId)
                  .map((e) => ({ value: e.id, label: `${e.fullName} (${e.role})` })),
              ]}
            />
          </div>
          <div className="col-12">
            <TextField
              controlSize="sm"
              label="Development Focus (Optional)"
              placeholder="Leadership shadowing, architecture ownership, P&L readiness..."
              value={successionForm.developmentFocus}
              onChange={(e) => setSuccessionForm((p) => ({ ...p, developmentFocus: e.target.value }))}
            />
          </div>
        </div>
      </Modal>

      <Modal
        open={oneOnOneModalOpen}
        onClose={() => setOneOnOneModalOpen(false)}
        size="md"
        headerTone="primary"
        title="Schedule 1-on-1 Coaching Sync"
        footer={
          <>
            <Button size="sm" variant="subtle" tone="secondary" onClick={() => setOneOnOneModalOpen(false)}>
              Cancel
            </Button>
            <Button size="sm" loading={creatingOneOnOne} onClick={() => void handleCreateOneOnOne()}>
              Save Session
            </Button>
          </>
        }
      >
        <div className="row g-3">
          <div className="col-12 sm:col-6">
            <SelectField
              controlSize="sm"
              label="Team Member"
              value={oneOnOneForm.employeeId}
              onChange={(e) => setOneOnOneForm((p) => ({ ...p, employeeId: e.target.value }))}
              options={employees.map((e) => ({ value: e.id, label: e.fullName }))}
            />
          </div>
          <div className="col-12 sm:col-6">
            <SelectField
              controlSize="sm"
              label="Coach / Manager"
              value={oneOnOneForm.managerEmployeeId}
              onChange={(e) => setOneOnOneForm((p) => ({ ...p, managerEmployeeId: e.target.value }))}
              options={employees
                .filter((e) => e.id !== oneOnOneForm.employeeId)
                .map((e) => ({ value: e.id, label: e.fullName }))}
            />
          </div>
          <div className="col-12 sm:col-6">
            <TextField
              controlSize="sm"
              label="Session Date"
              type="date"
              value={oneOnOneForm.meetingDate}
              onChange={(e) => setOneOnOneForm((p) => ({ ...p, meetingDate: e.target.value }))}
            />
          </div>
          <div className="col-12 sm:col-6">
            <SelectField
              controlSize="sm"
              label="Engagement Pulse (1-5)"
              value={oneOnOneForm.moodRating}
              onChange={(e) => setOneOnOneForm((p) => ({ ...p, moodRating: e.target.value }))}
              options={[
                { value: '5', label: '5 — Energized' },
                { value: '4', label: '4 — Positive' },
                { value: '3', label: '3 — Steady' },
                { value: '2', label: '2 — Stretched' },
                { value: '1', label: '1 — Needs Support' },
              ]}
            />
          </div>
          <div className="col-12">
            <TextField
              controlSize="sm"
              label="Coaching Agenda"
              placeholder="Career growth check-in, sprint blockers, OKR alignment..."
              value={oneOnOneForm.agenda}
              onChange={(e) => setOneOnOneForm((p) => ({ ...p, agenda: e.target.value }))}
            />
          </div>
          <div className="col-12">
            <TextField
              controlSize="sm"
              label="Action Items"
              placeholder="Follow-ups for employee and manager..."
              value={oneOnOneForm.actionItems}
              onChange={(e) => setOneOnOneForm((p) => ({ ...p, actionItems: e.target.value }))}
            />
          </div>
        </div>
      </Modal>

      <Modal
        open={feedback360ModalOpen}
        onClose={() => setFeedback360ModalOpen(false)}
        size="md"
        headerTone="primary"
        title="Submit 360° Multi-Rater Feedback"
        footer={
          <>
            <Button size="sm" variant="subtle" tone="secondary" onClick={() => setFeedback360ModalOpen(false)}>
              Cancel
            </Button>
            <Button size="sm" loading={submitting360} onClick={() => void handleSubmit360()}>
              Submit Feedback
            </Button>
          </>
        }
      >
        <div className="row g-3">
          <div className="col-12 sm:col-6">
            <SelectField
              controlSize="sm"
              label="Colleague"
              value={fbForm.subjectEmployeeId}
              onChange={(e) => setFbForm((p) => ({ ...p, subjectEmployeeId: e.target.value }))}
              options={employees
                .filter((e) => e.id !== currentEmployeeId)
                .map((e) => ({ value: e.id, label: `${e.fullName} (${e.role})` }))}
            />
          </div>
          <div className="col-12 sm:col-6">
            <SelectField
              controlSize="sm"
              label="Relationship"
              value={fbForm.relationshipType}
              onChange={(e) => setFbForm((p) => ({ ...p, relationshipType: e.target.value }))}
              options={[
                { value: 'Peer', label: 'Peer' },
                { value: 'Cross-Functional', label: 'Cross-Functional Partner' },
                { value: 'Direct Report', label: 'Direct Report (Upward)' },
                { value: 'Manager', label: 'Manager' },
              ]}
            />
          </div>
          <div className="col-12 sm:col-6">
            <TextField
              controlSize="sm"
              label="Review Cycle"
              value={fbForm.cycleLabel}
              onChange={(e) => setFbForm((p) => ({ ...p, cycleLabel: e.target.value }))}
            />
          </div>
          <div className="col-12 sm:col-6">
            <SelectField
              controlSize="sm"
              label="Collaboration Score"
              value={fbForm.rating}
              onChange={(e) => setFbForm((p) => ({ ...p, rating: e.target.value }))}
              options={[
                { value: '5', label: '5 — Role Model' },
                { value: '4', label: '4 — Strong Partner' },
                { value: '3', label: '3 — Reliable' },
                { value: '2', label: '2 — Developing' },
              ]}
            />
          </div>
          <div className="col-12">
            <TextField
              controlSize="sm"
              label="Observed Strengths"
              placeholder="Highlights from recent project collaboration..."
              value={fbForm.strengths}
              onChange={(e) => setFbForm((p) => ({ ...p, strengths: e.target.value }))}
            />
          </div>
          <div className="col-12">
            <TextField
              controlSize="sm"
              label="Suggested Growth Areas (Optional)"
              placeholder="Constructive recommendations..."
              value={fbForm.growthAreas}
              onChange={(e) => setFbForm((p) => ({ ...p, growthAreas: e.target.value }))}
            />
          </div>
          <div className="col-12">
            <Switch
              controlSize="sm"
              label="Keep Reviewer Name Confidential"
              checked={fbForm.isAnonymous}
              onChange={(e) => setFbForm((p) => ({ ...p, isAnonymous: e.target.checked }))}
            />
          </div>
        </div>
      </Modal>

      <Modal
        open={meritModalOpen}
        onClose={() => setMeritModalOpen(false)}
        size="md"
        headerTone="primary"
        title="Nominate Merit & Bonus Calibration"
        footer={
          <>
            <Button size="sm" variant="subtle" tone="secondary" onClick={() => setMeritModalOpen(false)}>
              Cancel
            </Button>
            <Button size="sm" tone="primary" loading={creatingMerit} onClick={() => void handleCreateMerit()}>
              Submit Nomination
            </Button>
          </>
        }
      >
        <div className="row g-3">
          <div className="col-12 md:col-6">
            <SelectField
              controlSize="sm"
              label="Employee"
              value={meritForm.employeeId}
              onChange={(e) => setMeritForm((p) => ({ ...p, employeeId: e.target.value }))}
              options={employees.map((e) => ({ value: e.id, label: `${e.fullName} ($${e.baseSalary.toLocaleString()})` }))}
            />
          </div>
          <div className="col-12 md:col-6">
            <TextField
              controlSize="sm"
              label="Calibration Cycle"
              value={meritForm.cycleLabel}
              onChange={(e) => setMeritForm((p) => ({ ...p, cycleLabel: e.target.value }))}
            />
          </div>
          <div className="col-6 md:col-4">
            <TextField
              controlSize="sm"
              label="Merit Increase (%)"
              type="number"
              value={meritForm.meritIncreasePercent}
              onChange={(e) => setMeritForm((p) => ({ ...p, meritIncreasePercent: e.target.value }))}
            />
          </div>
          <div className="col-6 md:col-4">
            <TextField
              controlSize="sm"
              label="Bonus Amount (USD)"
              type="number"
              value={meritForm.bonusAmount}
              onChange={(e) => setMeritForm((p) => ({ ...p, bonusAmount: e.target.value }))}
            />
          </div>
          <div className="col-12 md:col-4">
            <TextField
              controlSize="sm"
              label="Compa-Ratio (%)"
              type="number"
              value={meritForm.compaRatioPercent}
              onChange={(e) => setMeritForm((p) => ({ ...p, compaRatioPercent: e.target.value }))}
            />
          </div>
          <div className="col-12">
            <TextField
              controlSize="sm"
              label="Calibration Rationale"
              value={meritForm.justification}
              onChange={(e) => setMeritForm((p) => ({ ...p, justification: e.target.value }))}
            />
          </div>
        </div>
      </Modal>

      <Modal
        open={pipModalOpen}
        onClose={() => setPipModalOpen(false)}
        size="md"
        headerTone="primary"
        title="Launch Performance Improvement Plan"
        footer={
          <>
            <Button size="sm" variant="subtle" tone="secondary" onClick={() => setPipModalOpen(false)}>
              Cancel
            </Button>
            <Button size="sm" tone="primary" loading={creatingPip} onClick={() => void handleCreatePip()}>
              Activate PIP
            </Button>
          </>
        }
      >
        <div className="row g-3">
          <div className="col-12 md:col-6">
            <SelectField
              controlSize="sm"
              label="Employee"
              value={pipForm.employeeId}
              onChange={(e) => setPipForm((p) => ({ ...p, employeeId: e.target.value }))}
              options={employees.map((e) => ({ value: e.id, label: `${e.fullName} (${e.role})` }))}
            />
          </div>
          <div className="col-12 md:col-6">
            <SelectField
              controlSize="sm"
              label="Assigned Coach"
              value={pipForm.coachEmployeeId}
              onChange={(e) => setPipForm((p) => ({ ...p, coachEmployeeId: e.target.value }))}
              options={employees
                .filter((e) => e.id !== pipForm.employeeId)
                .map((e) => ({ value: e.id, label: e.fullName }))}
            />
          </div>
          <div className="col-12">
            <TextField
              controlSize="sm"
              label="Coaching Plan Title"
              placeholder="e.g. Sprint Delivery Consistency Plan"
              value={pipForm.title}
              onChange={(e) => setPipForm((p) => ({ ...p, title: e.target.value }))}
            />
          </div>
          <div className="col-12 md:col-6">
            <SelectField
              controlSize="sm"
              label="Duration Horizon"
              value={pipForm.durationDays}
              onChange={(e) => setPipForm((p) => ({ ...p, durationDays: e.target.value }))}
              options={[
                { value: '30', label: '30 Days' },
                { value: '60', label: '60 Days' },
                { value: '90', label: '90 Days' },
              ]}
            />
          </div>
          <div className="col-12 md:col-6">
            <TextField
              controlSize="sm"
              label="Start Date"
              type="date"
              value={pipForm.startDate}
              onChange={(e) => setPipForm((p) => ({ ...p, startDate: e.target.value }))}
            />
          </div>
          <div className="col-12">
            <TextField
              controlSize="sm"
              label="Milestones & Exit Criteria"
              placeholder="e.g. 30d: Daily triage log · 60d: Zero missed sprint deadlines"
              value={pipForm.milestonesSummary}
              onChange={(e) => setPipForm((p) => ({ ...p, milestonesSummary: e.target.value }))}
            />
          </div>
        </div>
      </Modal>
    </div>
  );
}

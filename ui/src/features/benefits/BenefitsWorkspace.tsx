import { useMemo, useState } from 'react';
import {
  BenefitPlanCard,
  Button,
  Card,
  EmptyState,
  Modal,
  SelectField,
  StatCard,
  Tabs,
  TextField,
  Timeline,
} from '@oceanslate/ui';
import {
  getApiErrorMessage,
  useCreateBenefitPlanMutation,
  useEnrollBenefitMutation,
  useGetBenefitEnrollmentsQuery,
  useGetBenefitPlansQuery,
  useGetCompensationTimelineQuery,
  type BenefitPlanDto,
} from '../../store/hrmsApi';
import { useAppDispatch } from '../../store/hooks';
import { showToast } from '../../store/uiSlice';

interface BenefitsWorkspaceProps {
  currentEmployeeId?: string | null;
  canManageBenefits: boolean;
}

export function BenefitsWorkspace({
  currentEmployeeId,
  canManageBenefits,
}: BenefitsWorkspaceProps) {
  const dispatch = useAppDispatch();
  const [activeTab, setActiveTab] = useState<'plans' | 'compensation'>('plans');
  const [createPlanOpen, setCreatePlanOpen] = useState(false);
  const [enrollTarget, setEnrollTarget] = useState<BenefitPlanDto | null>(null);
  const [coverageTier, setCoverageTier] = useState('Employee');
  const [planForm, setPlanForm] = useState({
    code: '',
    name: '',
    category: 'Health',
    provider: '',
    description: '',
    employerMonthlyContribution: '250',
    employeeMonthlyContribution: '45',
  });

  const { data: plans = [] } = useGetBenefitPlansQuery();
  const { data: enrollments = [] } = useGetBenefitEnrollmentsQuery();
  const { data: compHistory = [] } = useGetCompensationTimelineQuery();
  const [createPlan, { isLoading: creatingPlan }] = useCreateBenefitPlanMutation();
  const [enrollBenefit, { isLoading: enrolling }] = useEnrollBenefitMutation();

  const myEnrollmentByPlan = useMemo(() => {
    const map = new Map<string, (typeof enrollments)[number]>();
    for (const enr of enrollments) {
      if (!currentEmployeeId || enr.employeeId === currentEmployeeId) {
        map.set(enr.benefitPlanId, enr);
      }
    }
    return map;
  }, [enrollments, currentEmployeeId]);

  const activeEnrollments = enrollments.filter((e) => e.status === 'Active');
  const totalEmployerMonthly = activeEnrollments.reduce((acc, e) => acc + e.employerMonthlyContribution, 0);

  const handleCreatePlan = async () => {
    try {
      await createPlan({
        code: planForm.code,
        name: planForm.name,
        category: planForm.category,
        provider: planForm.provider,
        description: planForm.description,
        employerMonthlyContribution: Number(planForm.employerMonthlyContribution) || 0,
        employeeMonthlyContribution: Number(planForm.employeeMonthlyContribution) || 0,
      }).unwrap();
      setCreatePlanOpen(false);
      setPlanForm({
        code: '',
        name: '',
        category: 'Health',
        provider: '',
        description: '',
        employerMonthlyContribution: '250',
        employeeMonthlyContribution: '45',
      });
      dispatch(
        showToast({
          title: 'Benefit Plan Published',
          body: 'Employees can now enroll in the new benefit plan.',
          tone: 'success',
        })
      );
    } catch (err) {
      dispatch(
        showToast({
          title: 'Unable to Create Plan',
          body: getApiErrorMessage(err, 'Verify plan details and monthly amounts.'),
          tone: 'danger',
        })
      );
    }
  };

  const handleEnroll = async (planId: string, tier: string, status: 'Active' | 'Waived') => {
    try {
      await enrollBenefit({
        benefitPlanId: planId,
        coverageTier: tier,
        status,
      }).unwrap();
      setEnrollTarget(null);
      dispatch(
        showToast({
          title: status === 'Active' ? 'Enrollment Confirmed' : 'Plan Waived',
          body: 'Your benefit coverage selection has been updated.',
          tone: 'success',
        })
      );
    } catch (err) {
      dispatch(
        showToast({
          title: 'Enrollment Update Failed',
          body: getApiErrorMessage(err, 'Unable to update benefit enrollment.'),
          tone: 'danger',
        })
      );
    }
  };

  return (
    <div className="d-flex flex-column gap-4">
      <div className="row g-3">
        <div className="col-12 md:col-4">
          <StatCard label="Available Plans" value={plans.length} helperText="Active benefit programs" tone="primary" />
        </div>
        <div className="col-12 md:col-4">
          <StatCard
            label="Active Enrollments"
            value={activeEnrollments.length}
            helperText="Covered elections"
            tone="success"
          />
        </div>
        <div className="col-12 md:col-4">
          <StatCard
            label="Employer Contribution"
            value={`$${totalEmployerMonthly.toLocaleString()}/mo`}
            helperText="Visible monthly sponsorship"
            tone="secondary"
          />
        </div>
      </div>

      {canManageBenefits && (
        <div className="d-flex justify-content-end">
          <Button size="sm" variant="solid" tone="primary" onClick={() => setCreatePlanOpen(true)}>
            + Add Benefit Plan
          </Button>
        </div>
      )}

      <Tabs
        activeId={activeTab}
        onTabChange={(id) => setActiveTab(id as 'plans' | 'compensation')}
        items={[
          {
            id: 'plans',
            label: `Benefit Plans (${plans.length})`,
            content: (
              <div className="row g-3 pt-3">
                {plans.map((plan) => {
                  const enr = myEnrollmentByPlan.get(plan.id);
                  return (
                    <div key={plan.id} className="col-12 md:col-6 lg:col-4">
                      <BenefitPlanCard
                        code={plan.code}
                        name={plan.name}
                        category={plan.category}
                        provider={plan.provider}
                        description={plan.description}
                        employerMonthlyContribution={plan.employerMonthlyContribution}
                        employeeMonthlyContribution={plan.employeeMonthlyContribution}
                        enrollmentStatus={enr?.status ?? null}
                        coverageTier={enr?.coverageTier ?? null}
                        enrolledCount={plan.enrolledCount}
                        onEnroll={
                          currentEmployeeId
                            ? () => {
                                setEnrollTarget(plan);
                                setCoverageTier(enr?.coverageTier ?? 'Employee');
                              }
                            : undefined
                        }
                        onWaive={
                          currentEmployeeId && enr?.status === 'Active'
                            ? () => void handleEnroll(plan.id, enr.coverageTier, 'Waived')
                            : undefined
                        }
                      />
                    </div>
                  );
                })}
              </div>
            ),
          },
          {
            id: 'compensation',
            label: `Compensation Timeline (${compHistory.length})`,
            content: (
              <div className="pt-3">
                {compHistory.length === 0 ? (
                  <EmptyState
                    title="No salary revisions logged"
                    description="Merit adjustments and compensation updates will appear here."
                  />
                ) : (
                  <Card
                    title="Compensation Revision History"
                    subtitle="Verified annual adjustments, promotions, and onboarding offers"
                  >
                    <Timeline
                      events={compHistory.map((item) => {
                        const delta = item.newSalary - item.previousSalary;
                        const sign = delta >= 0 ? '+' : '';
                        return {
                          id: item.id,
                          title: `${item.employeeName} (${item.employeeCode}) · $${item.newSalary.toLocaleString()}`,
                          description: `${item.reason} · Previous: $${item.previousSalary.toLocaleString()} (${sign}$${delta.toLocaleString()}) · Updated by ${item.changedBy}`,
                          timestamp: item.effectiveDate.slice(0, 10),
                          tone: delta >= 0 ? 'success' : 'warning',
                        };
                      })}
                    />
                  </Card>
                )}
              </div>
            ),
          },
        ]}
      />

      <Modal
        open={Boolean(enrollTarget)}
        onClose={() => setEnrollTarget(null)}
        size="sm"
        headerTone="primary"
        title={`Enroll · ${enrollTarget?.name ?? ''}`}
        subtitle={enrollTarget?.provider}
        footer={
          <>
            <Button size="sm" variant="subtle" tone="secondary" onClick={() => setEnrollTarget(null)}>
              Cancel
            </Button>
            <Button
              size="sm"
              loading={enrolling}
              onClick={() => enrollTarget && void handleEnroll(enrollTarget.id, coverageTier, 'Active')}
            >
              Confirm Coverage
            </Button>
          </>
        }
      >
        <SelectField
          controlSize="sm"
          label="Coverage Tier"
          value={coverageTier}
          onChange={(e) => setCoverageTier(e.target.value)}
          options={[
            { value: 'Employee', label: 'Employee Only' },
            { value: 'EmployeeAndSpouse', label: 'Employee & Spouse' },
            { value: 'Family', label: 'Full Family' },
          ]}
        />
      </Modal>

      <Modal
        open={createPlanOpen}
        onClose={() => setCreatePlanOpen(false)}
        size="md"
        headerTone="primary"
        title="Add Benefit Plan"
        footer={
          <>
            <Button size="sm" variant="subtle" tone="secondary" onClick={() => setCreatePlanOpen(false)}>
              Cancel
            </Button>
            <Button size="sm" loading={creatingPlan} onClick={() => void handleCreatePlan()}>
              Publish Plan
            </Button>
          </>
        }
      >
        <div className="d-flex flex-column gap-3">
          <div className="row g-2">
            <div className="col-12 sm:col-6">
              <TextField
                controlSize="sm"
                label="Plan Code"
                placeholder="e.g. VIS-PLUS"
                value={planForm.code}
                onChange={(e) => setPlanForm((p) => ({ ...p, code: e.target.value }))}
              />
            </div>
            <div className="col-12 sm:col-6">
              <SelectField
                controlSize="sm"
                label="Category"
                value={planForm.category}
                onChange={(e) => setPlanForm((p) => ({ ...p, category: e.target.value }))}
                options={[
                  { value: 'Health', label: 'Health' },
                  { value: 'Dental', label: 'Dental' },
                  { value: 'Vision', label: 'Vision' },
                  { value: 'Retirement', label: 'Retirement' },
                  { value: 'Wellness', label: 'Wellness' },
                  { value: 'Life', label: 'Life Insurance' },
                ]}
              />
            </div>
          </div>
          <TextField
            controlSize="sm"
            label="Plan Name"
            value={planForm.name}
            onChange={(e) => setPlanForm((p) => ({ ...p, name: e.target.value }))}
          />
          <TextField
            controlSize="sm"
            label="Carrier / Provider"
            value={planForm.provider}
            onChange={(e) => setPlanForm((p) => ({ ...p, provider: e.target.value }))}
          />
          <TextField
            controlSize="sm"
            label="Plan Summary"
            value={planForm.description}
            onChange={(e) => setPlanForm((p) => ({ ...p, description: e.target.value }))}
          />
          <div className="row g-2">
            <div className="col-12 sm:col-6">
              <TextField
                controlSize="sm"
                type="number"
                label="Employer Monthly ($)"
                value={planForm.employerMonthlyContribution}
                onChange={(e) =>
                  setPlanForm((p) => ({ ...p, employerMonthlyContribution: e.target.value }))
                }
              />
            </div>
            <div className="col-12 sm:col-6">
              <TextField
                controlSize="sm"
                type="number"
                label="Employee Monthly ($)"
                value={planForm.employeeMonthlyContribution}
                onChange={(e) =>
                  setPlanForm((p) => ({ ...p, employeeMonthlyContribution: e.target.value }))
                }
              />
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
}

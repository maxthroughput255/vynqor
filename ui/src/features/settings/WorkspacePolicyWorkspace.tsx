import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Badge,
  Button,
  Card,
  PolicyRuleBuilder,
  SelectField,
  Tabs,
  TextField,
  type PolicyRuleDefinition,
  type PolicyRuleValidationResult,
  type PolicyWorkflowDefinition,
} from '@oceanslate/ui';
import {
  getApiErrorMessage,
  useEvaluateWorkspaceRulesMutation,
  useUpdateOrganizationPolicyMutation,
  useValidateWorkspaceRulesMutation,
  type DepartmentDto,
  type EmployeeDto,
  type RuleEvaluationTraceDto,
  type WorkspaceContextDto,
} from '../../store/hrmsApi';
import { useAppDispatch } from '../../store/hooks';
import { showToast } from '../../store/uiSlice';

interface WorkspacePolicyWorkspaceProps {
  workspace?: WorkspaceContextDto;
  departments: DepartmentDto[];
  employees: EmployeeDto[];
  saveTrigger?: number;
}

export function WorkspacePolicyWorkspace({
  workspace,
  departments,
  employees,
  saveTrigger = 0,
}: WorkspacePolicyWorkspaceProps) {
  const dispatch = useAppDispatch();
  const [updatePolicy, { isLoading: savingPolicy }] = useUpdateOrganizationPolicyMutation();
  const [evaluateRules, { isLoading: evaluatingRules }] = useEvaluateWorkspaceRulesMutation();
  const [validateRules, { isLoading: validatingRules }] = useValidateWorkspaceRulesMutation();

  const [ruleValidationResults, setRuleValidationResults] = useState<
    PolicyRuleValidationResult[] | null
  >(null);

  const [policyForm, setPolicyForm] = useState({
    organizationName: '',
    fiscalYearLabel: '',
    annualLeaveQuota: '20',
    sickLeaveQuota: '10',
    incomeTaxRatePercent: '18',
    benefitRatePercent: '6',
    primaryOperatorEmployeeId: '',
    rulesWorkflowJson: '',
  });

  const [simInput, setSimInput] = useState({
    baseSalary: '180000',
    departmentCode: 'ENG',
    location: 'New York HQ',
    tenureYears: '4',
    leaveType: 'Annual',
    requestedDays: '5',
  });
  const [simResults, setSimResults] = useState<RuleEvaluationTraceDto[] | null>(null);

  useEffect(() => {
    if (!workspace) return;
    setPolicyForm({
      organizationName: workspace.organizationName,
      fiscalYearLabel: workspace.fiscalYearLabel,
      annualLeaveQuota: String(workspace.annualLeaveQuota),
      sickLeaveQuota: String(workspace.sickLeaveQuota),
      incomeTaxRatePercent: String(workspace.incomeTaxRatePercent),
      benefitRatePercent: String(workspace.benefitRatePercent),
      primaryOperatorEmployeeId: workspace.operatorEmployeeId ?? '',
      rulesWorkflowJson: workspace.rulesWorkflowJson ?? '',
    });
    setSimResults(workspace.activeRulesPreview ?? null);
  }, [workspace]);

  const parsedWorkflows = useMemo<{
    workflows: PolicyWorkflowDefinition[];
    parseError: string | null;
  }>(() => {
    if (!policyForm.rulesWorkflowJson.trim()) {
      return { workflows: [], parseError: null };
    }
    try {
      const data = JSON.parse(policyForm.rulesWorkflowJson) as PolicyWorkflowDefinition[];
      if (!Array.isArray(data)) {
        return { workflows: [], parseError: 'Rule definition must be an array of workflows.' };
      }
      return { workflows: data, parseError: null };
    } catch (err) {
      return {
        workflows: [],
        parseError: err instanceof Error ? err.message : 'Invalid rule structure syntax.',
      };
    }
  }, [policyForm.rulesWorkflowJson]);

  const handleAddPolicyRule = (workflowName: string, rule: PolicyRuleDefinition) => {
    if (parsedWorkflows.parseError) return;
    const next = structuredClone(parsedWorkflows.workflows);
    const existingWf = next.find((w) => w.WorkflowName === workflowName);
    if (existingWf) {
      if (existingWf.Rules.some((r) => r.RuleName.toLowerCase() === rule.RuleName.toLowerCase())) {
        dispatch(
          showToast({
            title: 'Duplicate Rule Name',
            body: `A rule named '${rule.RuleName}' already exists under ${workflowName}.`,
            tone: 'danger',
          })
        );
        return;
      }
      existingWf.Rules.push(rule);
    } else {
      next.push({ WorkflowName: workflowName, Rules: [rule] });
    }
    setRuleValidationResults(null);
    setPolicyForm((p) => ({ ...p, rulesWorkflowJson: JSON.stringify(next, null, 2) }));
    dispatch(
      showToast({
        title: 'Policy Rule Added',
        body: `'${rule.RuleName}' hooked to ${workflowName}. Click Save Policy Changes to persist.`,
        tone: 'success',
      })
    );
  };

  const handleDeletePolicyRule = (wfIdx: number, ruleIdx: number) => {
    if (parsedWorkflows.parseError) return;
    const next = structuredClone(parsedWorkflows.workflows);
    const removed = next[wfIdx]?.Rules?.splice(ruleIdx, 1)?.[0];
    setRuleValidationResults(null);
    setPolicyForm((p) => ({ ...p, rulesWorkflowJson: JSON.stringify(next, null, 2) }));
    if (removed) {
      dispatch(
        showToast({
          title: 'Policy Rule Removed',
          body: `'${removed.RuleName}' removed from draft. Click Save Policy Changes to persist.`,
          tone: 'primary',
        })
      );
    }
  };

  const handleTogglePolicyRuleEnabled = (wfIdx: number, ruleIdx: number, enabled: boolean) => {
    if (parsedWorkflows.parseError) return;
    const next = structuredClone(parsedWorkflows.workflows);
    const target = next[wfIdx]?.Rules?.[ruleIdx];
    if (!target) return;
    target.Enabled = enabled;
    setRuleValidationResults(null);
    setPolicyForm((p) => ({ ...p, rulesWorkflowJson: JSON.stringify(next, null, 2) }));
  };

  const updateRuleField = (
    wfIdx: number,
    ruleIdx: number,
    field: 'Expression' | 'OutputExpression' | 'ErrorMessage' | 'SuccessEvent',
    val: string
  ) => {
    if (parsedWorkflows.parseError) return;
    const next = structuredClone(parsedWorkflows.workflows);
    const targetRule = next[wfIdx]?.Rules?.[ruleIdx];
    if (!targetRule) return;
    if (field === 'OutputExpression') {
      targetRule.Actions = targetRule.Actions ?? {};
      targetRule.Actions.OnSuccess = targetRule.Actions.OnSuccess ?? {
        Name: 'OutputExpression',
        Context: {},
      };
      targetRule.Actions.OnSuccess.Name = targetRule.Actions.OnSuccess.Name || 'OutputExpression';
      targetRule.Actions.OnSuccess.Context = targetRule.Actions.OnSuccess.Context ?? {};
      targetRule.Actions.OnSuccess.Context.Expression = val;
    } else {
      targetRule[field] = val;
    }
    setRuleValidationResults(null);
    setPolicyForm((p) => ({ ...p, rulesWorkflowJson: JSON.stringify(next, null, 2) }));
  };

  const handleSavePolicy = async () => {
    try {
      await updatePolicy({
        organizationName: policyForm.organizationName,
        fiscalYearLabel: policyForm.fiscalYearLabel,
        annualLeaveQuota: Number(policyForm.annualLeaveQuota) || 20,
        sickLeaveQuota: Number(policyForm.sickLeaveQuota) || 10,
        incomeTaxRatePercent: Number(policyForm.incomeTaxRatePercent) || 18,
        benefitRatePercent: Number(policyForm.benefitRatePercent) || 6,
        primaryOperatorEmployeeId: policyForm.primaryOperatorEmployeeId || null,
        rulesWorkflowJson: policyForm.rulesWorkflowJson || null,
      }).unwrap();
      dispatch(
        showToast({
          title: 'Workspace Policy Updated',
          body: 'Policy rule expressions validated and saved for payroll and leave workflows.',
          tone: 'success',
        })
      );
    } catch (err) {
      dispatch(
        showToast({
          title: 'Policy Validation Failed',
          body: getApiErrorMessage(err),
          tone: 'danger',
        })
      );
    }
  };

  const lastSaveTriggerRef = useRef(saveTrigger);
  useEffect(() => {
    if (saveTrigger > 0 && saveTrigger !== lastSaveTriggerRef.current) {
      lastSaveTriggerRef.current = saveTrigger;
      void handleSavePolicy();
    }
  }, [saveTrigger]);

  const handleValidatePolicyRules = async () => {
    if (!policyForm.rulesWorkflowJson.trim()) return;
    try {
      const results = await validateRules({
        rulesWorkflowJson: policyForm.rulesWorkflowJson,
      }).unwrap();
      setRuleValidationResults(results);
      const invalid = results.filter((r) => !r.isValid).length;
      dispatch(
        showToast({
          title: invalid === 0 ? 'All Expressions Valid' : 'Rule Validation Warnings',
          body:
            invalid === 0
              ? `All ${results.length} rules compiled and evaluated cleanly.`
              : `${invalid} rule(s) have expression errors. Review highlighted cards below.`,
          tone: invalid === 0 ? 'success' : 'danger',
        })
      );
    } catch (err) {
      dispatch(
        showToast({
          title: 'Validation Failed',
          body: getApiErrorMessage(err, 'Unable to validate policy rules.'),
          tone: 'danger',
        })
      );
    }
  };

  const handleSimulatePolicyRules = async () => {
    try {
      const results = await evaluateRules({
        baseSalary: Number(simInput.baseSalary) || 120000,
        departmentCode: simInput.departmentCode,
        location: simInput.location,
        tenureYears: Number(simInput.tenureYears) || 0,
        leaveType: simInput.leaveType,
        requestedDays: Number(simInput.requestedDays) || 1,
        rulesWorkflowJson: policyForm.rulesWorkflowJson || null,
      }).unwrap();
      setSimResults(results);
    } catch (err) {
      dispatch(
        showToast({
          title: 'Simulation Failed',
          body: getApiErrorMessage(err),
          tone: 'danger',
        })
      );
    }
  };

  return (
    <Card>
      <div className="d-flex justify-content-end mb-2">
        <Button size="xs" loading={savingPolicy} onClick={() => void handleSavePolicy()}>
          Save Policy Changes
        </Button>
      </div>
      <Tabs
        variant="underline"
        items={[
          {
            id: 'builder',
            label: 'Rules & Action Hooks',
            content: (
              <div className="pt-3">
                <PolicyRuleBuilder
                  workflows={parsedWorkflows.workflows}
                  schemas={workspace?.workflowSchemas ?? []}
                  parseError={parsedWorkflows.parseError}
                  validationResults={ruleValidationResults}
                  validating={validatingRules}
                  onUpdateRuleField={updateRuleField}
                  onAddRule={handleAddPolicyRule}
                  onDeleteRule={handleDeletePolicyRule}
                  onToggleRuleEnabled={handleTogglePolicyRuleEnabled}
                  onValidateAll={() => void handleValidatePolicyRules()}
                  onResetDefaults={() => {
                    if (!workspace?.rulesWorkflowJson) return;
                    setRuleValidationResults(null);
                    setPolicyForm((p) => ({
                      ...p,
                      rulesWorkflowJson: workspace.rulesWorkflowJson,
                    }));
                  }}
                />
              </div>
            ),
          },
          {
            id: 'simulator',
            label: 'Policy Simulator',
            content: (
              <div className="d-flex flex-column gap-3 pt-3">
                <div className="row g-3 align-items-end">
                  <div className="col-12 sm:col-6 lg:col-2">
                    <TextField
                      controlSize="sm"
                      label="Annual Salary (USD)"
                      type="number"
                      value={simInput.baseSalary}
                      onChange={(e) => setSimInput((s) => ({ ...s, baseSalary: e.target.value }))}
                    />
                  </div>
                  <div className="col-12 sm:col-6 lg:col-2">
                    <TextField
                      controlSize="sm"
                      label="Tenure (Yrs)"
                      type="number"
                      value={simInput.tenureYears}
                      onChange={(e) => setSimInput((s) => ({ ...s, tenureYears: e.target.value }))}
                    />
                  </div>
                  <div className="col-12 sm:col-6 lg:col-2">
                    <SelectField
                      controlSize="sm"
                      label="Department"
                      value={simInput.departmentCode}
                      onChange={(e) =>
                        setSimInput((s) => ({
                          ...s,
                          departmentCode: e.target.value,
                        }))
                      }
                      options={
                        departments.length > 0
                          ? departments.map((d) => ({
                              value: d.code,
                              label: `${d.name} (${d.code})`,
                            }))
                          : [{ value: 'ENG', label: 'Engineering (ENG)' }]
                      }
                    />
                  </div>
                  <div className="col-12 sm:col-6 lg:col-2">
                    <TextField
                      controlSize="sm"
                      label="Location"
                      value={simInput.location}
                      onChange={(e) => setSimInput((s) => ({ ...s, location: e.target.value }))}
                    />
                  </div>
                  <div className="col-12 sm:col-6 lg:col-2">
                    <SelectField
                      controlSize="sm"
                      label="Leave Type"
                      value={simInput.leaveType}
                      onChange={(e) => setSimInput((s) => ({ ...s, leaveType: e.target.value }))}
                      options={[
                        { value: 'Annual', label: 'Annual' },
                        { value: 'Sick', label: 'Sick' },
                        { value: 'Remote', label: 'Remote' },
                        { value: 'Parental', label: 'Parental' },
                      ]}
                    />
                  </div>
                  <div className="col-12 sm:col-6 lg:col-2">
                    <TextField
                      controlSize="sm"
                      label="Leave Days"
                      type="number"
                      value={simInput.requestedDays}
                      onChange={(e) =>
                        setSimInput((s) => ({
                          ...s,
                          requestedDays: e.target.value,
                        }))
                      }
                    />
                  </div>
                </div>

                <div className="d-flex justify-content-end">
                  <Button
                    size="sm"
                    loading={evaluatingRules}
                    onClick={() => void handleSimulatePolicyRules()}
                  >
                    Evaluate Policy Rules
                  </Button>
                </div>

                {simResults && (
                  <div className="row g-2">
                    {simResults.map((res) => (
                      <div key={`${res.workflowName}-${res.ruleName}`} className="col-12 md:col-6">
                        <Card variant="subtle" className="h-100">
                          <div className="d-flex flex-column gap-1">
                            <div className="d-flex align-items-center justify-content-between gap-2">
                              <span className="fw-bold small">
                                {res.workflowName} · {res.ruleName}
                              </span>
                              <Badge
                                variant="subtle"
                                tone={res.isSuccess ? 'success' : 'danger'}
                                pill
                              >
                                {res.isSuccess
                                  ? res.output !== null && res.output !== undefined
                                    ? `Output: ${res.output}`
                                    : 'Passed'
                                  : 'Blocked'}
                              </Badge>
                            </div>
                            <div className="small font-monospace" style={{ color: 'var(--fg-3)' }}>
                              {res.outputExpression
                                ? `${res.expression} → ${res.outputExpression}`
                                : res.expression}
                            </div>
                            {res.message && <div className="small">{res.message}</div>}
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
            id: 'general',
            label: 'General Settings',
            content: (
              <div className="d-flex flex-column gap-3 pt-3">
                <div className="small" style={{ color: 'var(--fg-3)' }}>
                  Configure workspace identity, reporting fiscal cycle, and the default HR reviewer
                  assigned to policy escalations.
                </div>
                <div className="row g-3">
                  <div className="col-12 md:col-4">
                    <TextField
                      label="Organization Name"
                      value={policyForm.organizationName}
                      onChange={(e) =>
                        setPolicyForm((p) => ({
                          ...p,
                          organizationName: e.target.value,
                        }))
                      }
                    />
                  </div>
                  <div className="col-12 md:col-4">
                    <TextField
                      label="Fiscal Year Label"
                      value={policyForm.fiscalYearLabel}
                      onChange={(e) =>
                        setPolicyForm((p) => ({
                          ...p,
                          fiscalYearLabel: e.target.value,
                        }))
                      }
                    />
                  </div>
                  <div className="col-12 md:col-4">
                    <SelectField
                      label="Active HR Reviewer / Operator"
                      value={policyForm.primaryOperatorEmployeeId}
                      onChange={(e) =>
                        setPolicyForm((p) => ({
                          ...p,
                          primaryOperatorEmployeeId: e.target.value,
                        }))
                      }
                      options={[
                        { value: '', label: 'Select team member...' },
                        ...employees.map((e) => ({
                          value: e.id,
                          label: `${e.fullName} — ${e.role}`,
                        })),
                      ]}
                    />
                  </div>
                </div>
              </div>
            ),
          },
          {
            id: 'json',
            label: 'Advanced Definition',
            content: (
              <div className="d-flex flex-column gap-3 pt-3">
                <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
                  <span className="small" style={{ color: 'var(--fg-3)' }}>
                    Edit the full policy definition directly, then validate before saving.
                  </span>
                  <div className="d-flex flex-wrap align-items-center gap-2">
                    <Button
                      size="xs"
                      variant="outline"
                      tone="secondary"
                      onClick={() => {
                        if (!workspace?.rulesWorkflowJson) return;
                        setRuleValidationResults(null);
                        setPolicyForm((p) => ({
                          ...p,
                          rulesWorkflowJson: workspace.rulesWorkflowJson,
                        }));
                      }}
                    >
                      Restore Saved Rules
                    </Button>
                    <Button
                      size="xs"
                      tone="primary"
                      loading={validatingRules}
                      onClick={() => void handleValidatePolicyRules()}
                    >
                      Validate All Expressions
                    </Button>
                  </div>
                </div>

                <textarea
                  className="form-control font-monospace small"
                  rows={18}
                  value={policyForm.rulesWorkflowJson}
                  onChange={(e) => {
                    setRuleValidationResults(null);
                    setPolicyForm((p) => ({
                      ...p,
                      rulesWorkflowJson: e.target.value,
                    }));
                  }}
                />
              </div>
            ),
          },
        ]}
      />
    </Card>
  );
}

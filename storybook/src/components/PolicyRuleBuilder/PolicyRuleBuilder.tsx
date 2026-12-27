import React, { useMemo, useRef, useState } from 'react';
import { cn } from '../../utils/cn';
import { Alert } from '../Alert/Alert';
import { Badge } from '../Badge/Badge';
import { Button } from '../Button/Button';
import { Card } from '../Card/Card';
import { SelectField, Switch, TextField } from '../Form/FormControls';
import { Modal } from '../Modal/Modal';

export interface PolicyRuleVariable {
  name: string;
  type: string;
  description: string;
  example: string;
}

export interface PolicyWorkflowSchema {
  workflowName: string;
  displayTitle: string;
  hookedAction?: string;
  description: string;
  variables: PolicyRuleVariable[];
}

export interface PolicyRuleDefinition {
  RuleName: string;
  SuccessEvent?: string;
  ErrorMessage?: string;
  Enabled?: boolean;
  RuleExpressionType?: string;
  Expression: string;
  Actions?: {
    OnSuccess?: {
      Name?: string;
      Context?: {
        Expression?: string;
        [key: string]: unknown;
      };
    };
  };
}

export interface PolicyWorkflowDefinition {
  WorkflowName: string;
  Rules: PolicyRuleDefinition[];
}

export interface PolicyRuleValidationResult {
  workflowName: string;
  ruleName: string;
  isValid: boolean;
  conditionMatched: boolean;
  sampleOutput?: string | null;
  errorMessage?: string | null;
}

export interface PolicyRuleBuilderProps {
  workflows: PolicyWorkflowDefinition[];
  schemas: PolicyWorkflowSchema[];
  parseError?: string | null;
  validationResults?: PolicyRuleValidationResult[] | null;
  validating?: boolean;
  onUpdateRuleField: (
    workflowIndex: number,
    ruleIndex: number,
    field: 'Expression' | 'OutputExpression' | 'ErrorMessage' | 'SuccessEvent',
    value: string
  ) => void;
  onAddRule?: (workflowName: string, rule: PolicyRuleDefinition) => void;
  onDeleteRule?: (workflowIndex: number, ruleIndex: number) => void;
  onToggleRuleEnabled?: (workflowIndex: number, ruleIndex: number, enabled: boolean) => void;
  onValidateAll?: () => void;
  onResetDefaults?: () => void;
  className?: string;
}

const CORE_RULE_NAMES = new Set([
  'IncomeTaxRate',
  'BenefitDeductionRate',
  'AnnualLeaveQuota',
  'SickLeaveQuota',
]);

const ALLOWED_KEYWORDS = new Set([
  'true',
  'false',
  'null',
  'and',
  'or',
  'not',
  'in',
  'math',
  'convert',
  'string',
  'datetime',
  'int',
  'decimal',
  'double',
  'bool',
]);

const OPERATOR_SNIPPETS: Array<{ label: string; snippet: string; title: string }> = [
  { label: '>=', snippet: ' >= ', title: 'Greater than or equal' },
  { label: '<=', snippet: ' <= ', title: 'Less than or equal' },
  { label: '==', snippet: ' == ', title: 'Equals' },
  { label: '!=', snippet: ' != ', title: 'Not equal' },
  { label: '&&', snippet: ' && ', title: 'Logical AND' },
  { label: '||', snippet: ' || ', title: 'Logical OR' },
  { label: '? :', snippet: ' ?  : ', title: 'Conditional (if ? then : else)' },
];

export function validateExpressionSyntax(
  expression: string,
  allowedVariables: string[]
): string | null {
  const trimmed = expression.trim();
  if (!trimmed) {
    return 'Expression cannot be empty.';
  }

  let parenDepth = 0;
  let inSingleQuote = false;
  let inDoubleQuote = false;
  let questionCount = 0;
  let colonCount = 0;
  let escaped = false;

  for (let i = 0; i < trimmed.length; i += 1) {
    const ch = trimmed[i];
    if (escaped) {
      escaped = false;
      continue;
    }
    if (ch === '\\') {
      escaped = true;
      continue;
    }
    if (ch === '"' && !inSingleQuote) {
      inDoubleQuote = !inDoubleQuote;
      continue;
    }
    if (ch === "'" && !inDoubleQuote) {
      inSingleQuote = !inSingleQuote;
      continue;
    }
    if (inSingleQuote || inDoubleQuote) continue;

    if (ch === '(') parenDepth += 1;
    else if (ch === ')') {
      parenDepth -= 1;
      if (parenDepth < 0) return 'Unmatched closing parenthesis ")".';
    } else if (ch === '?') {
      questionCount += 1;
    } else if (ch === ':') {
      colonCount += 1;
    }
  }

  if (inDoubleQuote || inSingleQuote) {
    return 'Unclosed text quote in expression.';
  }
  if (parenDepth !== 0) {
    return 'Unbalanced parentheses "(" and ")" in expression.';
  }
  if (questionCount > colonCount) {
    return 'Conditional "? :" formula is missing a matching ":".';
  }

  if (allowedVariables.length > 0) {
    const allowedSet = new Set(allowedVariables);
    const stripped = trimmed
      .replace(/"(?:\\.|[^"\\])*"/g, ' ')
      .replace(/'(?:\\.|[^'\\])*'/g, ' ');

    const identifierRegex = /(^|[^.\w])([A-Za-z_][A-Za-z0-9_]*)/g;
    let match: RegExpExecArray | null;
    while ((match = identifierRegex.exec(stripped)) !== null) {
      const token = match[2];
      if (!allowedSet.has(token) && !ALLOWED_KEYWORDS.has(token.toLowerCase())) {
        return `Unknown field "${token}". Available: ${allowedVariables.join(', ')}.`;
      }
    }
  }

  return null;
}

type ActiveTarget = {
  workflowIndex: number;
  ruleIndex: number;
  field: 'Expression' | 'OutputExpression';
};

export const PolicyRuleBuilder: React.FC<PolicyRuleBuilderProps> = ({
  workflows,
  schemas,
  parseError,
  validationResults,
  validating = false,
  onUpdateRuleField,
  onAddRule,
  onDeleteRule,
  onToggleRuleEnabled,
  onValidateAll,
  onResetDefaults,
  className,
}) => {
  const [selectedWorkflowName, setSelectedWorkflowName] = useState<string>(
    () => workflows[0]?.WorkflowName ?? schemas[0]?.workflowName ?? ''
  );
  const [editingRuleKey, setEditingRuleKey] = useState<string | null>(null);
  const [showFieldGuide, setShowFieldGuide] = useState(false);
  const [activeTarget, setActiveTarget] = useState<ActiveTarget | null>(null);
  const inputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  const [showAddForm, setShowAddForm] = useState(false);
  const [draftWorkflow, setDraftWorkflow] = useState(
    () => schemas[0]?.workflowName ?? workflows[0]?.WorkflowName ?? 'EmployeeOnboarding'
  );
  const [draftName, setDraftName] = useState('');
  const [draftExpression, setDraftExpression] = useState('');
  const [draftMessage, setDraftMessage] = useState('');
  const [draftOutputExpr, setDraftOutputExpr] = useState('');
  const [draftIsCalculation, setDraftIsCalculation] = useState(false);
  const [draftFocusField, setDraftFocusField] = useState<'Expression' | 'OutputExpression'>(
    'Expression'
  );
  const draftExprRef = useRef<HTMLInputElement | null>(null);
  const draftOutputRef = useRef<HTMLInputElement | null>(null);

  const schemaByWorkflow = useMemo(() => {
    const map = new Map<string, PolicyWorkflowSchema>();
    schemas.forEach((s) => map.set(s.workflowName, s));
    return map;
  }, [schemas]);

  const validationByRule = useMemo(() => {
    const map = new Map<string, PolicyRuleValidationResult>();
    validationResults?.forEach((r) => {
      map.set(`${r.workflowName}::${r.ruleName}`, r);
    });
    return map;
  }, [validationResults]);

  const invalidCount = useMemo(
    () => (validationResults ? validationResults.filter((r) => !r.isValid).length : 0),
    [validationResults]
  );

  const activeWorkflowIndex = useMemo(() => {
    const idx = workflows.findIndex((w) => w.WorkflowName === selectedWorkflowName);
    return idx >= 0 ? idx : 0;
  }, [workflows, selectedWorkflowName]);

  const activeWorkflow = workflows[activeWorkflowIndex];
  const activeSchema = activeWorkflow ? schemaByWorkflow.get(activeWorkflow.WorkflowName) : undefined;
  const activeAllowedVars = useMemo(
    () => activeSchema?.variables.map((v) => v.name) ?? [],
    [activeSchema]
  );

  const draftSchema = schemaByWorkflow.get(draftWorkflow) ?? schemas[0];
  const draftAllowedVars = useMemo(
    () => draftSchema?.variables.map((v) => v.name) ?? [],
    [draftSchema]
  );
  const draftExprError = useMemo(
    () =>
      draftExpression.trim()
        ? validateExpressionSyntax(draftExpression, draftAllowedVars)
        : null,
    [draftExpression, draftAllowedVars]
  );
  const draftOutputError = useMemo(
    () =>
      draftIsCalculation && draftOutputExpr.trim()
        ? validateExpressionSyntax(draftOutputExpr, draftAllowedVars)
        : null,
    [draftIsCalculation, draftOutputExpr, draftAllowedVars]
  );

  const insertSnippetIntoDraft = (snippet: string) => {
    const isOutput = draftIsCalculation && draftFocusField === 'OutputExpression';
    const input = isOutput ? draftOutputRef.current : draftExprRef.current;
    const current = isOutput ? draftOutputExpr : draftExpression;
    const setter = isOutput ? setDraftOutputExpr : setDraftExpression;

    if (input && typeof input.selectionStart === 'number' && typeof input.selectionEnd === 'number') {
      const start = input.selectionStart;
      const end = input.selectionEnd;
      const next = `${current.slice(0, start)}${snippet}${current.slice(end)}`;
      setter(next);
      requestAnimationFrame(() => {
        input.focus();
        const cursor = start + snippet.length;
        input.setSelectionRange(cursor, cursor);
      });
    } else {
      const spacer = current.length > 0 && !current.endsWith(' ') && !snippet.startsWith(' ') ? ' ' : '';
      setter(`${current}${spacer}${snippet}`);
    }
  };

  const openCreateRuleModal = () => {
    if (activeWorkflow?.WorkflowName) {
      setDraftWorkflow(activeWorkflow.WorkflowName);
    }
    setShowAddForm(true);
  };

  const handleCreateDraftRule = () => {
    if (!onAddRule) return;
    const cleanName = draftName.trim().replace(/\s+/g, '');
    const cleanExpr = draftExpression.trim();
    if (!cleanName || !cleanExpr || draftExprError || draftOutputError) return;

    const newRule: PolicyRuleDefinition = {
      RuleName: cleanName,
      Enabled: true,
      SuccessEvent: `${cleanName} policy satisfied`,
      ErrorMessage: draftMessage.trim() || `${cleanName} policy requirements were not met.`,
      RuleExpressionType: 'LambdaExpression',
      Expression: cleanExpr,
      ...(draftIsCalculation && draftOutputExpr.trim()
        ? {
            Actions: {
              OnSuccess: {
                Name: 'OutputExpression',
                Context: {
                  Expression: draftOutputExpr.trim(),
                },
              },
            },
          }
        : {}),
    };

    onAddRule(draftWorkflow, newRule);
    setSelectedWorkflowName(draftWorkflow);
    setDraftName('');
    setDraftExpression('');
    setDraftMessage('');
    setDraftOutputExpr('');
    setDraftIsCalculation(false);
    setShowAddForm(false);
  };

  const insertSnippetForRule = (wfIdx: number, ruleIdx: number, snippet: string) => {
    const wf = workflows[wfIdx];
    const rule = wf?.Rules[ruleIdx];
    if (!wf || !rule) return;

    const field: 'Expression' | 'OutputExpression' =
      activeTarget &&
      activeTarget.workflowIndex === wfIdx &&
      activeTarget.ruleIndex === ruleIdx
        ? activeTarget.field
        : 'Expression';

    const refKey = `${wfIdx}-${ruleIdx}-${field}`;
    const input = inputRefs.current[refKey];
    const existing =
      field === 'OutputExpression'
        ? String(rule.Actions?.OnSuccess?.Context?.Expression ?? '')
        : rule.Expression;

    if (input && typeof input.selectionStart === 'number' && typeof input.selectionEnd === 'number') {
      const start = input.selectionStart;
      const end = input.selectionEnd;
      const next = `${existing.slice(0, start)}${snippet}${existing.slice(end)}`;
      onUpdateRuleField(wfIdx, ruleIdx, field, next);
      requestAnimationFrame(() => {
        input.focus();
        const cursor = start + snippet.length;
        input.setSelectionRange(cursor, cursor);
      });
    } else {
      const spacer = existing.length > 0 && !existing.endsWith(' ') && !snippet.startsWith(' ') ? ' ' : '';
      const next = `${existing}${spacer}${snippet}`;
      onUpdateRuleField(wfIdx, ruleIdx, field, next);
    }
  };

  if (parseError) {
    return (
      <Alert tone="danger" title="Invalid Policy Rule Syntax" className={className}>
        {parseError}
      </Alert>
    );
  }

  return (
    <div className={cn('d-flex flex-column gap-3', className)}>
      {/* Top Action Bar & Hook Selector */}
      <div
        className="d-flex flex-wrap align-items-center justify-content-between gap-2 pb-3"
        style={{ borderBottom: '1px solid var(--border-color)' }}
      >
        <div className="d-flex flex-wrap align-items-center gap-2">
          {workflows.map((wf) => {
            const schema = schemaByWorkflow.get(wf.WorkflowName);
            const allowedVars = schema?.variables.map((v) => v.name) ?? [];
            const isSelected = activeWorkflow?.WorkflowName === wf.WorkflowName;
            const hookHasIssues = wf.Rules.some((r) => {
              const outExpr =
                r.Actions?.OnSuccess?.Context && 'Expression' in r.Actions.OnSuccess.Context
                  ? String(r.Actions.OnSuccess.Context.Expression ?? '')
                  : null;
              const sv = validationByRule.get(`${wf.WorkflowName}::${r.RuleName}`);
              return Boolean(
                validateExpressionSyntax(r.Expression, allowedVars) ||
                  (outExpr !== null && validateExpressionSyntax(outExpr, allowedVars)) ||
                  (sv && !sv.isValid)
              );
            });

            return (
              <Button
                key={wf.WorkflowName}
                size="xs"
                variant={isSelected ? 'solid' : 'outline'}
                tone={hookHasIssues ? 'danger' : isSelected ? 'primary' : 'secondary'}
                onClick={() => {
                  setSelectedWorkflowName(wf.WorkflowName);
                  setEditingRuleKey(null);
                  setShowFieldGuide(false);
                }}
              >
                {schema?.hookedAction ?? schema?.displayTitle ?? wf.WorkflowName}
                <span className="ms-1" style={{ opacity: 0.8 }}>
                  ({wf.Rules.length})
                </span>
              </Button>
            );
          })}
        </div>

        <div className="d-flex flex-wrap align-items-center gap-2">
          {validationResults && (
            <Badge variant="subtle" tone={invalidCount === 0 ? 'success' : 'danger'} pill dot>
              {invalidCount === 0
                ? `${validationResults.length} Validated`
                : `${invalidCount} Issue(s)`}
            </Badge>
          )}
          {onAddRule && (
            <Button size="xs" variant="solid" tone="secondary" onClick={openCreateRuleModal}>
              + Add Rule
            </Button>
          )}
          {onResetDefaults && (
            <Button size="xs" variant="outline" tone="secondary" onClick={onResetDefaults}>
              Restore Saved
            </Button>
          )}
          {onValidateAll && (
            <Button size="xs" tone="primary" loading={validating} onClick={onValidateAll}>
              Validate All
            </Button>
          )}
        </div>
      </div>

      {/* Selected Action Hook Summary & Optional Field Reference */}
      {activeWorkflow && (
        <div className="d-flex flex-column gap-3">
          <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
            <div>
              <div className="d-flex align-items-center gap-2 flex-wrap">
                <h6 className="fw-bold mb-0">
                  {activeSchema?.displayTitle ?? activeWorkflow.WorkflowName}
                </h6>
                {activeSchema?.hookedAction && (
                  <Badge variant="subtle" tone="info" pill>
                    Trigger: {activeSchema.hookedAction}
                  </Badge>
                )}
              </div>
              {activeSchema?.description && (
                <div className="small mt-1" style={{ color: 'var(--fg-3)' }}>
                  {activeSchema.description}
                </div>
              )}
            </div>

            {activeSchema && (
              <Button
                size="xs"
                variant={showFieldGuide ? 'solid' : 'subtle'}
                tone="info"
                onClick={() => setShowFieldGuide((prev) => !prev)}
              >
                {showFieldGuide
                  ? 'Hide Field Reference'
                  : `Field Reference (${activeSchema.variables.length})`}
              </Button>
            )}
          </div>

          {activeSchema && showFieldGuide && (
            <div
              className="p-3 rounded-2"
              style={{
                backgroundColor: 'var(--bg-2)',
                border: '1px solid var(--border-color)',
              }}
            >
              <div className="row g-2">
                {activeSchema.variables.map((v) => (
                  <div key={v.name} className="col-12 md:col-6">
                    <div
                      className="p-2 rounded-2 h-100 d-flex flex-column gap-1"
                      style={{
                        backgroundColor: 'var(--bg-body)',
                        border: '1px solid var(--border-color)',
                      }}
                    >
                      <div className="d-flex align-items-center justify-content-between gap-2">
                        <code className="fw-bold">{v.name}</code>
                        <Badge variant="subtle" tone="secondary" pill>
                          {v.type}
                        </Badge>
                      </div>
                      <div className="small" style={{ color: 'var(--fg-2)' }}>
                        {v.description}
                      </div>
                      <div className="small" style={{ color: 'var(--fg-3)' }}>
                        Example: <code>{v.example}</code>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeWorkflow.Rules.length === 0 ? (
            <Card variant="subtle">
              <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
                <span className="small" style={{ color: 'var(--fg-3)' }}>
                  No policy rules attached to this action yet.
                </span>
                {onAddRule && (
                  <Button size="xs" tone="primary" onClick={openCreateRuleModal}>
                    + Add Rule to Hook
                  </Button>
                )}
              </div>
            </Card>
          ) : (
            <div className="d-flex flex-column gap-2">
              {activeWorkflow.Rules.map((rule, ruleIdx) => {
                const outputExpr =
                  rule.Actions?.OnSuccess?.Context &&
                  'Expression' in rule.Actions.OnSuccess.Context
                    ? String(rule.Actions.OnSuccess.Context.Expression ?? '')
                    : null;

                const isEnabled = rule.Enabled !== false;
                const isCore = CORE_RULE_NAMES.has(rule.RuleName);
                const ruleKey = `${activeWorkflow.WorkflowName}::${rule.RuleName}::${ruleIdx}`;
                const isEditing = editingRuleKey === ruleKey;

                const condSyntaxError = validateExpressionSyntax(
                  rule.Expression,
                  activeAllowedVars
                );
                const outputSyntaxError =
                  outputExpr !== null
                    ? validateExpressionSyntax(outputExpr, activeAllowedVars)
                    : null;

                const serverValidation = validationByRule.get(
                  `${activeWorkflow.WorkflowName}::${rule.RuleName}`
                );
                const hasError = Boolean(
                  condSyntaxError ||
                    outputSyntaxError ||
                    (serverValidation && !serverValidation.isValid)
                );

                return (
                  <Card
                    key={ruleKey}
                    variant="subtle"
                    style={{
                      ...(hasError
                        ? { borderColor: 'var(--danger-border)' }
                        : isEditing
                          ? { borderColor: 'var(--primary-border)' }
                          : serverValidation?.isValid
                            ? { borderColor: 'var(--success-border)' }
                            : undefined),
                      opacity: isEnabled ? 1 : 0.72,
                    }}
                  >
                    <div className="d-flex flex-column gap-2">
                      {/* Compact Single-Line Rule Header */}
                      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
                        <div className="d-flex align-items-center gap-2 flex-wrap">
                          <span className="fw-bold">{rule.RuleName}</span>
                          <Badge
                            variant="subtle"
                            tone={outputExpr !== null ? 'primary' : 'info'}
                            pill
                          >
                            {outputExpr !== null ? 'Calculation' : 'Guard'}
                          </Badge>
                          {hasError ? (
                            <Badge variant="subtle" tone="danger" pill dot>
                              {condSyntaxError || outputSyntaxError ? 'Syntax Issue' : 'Invalid'}
                            </Badge>
                          ) : serverValidation?.isValid ? (
                            <Badge variant="subtle" tone="success" pill dot>
                              {serverValidation.sampleOutput
                                ? `Valid · ${serverValidation.sampleOutput}`
                                : 'Valid'}
                            </Badge>
                          ) : !isEnabled ? (
                            <Badge variant="subtle" tone="secondary" pill>
                              Paused
                            </Badge>
                          ) : null}
                        </div>

                        <div className="d-flex align-items-center gap-2 flex-wrap">
                          {onToggleRuleEnabled && (
                            <Switch
                              controlSize="sm"
                              label="Active"
                              checked={isEnabled}
                              onChange={(e) =>
                                onToggleRuleEnabled(activeWorkflowIndex, ruleIdx, e.target.checked)
                              }
                            />
                          )}
                          <Button
                            size="xs"
                            variant={isEditing ? 'solid' : 'outline'}
                            tone={isEditing ? 'primary' : 'secondary'}
                            onClick={() => setEditingRuleKey(isEditing ? null : ruleKey)}
                          >
                            {isEditing ? 'Done' : 'Edit'}
                          </Button>
                          {onDeleteRule && !isCore && (
                            <Button
                              size="xs"
                              variant="subtle"
                              tone="danger"
                              onClick={() => {
                                if (isEditing) setEditingRuleKey(null);
                                onDeleteRule(activeWorkflowIndex, ruleIdx);
                              }}
                            >
                              Remove
                            </Button>
                          )}
                        </div>
                      </div>

                      {/* Collapsed Scannable Preview */}
                      {!isEditing && (
                        <div className="d-flex flex-column gap-1">
                          <div
                            className="px-2 py-1 rounded-1 font-monospace small"
                            style={{
                              backgroundColor: 'var(--bg-body)',
                              border: '1px solid var(--border-color)',
                              color: 'var(--fg-1)',
                            }}
                          >
                            {outputExpr !== null
                              ? `${rule.Expression}  →  ${outputExpr}`
                              : rule.Expression}
                          </div>
                          {(rule.ErrorMessage || rule.SuccessEvent) && (
                            <div className="small" style={{ color: 'var(--fg-3)' }}>
                              {rule.ErrorMessage ?? rule.SuccessEvent}
                            </div>
                          )}
                        </div>
                      )}

                      {/* Expanded Inline Editor (Shown Only for the Rule Being Edited) */}
                      {isEditing && (
                        <div
                          className="d-flex flex-column gap-3 pt-2 mt-1"
                          style={{ borderTop: '1px solid var(--border-color)' }}
                        >
                          {activeSchema && (
                            <div
                              className="p-2 rounded-2 d-flex flex-column gap-2"
                              style={{
                                backgroundColor: 'var(--bg-body)',
                                border: '1px solid var(--border-color)',
                              }}
                            >
                              <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
                                <span
                                  className="fw-semibold"
                                  style={{ fontSize: '0.75rem', color: 'var(--fg-2)' }}
                                >
                                  Click to insert into{' '}
                                  {activeTarget?.workflowIndex === activeWorkflowIndex &&
                                  activeTarget?.ruleIndex === ruleIdx &&
                                  activeTarget?.field === 'OutputExpression'
                                    ? 'Calculation Formula'
                                    : 'Condition Expression'}
                                </span>
                                <div className="d-flex flex-wrap gap-1">
                                  {OPERATOR_SNIPPETS.map((op) => (
                                    <button
                                      key={op.label}
                                      type="button"
                                      title={op.title}
                                      onClick={() =>
                                        insertSnippetForRule(
                                          activeWorkflowIndex,
                                          ruleIdx,
                                          op.snippet
                                        )
                                      }
                                      className="btn btn-xs btn-outline theme-secondary font-monospace"
                                    >
                                      {op.label}
                                    </button>
                                  ))}
                                </div>
                              </div>
                              <div className="d-flex flex-wrap gap-1">
                                {activeSchema.variables.map((v) => (
                                  <button
                                    key={v.name}
                                    type="button"
                                    title={`${v.description} Example: ${v.example}`}
                                    onClick={() =>
                                      insertSnippetForRule(activeWorkflowIndex, ruleIdx, v.name)
                                    }
                                    className="btn btn-xs btn-subtle theme-primary font-monospace"
                                  >
                                    + {v.name}
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}

                          <div className="row g-2">
                            <div className={outputExpr !== null ? 'col-12 md:col-6' : 'col-12'}>
                              <TextField
                                ref={(el) => {
                                  inputRefs.current[
                                    `${activeWorkflowIndex}-${ruleIdx}-Expression`
                                  ] = el;
                                }}
                                controlSize="sm"
                                label="Condition Expression"
                                value={rule.Expression}
                                validationState={condSyntaxError ? 'invalid' : undefined}
                                feedback={condSyntaxError ?? undefined}
                                onFocus={() =>
                                  setActiveTarget({
                                    workflowIndex: activeWorkflowIndex,
                                    ruleIndex: ruleIdx,
                                    field: 'Expression',
                                  })
                                }
                                onChange={(e) =>
                                  onUpdateRuleField(
                                    activeWorkflowIndex,
                                    ruleIdx,
                                    'Expression',
                                    e.target.value
                                  )
                                }
                              />
                            </div>

                            {outputExpr !== null && (
                              <div className="col-12 md:col-6">
                                <TextField
                                  ref={(el) => {
                                    inputRefs.current[
                                      `${activeWorkflowIndex}-${ruleIdx}-OutputExpression`
                                    ] = el;
                                  }}
                                  controlSize="sm"
                                  label="Calculation Formula"
                                  value={outputExpr}
                                  validationState={outputSyntaxError ? 'invalid' : undefined}
                                  feedback={outputSyntaxError ?? undefined}
                                  onFocus={() =>
                                    setActiveTarget({
                                      workflowIndex: activeWorkflowIndex,
                                      ruleIndex: ruleIdx,
                                      field: 'OutputExpression',
                                    })
                                  }
                                  onChange={(e) =>
                                    onUpdateRuleField(
                                      activeWorkflowIndex,
                                      ruleIdx,
                                      'OutputExpression',
                                      e.target.value
                                    )
                                  }
                                />
                              </div>
                            )}

                            <div className="col-12">
                              <TextField
                                controlSize="sm"
                                label="Policy Message"
                                value={rule.ErrorMessage ?? rule.SuccessEvent ?? ''}
                                onChange={(e) =>
                                  onUpdateRuleField(
                                    activeWorkflowIndex,
                                    ruleIdx,
                                    rule.ErrorMessage !== undefined
                                      ? 'ErrorMessage'
                                      : 'SuccessEvent',
                                    e.target.value
                                  )
                                }
                              />
                            </div>
                          </div>

                          {serverValidation &&
                            !serverValidation.isValid &&
                            serverValidation.errorMessage && (
                              <Alert tone="danger" title="Validation Error">
                                {serverValidation.errorMessage}
                              </Alert>
                            )}
                        </div>
                      )}
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Focused Modal for Adding & Hooking a New Policy Rule */}
      {onAddRule && (
        <Modal
          open={showAddForm}
          onClose={() => setShowAddForm(false)}
          size="lg"
          scrollable
          headerTone="primary"
          title="Create & Hook Policy Rule"
          subtitle="Choose which HRMS action triggers this rule, build its condition from available fields, and set the blocking message."
          footer={
            <>
              <Button size="sm" variant="subtle" tone="secondary" onClick={() => setShowAddForm(false)}>
                Cancel
              </Button>
              <Button
                size="sm"
                tone="primary"
                disabled={
                  !draftName.trim() ||
                  !draftExpression.trim() ||
                  Boolean(draftExprError) ||
                  Boolean(draftOutputError)
                }
                onClick={handleCreateDraftRule}
              >
                Add & Hook Policy
              </Button>
            </>
          }
        >
          <div className="d-flex flex-column gap-3">
            <div className="row g-3">
              <div className="col-12 md:col-4">
                <SelectField
                  controlSize="sm"
                  label="Hook to HRMS Action"
                  value={draftWorkflow}
                  onChange={(e) => setDraftWorkflow(e.target.value)}
                  options={schemas.map((s) => ({
                    value: s.workflowName,
                    label: s.hookedAction ? `${s.hookedAction} (${s.displayTitle})` : s.displayTitle,
                  }))}
                />
              </div>
              <div className="col-12 md:col-4">
                <TextField
                  controlSize="sm"
                  label="Policy Rule Name"
                  placeholder="e.g. MinimumEngSalary"
                  value={draftName}
                  onChange={(e) => setDraftName(e.target.value)}
                />
              </div>
              <div className="col-12 md:col-4 d-flex align-items-end pb-1">
                <Switch
                  controlSize="sm"
                  label="Returns Calculation Value"
                  checked={draftIsCalculation}
                  onChange={(e) => setDraftIsCalculation(e.target.checked)}
                />
              </div>
            </div>

            {draftSchema && (
              <div
                className="p-2 rounded-2 d-flex flex-column gap-2"
                style={{
                  backgroundColor: 'var(--bg-2)',
                  border: '1px solid var(--border-color)',
                }}
              >
                <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
                  <span className="small fw-semibold" style={{ color: 'var(--fg-2)' }}>
                    Available Fields ({draftSchema.hookedAction ?? draftSchema.displayTitle})
                  </span>
                  <div className="d-flex flex-wrap gap-1">
                    {OPERATOR_SNIPPETS.map((op) => (
                      <button
                        key={op.label}
                        type="button"
                        title={op.title}
                        onClick={() => insertSnippetIntoDraft(op.snippet)}
                        className="btn btn-xs btn-outline theme-secondary font-monospace"
                      >
                        {op.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="d-flex flex-wrap gap-1">
                  {draftSchema.variables.map((v) => (
                    <button
                      key={v.name}
                      type="button"
                      title={`${v.description} Example: ${v.example}`}
                      onClick={() => insertSnippetIntoDraft(v.name)}
                      className="btn btn-xs btn-subtle theme-primary font-monospace"
                    >
                      + {v.name} ({v.type})
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="row g-3">
              <div className={draftIsCalculation ? 'col-12 md:col-6' : 'col-12'}>
                <TextField
                  ref={draftExprRef}
                  controlSize="sm"
                  label="Condition Expression"
                  placeholder={draftSchema?.variables[0]?.example ?? 'e.g. BaseSalary >= 40000'}
                  value={draftExpression}
                  validationState={draftExprError ? 'invalid' : undefined}
                  feedback={draftExprError ?? undefined}
                  onFocus={() => setDraftFocusField('Expression')}
                  onChange={(e) => setDraftExpression(e.target.value)}
                />
              </div>
              {draftIsCalculation && (
                <div className="col-12 md:col-6">
                  <TextField
                    ref={draftOutputRef}
                    controlSize="sm"
                    label="Calculation Formula"
                    placeholder="e.g. TenureYears >= 3 ? 25 : 20"
                    value={draftOutputExpr}
                    validationState={draftOutputError ? 'invalid' : undefined}
                    feedback={draftOutputError ?? undefined}
                    onFocus={() => setDraftFocusField('OutputExpression')}
                    onChange={(e) => setDraftOutputExpr(e.target.value)}
                  />
                </div>
              )}
              <div className="col-12">
                <TextField
                  controlSize="sm"
                  label="Message Shown When Policy Blocks Action"
                  placeholder="e.g. Engineering base salary must be at least $60,000."
                  value={draftMessage}
                  onChange={(e) => setDraftMessage(e.target.value)}
                />
              </div>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};

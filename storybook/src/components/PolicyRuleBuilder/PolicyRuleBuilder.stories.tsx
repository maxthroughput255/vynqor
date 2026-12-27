import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import {
  PolicyRuleBuilder,
  type PolicyRuleValidationResult,
  type PolicyWorkflowDefinition,
  type PolicyWorkflowSchema,
} from './PolicyRuleBuilder';

const sampleSchemas: PolicyWorkflowSchema[] = [
  {
    workflowName: 'PayrollDeductions',
    displayTitle: 'Payroll Deductions',
    hookedAction: 'Run Monthly Payroll',
    description: 'Evaluated for active staff when generating monthly tax and benefit rates.',
    variables: [
      {
        name: 'MonthlyGross',
        type: 'number',
        description: 'Monthly gross pay (Annual Base Salary / 12).',
        example: 'MonthlyGross >= 15000',
      },
      {
        name: 'BaseSalary',
        type: 'number',
        description: 'Annual base salary in USD.',
        example: 'BaseSalary >= 120000',
      },
      {
        name: 'DepartmentCode',
        type: 'string',
        description: 'Short department code (e.g. "ENG", "HR").',
        example: 'DepartmentCode == "ENG"',
      },
      {
        name: 'TenureYears',
        type: 'number',
        description: 'Completed years of service.',
        example: 'TenureYears >= 3',
      },
    ],
  },
];

const initialWorkflows: PolicyWorkflowDefinition[] = [
  {
    WorkflowName: 'PayrollDeductions',
    Rules: [
      {
        RuleName: 'IncomeTaxRate',
        SuccessEvent: 'Tiered income tax rate evaluated',
        ErrorMessage: 'Monthly gross pay must be greater than zero.',
        RuleExpressionType: 'LambdaExpression',
        Expression: 'MonthlyGross > 0',
        Actions: {
          OnSuccess: {
            Name: 'OutputExpression',
            Context: {
              Expression: 'MonthlyGross >= 15000 ? 22 : (MonthlyGross >= 9000 ? 18 : 14)',
            },
          },
        },
      },
    ],
  },
];

const meta: Meta<typeof PolicyRuleBuilder> = {
  title: 'Patterns/Policy Rule Builder',
  component: PolicyRuleBuilder,
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof PolicyRuleBuilder>;

export const InteractiveBuilder: Story = {
  render: () => {
    const [workflows, setWorkflows] = useState<PolicyWorkflowDefinition[]>(initialWorkflows);
    const [validationResults, setValidationResults] = useState<PolicyRuleValidationResult[] | null>(
      null
    );

    const handleUpdate = (
      wfIdx: number,
      ruleIdx: number,
      field: 'Expression' | 'OutputExpression' | 'ErrorMessage' | 'SuccessEvent',
      value: string
    ) => {
      const next = structuredClone(workflows);
      const rule = next[wfIdx].Rules[ruleIdx];
      if (field === 'OutputExpression') {
        rule.Actions = rule.Actions ?? {};
        rule.Actions.OnSuccess = rule.Actions.OnSuccess ?? { Name: 'OutputExpression', Context: {} };
        rule.Actions.OnSuccess.Context = rule.Actions.OnSuccess.Context ?? {};
        rule.Actions.OnSuccess.Context.Expression = value;
      } else {
        rule[field] = value;
      }
      setWorkflows(next);
    };

    return (
      <PolicyRuleBuilder
        workflows={workflows}
        schemas={sampleSchemas}
        validationResults={validationResults}
        onUpdateRuleField={handleUpdate}
        onAddRule={(wfName, rule) => {
          const next = structuredClone(workflows);
          const wf = next.find((w) => w.WorkflowName === wfName);
          if (wf) wf.Rules.push(rule);
          else next.push({ WorkflowName: wfName, Rules: [rule] });
          setWorkflows(next);
          setValidationResults(null);
        }}
        onDeleteRule={(wfIdx, ruleIdx) => {
          const next = structuredClone(workflows);
          next[wfIdx].Rules.splice(ruleIdx, 1);
          setWorkflows(next);
          setValidationResults(null);
        }}
        onToggleRuleEnabled={(wfIdx, ruleIdx, enabled) => {
          const next = structuredClone(workflows);
          next[wfIdx].Rules[ruleIdx].Enabled = enabled;
          setWorkflows(next);
          setValidationResults(null);
        }}
        onValidateAll={() =>
          setValidationResults([
            {
              workflowName: 'PayrollDeductions',
              ruleName: 'IncomeTaxRate',
              isValid: true,
              conditionMatched: true,
              sampleOutput: '18',
            },
          ])
        }
        onResetDefaults={() => {
          setWorkflows(initialWorkflows);
          setValidationResults(null);
        }}
      />
    );
  },
};

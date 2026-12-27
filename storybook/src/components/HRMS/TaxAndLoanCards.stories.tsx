import type { Meta, StoryObj } from '@storybook/react';
import { SalaryLoanCard } from './SalaryLoanCard';
import { TaxDeclarationCard } from './TaxDeclarationCard';

const meta: Meta<typeof TaxDeclarationCard> = {
  title: 'HRMS/TaxAndLoanCards',
  component: TaxDeclarationCard,
  parameters: {
    docs: {
      description: {
        component:
          'Statutory tax declaration investment-proof verification card and salary loan EMI repayment card.',
      },
    },
  },
};

export default meta;
type Story = StoryObj<typeof TaxDeclarationCard>;

export const TaxProofSubmission: Story = {
  args: {
    employeeName: 'Aarav Mehta',
    employeeCode: 'EMP-1001',
    departmentName: 'Engineering',
    fiscalYear: 2026,
    taxRegime: 'Old Regime (Exemptions)',
    section80CAmount: 1800,
    hraRentAnnual: 4200,
    medicalInsuranceAmount: 650,
    npsAndOtherAmount: 600,
    totalDeclaredExemption: 7250,
    proofReference: 'IT-2026-EMP1001-Bundle.pdf',
    status: 'Submitted',
    onVerify: () => {},
    onReject: () => {},
  },
};

export const ActiveLoanSchedule: StoryObj<typeof SalaryLoanCard> = {
  render: () => (
    <div style={{ maxWidth: 420 }}>
      <SalaryLoanCard
        employeeName="Nadia Khan"
        employeeCode="EMP-1004"
        departmentName="Engineering"
        loanType="Relocation Loan"
        principalAmount={6000}
        tenureMonths={6}
        monthlyEmi={1000}
        remainingBalance={4000}
        paidInstallments={2}
        reason="Relocation assistance for regional office hub transfer."
        status="Active"
      />
    </div>
  ),
};

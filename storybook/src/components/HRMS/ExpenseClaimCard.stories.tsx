import type { Meta, StoryObj } from '@storybook/react-vite';
import { ExpenseClaimCard } from './ExpenseClaimCard';

const meta: Meta<typeof ExpenseClaimCard> = {
  title: 'HRMS & Workflows/ExpenseClaimCard',
  component: ExpenseClaimCard,
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof ExpenseClaimCard>;

export const PendingWithReceipt: Story = {
  render: () => (
    <div style={{ maxWidth: 520 }}>
      <ExpenseClaimCard
        title="Client Onsite Flight & Transit"
        category="Travel"
        amount={642.5}
        expenseDate="2026-12-20"
        merchant="Delta Air Lines"
        notes="Quarterly architecture review trip."
        employeeName="Aarav Mehta"
        employeeMeta="EMP-1001 · Engineering"
        status="Pending"
        hasReceipt
        receiptFileName="delta-receipt.pdf"
        onPreviewReceipt={() => undefined}
        onApprove={() => undefined}
        onReject={() => undefined}
      />
    </div>
  ),
};

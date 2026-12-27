import type { Meta, StoryObj } from '@storybook/react-vite';
import { AssetCard } from './AssetCard';
import { HelpdeskTicketCard } from './HelpdeskTicketCard';
import { BenefitPlanCard } from './BenefitPlanCard';

const meta: Meta<typeof AssetCard> = {
  title: 'HRMS/EnterpriseOperationsCards',
  component: AssetCard,
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof AssetCard>;

export const OperationsShowcase: Story = {
  render: () => (
    <div className="row g-3">
      <div className="col-12 md:col-6 lg:col-4">
        <AssetCard
          assetTag="AST-1042"
          name="MacBook Pro 16 M3"
          category="Laptop"
          serialNumber="C02ZX890MD6R"
          status="Assigned"
          assignedToName="Aarav Mehta"
          assignedToCode="EMP-1001"
          warrantyExpiryDate="2027-08-15"
          onReturn={() => {}}
          onMarkMaintenance={() => {}}
        />
      </div>
      <div className="col-12 md:col-6 lg:col-4">
        <BenefitPlanCard
          code="MED-PPO"
          name="OceanCare Platinum Medical"
          category="Health"
          provider="Aetna Enterprise"
          description="Comprehensive PPO coverage with zero deductible primary care and global urgent support."
          employerMonthlyContribution={650}
          employeeMonthlyContribution={120}
          enrollmentStatus="Active"
          coverageTier="Family"
          enrolledCount={18}
          onEnroll={() => {}}
          onWaive={() => {}}
        />
      </div>
      <div className="col-12 lg:col-4">
        <HelpdeskTicketCard
          ticketNumber="TKT-1008"
          title="Employment Verification Letter for Visa Renewal"
          category="Employment Letter"
          priority="High"
          status="InProgress"
          requesterName="Aarav Mehta"
          description="Need signed compensation & tenure confirmation letter on company letterhead."
          resolutionNote="Draft generated and queued for HR Director signature."
          createdAtLabel="Today"
          onUpdateStatus={() => {}}
        />
      </div>
    </div>
  ),
};

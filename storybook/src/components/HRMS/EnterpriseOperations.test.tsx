import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { AssetCard } from './AssetCard';
import { BenefitPlanCard } from './BenefitPlanCard';
import { CourseEnrollmentCard } from './CourseEnrollmentCard';
import { HelpdeskTicketCard } from './HelpdeskTicketCard';
import { AttendanceRequestCard } from './AttendanceRequestCard';
import { NineBoxGrid } from './NineBoxGrid';
import { OneOnOneAndFeedbackCard } from './OneOnOneAndFeedbackCard';
import { PunchTimelineCard } from './PunchTimelineCard';
import { CandidateEvaluationCard } from './CandidateEvaluationCard';
import { MeritAndPipCard } from './MeritAndPipCard';
import { EntityAndContractorCard } from './EntityAndContractorCard';
import { SocialAndWikiCard } from './SocialAndWikiCard';
import { FlightRiskCard } from './FlightRiskCard';
import { TenantCard } from './TenantCard';
import { SalaryLoanCard } from './SalaryLoanCard';
import { TaxDeclarationCard } from './TaxDeclarationCard';
import { ProjectTimesheetCard } from './ProjectTimesheetCard';
import { ResourceAllocationCard } from './ResourceAllocationCard';
import { ShiftRosterCard } from './ShiftRosterCard';
import { TravelRequestCard } from './TravelRequestCard';

describe('Enterprise HRMS cards', () => {
  it('triggers Assign on available AssetCard', () => {
    const onAssign = vi.fn();
    render(
      <AssetCard
        assetTag="AST-201"
        name="MacBook Pro 14"
        category="Laptop"
        serialNumber="SN-201"
        status="Available"
        onAssign={onAssign}
      />
    );

    expect(screen.getByText('Unassigned inventory')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Assign' }));
    expect(onAssign).toHaveBeenCalledTimes(1);
  });

  it('renders resolution note and update button on HelpdeskTicketCard', () => {
    const onUpdateStatus = vi.fn();
    render(
      <HelpdeskTicketCard
        ticketNumber="TKT-101"
        title="Tax withholding update"
        category="Payroll"
        priority="High"
        status="InProgress"
        requesterName="Aarav Mehta"
        description="Please update W-4 elections."
        resolutionNote="Queued for next pay run."
        createdAtLabel="2026-12-25"
        onUpdateStatus={onUpdateStatus}
      />
    );

    expect(screen.getByText('In Progress')).toBeInTheDocument();
    expect(screen.getByText(/Queued for next pay run\./)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Update Ticket' }));
    expect(onUpdateStatus).toHaveBeenCalledTimes(1);
  });

  it('shows Change Tier and Waive Plan when actively enrolled', () => {
    const onEnroll = vi.fn();
    const onWaive = vi.fn();
    render(
      <BenefitPlanCard
        code="MED-100"
        name="OceanCare PPO"
        category="Health"
        provider="Aetna"
        description="Comprehensive health coverage."
        employerMonthlyContribution={650}
        employeeMonthlyContribution={120}
        enrollmentStatus="Active"
        coverageTier="Family"
        onEnroll={onEnroll}
        onWaive={onWaive}
      />
    );

    expect(screen.getByText('Enrolled · Family')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Change Tier' }));
    fireEvent.click(screen.getByRole('button', { name: 'Waive Plan' }));
    expect(onEnroll).toHaveBeenCalledTimes(1);
    expect(onWaive).toHaveBeenCalledTimes(1);
  });

  it('renders ShiftRosterCard and CourseEnrollmentCard callbacks cleanly', () => {
    const onRequestSwap = vi.fn();
    const onMarkComplete = vi.fn();
    render(
      <>
        <ShiftRosterCard
          employeeName="Ari Vance"
          employeeCode="EMP-801"
          departmentName="Ops"
          shiftType="OnCall"
          shiftDate="2026-12-28"
          startTime="12:00"
          endTime="20:00"
          workLocation="Remote"
          onRequestSwap={onRequestSwap}
        />
        <CourseEnrollmentCard
          code="CMP-SOC2"
          title="Security Compliance"
          category="Security"
          durationHours={2}
          isMandatory
          description="Annual training."
          myStatus="InProgress"
          progressPercent={50}
          onMarkComplete={onMarkComplete}
        />
      </>
    );

    fireEvent.click(screen.getByRole('button', { name: 'Request Shift Swap' }));
    fireEvent.click(screen.getByRole('button', { name: 'Mark Completed' }));
    expect(onRequestSwap).toHaveBeenCalledTimes(1);
    expect(onMarkComplete).toHaveBeenCalledTimes(1);
  });

  it('triggers assign and release actions on ResourceAllocationCard', () => {
    const onAssign = vi.fn();
    const onRelease = vi.fn();
    render(
      <ResourceAllocationCard
        employeeName="Aarav Mehta"
        employeeCode="EMP-1001"
        roleTitle="Staff Frontend Architect"
        departmentName="Engineering"
        allocatedPercent={60}
        availablePercent={40}
        matchPercent={100}
        skills={[{ name: 'React 19', proficiency: 'Expert', isVerified: true }]}
        assignments={[
          {
            id: 'a1',
            projectCode: 'PRJ-101',
            projectName: 'Core Platform',
            roleOnProject: 'Frontend Lead',
            allocationPercent: 60,
            billableType: 'Billable',
          },
        ]}
        onAssignProject={onAssign}
        onReleaseAssignment={onRelease}
      />
    );

    expect(screen.getByText('40% Capacity Free')).toBeInTheDocument();
    expect(screen.getByText('100% Skill Match')).toBeInTheDocument();
    expect(screen.getByText('React 19 · Expert')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Allocate to Project/i }));
    fireEvent.click(screen.getByRole('button', { name: /Release Core Platform/i }));
    expect(onAssign).toHaveBeenCalledTimes(1);
    expect(onRelease).toHaveBeenCalledWith('a1');
  });

  it('triggers approve and reject callbacks on ProjectTimesheetCard', () => {
    const onApprove = vi.fn();
    const onReject = vi.fn();
    render(
      <ProjectTimesheetCard
        employeeName="Nadia Khan"
        employeeCode="EMP-1004"
        projectCode="PRJ-102"
        projectName="FinServe Billing"
        roleOnProject="Backend Lead"
        weekStartDate="2026-12-21"
        billableHours={32}
        internalHours={8}
        hourlyRate={150}
        billableAmount={4800}
        status="Submitted"
        onApprove={onApprove}
        onReject={onReject}
      />
    );

    expect(screen.getByText('80%')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Approve Hours/i }));
    fireEvent.click(screen.getByRole('button', { name: /Return/i }));
    expect(onApprove).toHaveBeenCalledTimes(1);
    expect(onReject).toHaveBeenCalledTimes(1);
  });

  it('triggers approve, decline, and settle callbacks on TravelRequestCard', () => {
    const onApprove = vi.fn();
    const onReject = vi.fn();
    const onSettle = vi.fn();
    const { rerender } = render(
      <TravelRequestCard
        employeeName="Priya Nair"
        employeeCode="EMP-1003"
        departmentName="Design"
        tripTitle="Design Summit"
        destination="London, UK"
        startDate="2027-01-12"
        endDate="2027-01-15"
        travelDays={4}
        currency="GBP"
        perDiemDailyRate={95}
        perDiemTotalLocal={380}
        advanceRequestedLocal={300}
        approvedAdvanceUsd={0}
        estimatedTotalUsd={860}
        status="Pending"
        onApprove={onApprove}
        onReject={onReject}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /Approve & Issue/i }));
    fireEvent.click(screen.getByRole('button', { name: /Decline/i }));
    expect(onApprove).toHaveBeenCalledTimes(1);
    expect(onReject).toHaveBeenCalledTimes(1);

    rerender(
      <TravelRequestCard
        employeeName="Priya Nair"
        employeeCode="EMP-1003"
        departmentName="Design"
        tripTitle="Design Summit"
        destination="London, UK"
        startDate="2027-01-12"
        endDate="2027-01-15"
        travelDays={4}
        currency="GBP"
        perDiemDailyRate={95}
        perDiemTotalLocal={380}
        advanceRequestedLocal={300}
        approvedAdvanceUsd={381}
        estimatedTotalUsd={860}
        status="Approved"
        onSettle={onSettle}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /Mark Settled/i }));
    expect(onSettle).toHaveBeenCalledTimes(1);
  });

  it('renders NineBoxGrid talent buckets and selection handler', () => {
    const onSelect = vi.fn();
    render(
      <NineBoxGrid
        onSelectTalent={onSelect}
        items={[
          {
            id: 's1',
            employeeId: 'e1',
            employeeName: 'Aarav Mehta',
            employeeCode: 'EMP-1001',
            currentRole: 'Staff Architect',
            targetRoleTitle: 'VP Engineering',
            departmentName: 'Engineering',
            performanceTier: 3,
            potentialTier: 3,
            readinessHorizon: 'Ready Now',
            retentionRisk: 'Low',
            backupEmployeeName: 'Kenji Sato',
          },
        ]}
      />
    );

    expect(screen.getByText('Consistent Star')).toBeInTheDocument();
    expect(screen.getByText('1 Ready Now')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Aarav Mehta/i }));
    expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ id: 's1' }));
  });

  it('triggers approval and decline callbacks on AttendanceRequestCard', () => {
    const onApprove = vi.fn();
    const onReject = vi.fn();
    render(
      <AttendanceRequestCard
        kind="CompOff"
        employeeName="Kenji Sato"
        employeeCode="EMP-1002"
        departmentName="Engineering"
        workDate="2026-12-25"
        requestLabel="Comp-Off Credit (+1 Day)"
        timeWindowOrHours="8.5 hrs Holiday Coverage"
        locationLabel="HQ Office"
        geoVerified
        reason="Holiday release deployment"
        status="Pending"
        onApprove={onApprove}
        onReject={onReject}
      />
    );

    expect(screen.getByText('Verified Check-In')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Approve Credit/i }));
    fireEvent.click(screen.getByRole('button', { name: /Decline/i }));
    expect(onApprove).toHaveBeenCalledTimes(1);
    expect(onReject).toHaveBeenCalledTimes(1);
  });

  it('triggers verify/approve callbacks on TaxDeclarationCard and SalaryLoanCard', () => {
    const onVerify = vi.fn();
    const onApproveLoan = vi.fn();
    render(
      <>
        <TaxDeclarationCard
          employeeName="Aarav Mehta"
          employeeCode="EMP-1001"
          departmentName="Engineering"
          fiscalYear={2026}
          taxRegime="Old Regime (Exemptions)"
          section80CAmount={1800}
          hraRentAnnual={4000}
          medicalInsuranceAmount={500}
          npsAndOtherAmount={500}
          totalDeclaredExemption={6800}
          status="Submitted"
          onVerify={onVerify}
        />
        <SalaryLoanCard
          employeeName="Nadia Khan"
          employeeCode="EMP-1004"
          departmentName="Engineering"
          loanType="Salary Advance"
          principalAmount={3000}
          tenureMonths={3}
          monthlyEmi={1000}
          remainingBalance={3000}
          paidInstallments={0}
          reason="Emergency advance"
          status="Pending"
          onApprove={onApproveLoan}
        />
      </>
    );

    fireEvent.click(screen.getByRole('button', { name: /Verify Proofs/i }));
    fireEvent.click(screen.getByRole('button', { name: /Approve & Start EMI/i }));
    expect(onVerify).toHaveBeenCalledTimes(1);
    expect(onApproveLoan).toHaveBeenCalledTimes(1);
  });

  it('triggers Mark Completed on OneOnOneAndFeedbackCard', () => {
    const onComplete = vi.fn();
    render(
      <OneOnOneAndFeedbackCard
        kind="OneOnOne"
        primaryName="Aarav Mehta"
        secondaryName="Kenji Sato"
        badgeText="1:1"
        dateOrCycle="2026-12-29"
        rating={4}
        headline="Architecture growth sync"
        details="Next: review Q1 roadmap."
        status="Scheduled"
        onComplete={onComplete}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /Mark Completed/i }));
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it('renders PunchTimelineCard geofence status and punch items', () => {
    render(
      <PunchTimelineCard
        employeeName="Aarav Mehta"
        employeeCode="EMP-1001"
        departmentName="Engineering"
        workDate="2026-12-27"
        punches={[
          {
            id: 'p1',
            punchType: 'IN',
            punchTimeUtc: '2026-12-27T09:00:00Z',
            geoZoneName: 'NYC HQ Campus',
            isWithinGeofence: true,
            source: 'MobileGeo',
          },
        ]}
      />
    );

    expect(screen.getByText('In Geo-Zone')).toBeInTheDocument();
    expect(screen.getByText('NYC HQ Campus')).toBeInTheDocument();
  });

  it('triggers offer e-acceptance and BGV clear actions on CandidateEvaluationCard', () => {
    const onAcceptOffer = vi.fn();
    const onClearBgvCheck = vi.fn();
    render(
      <CandidateEvaluationCard
        candidateName="Claire Dubois"
        roleTitle="Staff Product Designer"
        departmentName="Design"
        stage="Offer"
        offer={{
          id: 'off-1',
          annualCtc: 160000,
          baseSalary: 140000,
          variablePay: 12000,
          signingBonus: 8000,
          proposedJoiningDate: '2027-01-18',
          status: 'Sent',
          preBoardingProgressPercent: 50,
        }}
        bgvChecks={[
          {
            id: 'bgv-1',
            checkType: 'Identity Verification',
            vendorName: 'Checkr',
            status: 'InProgress',
          },
        ]}
        onAcceptOffer={onAcceptOffer}
        onClearBgvCheck={onClearBgvCheck}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /Record E-Acceptance/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
    expect(onAcceptOffer).toHaveBeenCalledWith('off-1');
    expect(onClearBgvCheck).toHaveBeenCalledWith('bgv-1');
  });

  it('triggers primary action on MeritAndPipCard', () => {
    const onApply = vi.fn();
    render(
      <MeritAndPipCard
        kind="MeritNomination"
        employeeName="Aarav Mehta"
        employeeCode="EMP-1001"
        departmentName="Engineering"
        roleTitle="Staff Architect"
        cycleOrTimelineLabel="FY 2026 Merit"
        status="Nominated"
        summaryMetricLabel="+8% Base"
        details="Consistent delivery"
        primaryActionLabel="Apply Merit"
        onPrimaryAction={onApply}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /Apply Merit/i }));
    expect(onApply).toHaveBeenCalledTimes(1);
  });

  it('triggers contract actions on EntityAndContractorCard', () => {
    const onExtend = vi.fn();
    render(
      <EntityAndContractorCard
        kind="Contractor"
        title="Devon Mercer"
        code="CTR-201"
        subtitle="Security Architect · CyberGuild"
        status="Active"
        badgeLabel="Contractor"
        effectiveDateOrTerm="2026-07-01 -> 2027-06-30"
        metricLabel="$145 / Hourly"
        details="Engineering security hardening"
        primaryActionLabel="Extend 90 Days"
        onPrimaryAction={onExtend}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /Extend 90 Days/i }));
    expect(onExtend).toHaveBeenCalledTimes(1);
  });

  it('triggers reactions, helpful votes, and e-sign on SocialAndWikiCard', () => {
    const onCelebrate = vi.fn();
    const onMarkHelpful = vi.fn();
    const onSign = vi.fn();
    render(
      <>
        <SocialAndWikiCard
          kind="SocialPost"
          title="3 Year Anniversary"
          category="Milestone"
          authorOrMeta="Engineering"
          timestampLabel="Today"
          body="Congrats!"
          celebrateCount={4}
          onCelebrate={onCelebrate}
        />
        <SocialAndWikiCard
          kind="WikiArticle"
          title="Leave Carry-Forward Policy"
          category="Leave"
          authorOrMeta="HR Ops"
          timestampLabel="Updated"
          body="Up to 10 days carry forward."
          helpfulCount={7}
          onMarkHelpful={onMarkHelpful}
        />
        <SocialAndWikiCard
          kind="ESignPacket"
          title="NDA Renewal"
          category="Compliance"
          authorOrMeta="Aarav Mehta"
          timestampLabel="Pending"
          status="Pending Signature"
          body="Please sign."
          primaryActionLabel="E-Sign Document"
          onPrimaryAction={onSign}
        />
      </>
    );

    fireEvent.click(screen.getByRole('button', { name: /Celebrate/i }));
    fireEvent.click(screen.getByRole('button', { name: /Helpful/i }));
    fireEvent.click(screen.getByRole('button', { name: /E-Sign Document/i }));
    expect(onCelebrate).toHaveBeenCalledTimes(1);
    expect(onMarkHelpful).toHaveBeenCalledTimes(1);
    expect(onSign).toHaveBeenCalledTimes(1);
  });

  it('triggers stay interview and retention callbacks on FlightRiskCard', () => {
    const onStay = vi.fn();
    const onPlan = vi.fn();
    render(
      <FlightRiskCard
        employeeName="Kenji Sato"
        employeeCode="EMP-0102"
        roleTitle="Director"
        departmentName="Engineering"
        tenureMonths={26}
        riskScore={78}
        riskTier="Critical"
        primaryDriver="Compensation Lag"
        riskFactors={[
          { factor: 'Pay Lag', impactPoints: 26, detail: '16m since last raise' },
        ]}
        recommendedAction="Schedule stay interview."
        onScheduleStayInterview={onStay}
        onLogRetentionPlan={onPlan}
      />
    );

    expect(screen.getByText('Critical (78%)')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Schedule Stay Interview/i }));
    fireEvent.click(screen.getByRole('button', { name: /Custom Retention Plan/i }));
    expect(onStay).toHaveBeenCalledTimes(1);
    expect(onPlan).toHaveBeenCalledTimes(1);
  });

  it('triggers workspace entry and status toggle on TenantCard', () => {
    const onEnter = vi.fn();
    const onToggle = vi.fn();
    render(
      <TenantCard
        name="Apex Dynamics"
        slug="apex"
        primaryDomain="apexdynamics.io"
        planTier="Enterprise"
        status="Active"
        activeEmployees={45}
        maxEmployees={100}
        userCount={12}
        superAdminEmail="alex@apexdynamics.io"
        enabledModules={['Core HR', 'Payroll']}
        onEnterWorkspace={onEnter}
        onToggleStatus={onToggle}
      />
    );

    expect(screen.getByText('Apex Dynamics')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Enter Workspace/i }));
    fireEvent.click(screen.getByRole('button', { name: /Suspend/i }));
    expect(onEnter).toHaveBeenCalledTimes(1);
    expect(onToggle).toHaveBeenCalledTimes(1);
  });
});

import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';

export interface DepartmentDto {
  id: string;
  name: string;
  code: string;
  description?: string | null;
  activeEmployees: number;
}

export interface EmployeeDto {
  id: string;
  employeeCode: string;
  firstName: string;
  middleName?: string | null;
  lastName: string;
  fullName: string;
  email: string;
  role: string;
  location: string;
  baseSalary: number;
  hireDate: string;
  attendanceStatus: 'Present' | 'Remote' | 'OnLeave' | 'HalfDay' | 'Onboarding';
  isActive: boolean;
  departmentName: string;
  managerId?: string | null;
  managerName?: string | null;
  annualLeaveBalance: number;
  sickLeaveBalance: number;
  avatarUrl?: string | null;
}

export interface PagedEmployeesDto {
  items: EmployeeDto[];
  totalCount: number;
  page: number;
  pageSize: number;
}

export interface OrgNodeDto {
  id: string;
  employeeCode: string;
  name: string;
  role: string;
  department: string;
  location: string;
  email: string;
  status: string;
  managerId?: string | null;
  avatarUrl?: string | null;
  children: OrgNodeDto[];
}

export interface LeaveRequestDto {
  id: string;
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  departmentName: string;
  leaveType: string;
  startDate: string;
  endDate: string;
  daysCount: number;
  reason?: string | null;
  status: 'Pending' | 'Approved' | 'Rejected' | 'Cancelled';
  reviewerName?: string | null;
  decisionNote?: string | null;
  createdAtUtc: string;
}

export interface DashboardSummaryDto {
  activeEmployees: number;
  pendingLeaveRequests: number;
  monthlyPayrollTotal: number;
  byDepartment: Array<{ department: string; headcount: number }>;
  byAttendanceStatus: Array<{ status: string; count: number }>;
  byLocation: Array<{ location: string; headcount: number }>;
}

export interface PayrollTrendPointDto {
  year: number;
  month: number;
  periodLabel: string;
  grossPay: number;
  overtimePay: number;
  netPay: number;
}

export interface DepartmentAttendanceHeatRowDto {
  department: string;
  activeHeadcount: number;
  presentCount: number;
  remoteCount: number;
  onLeaveCount: number;
  avgWeeklyHours: number;
}

export interface HiringFunnelStageDto {
  stage: string;
  count: number;
}

export interface ExecutiveAnalyticsDto {
  averageBaseSalary: number;
  averageTenureMonths: number;
  inactiveEmployees: number;
  openAssetsAssigned: number;
  openTicketsCount: number;
  payrollTrend: PayrollTrendPointDto[];
  departmentHeatmap: DepartmentAttendanceHeatRowDto[];
  hiringFunnel: HiringFunnelStageDto[];
  headcountSparkline: number[];
}

export interface OffboardingImpactItemDto {
  employeeId: string;
  fullName: string;
  assignedAssetsCount: number;
  pendingTasksCount: number;
  pendingLeavesCount: number;
  pendingExpensesCount: number;
}

export interface PayrollPeriodDto {
  year: number;
  month: number;
}

export interface RuleEvaluationTraceDto {
  workflowName: string;
  ruleName: string;
  expression: string;
  outputExpression?: string | null;
  isSuccess: boolean;
  output?: string | null;
  message?: string | null;
}

export interface RuleVariableDto {
  name: string;
  type: string;
  description: string;
  example: string;
}

export interface WorkflowVariableSchemaDto {
  workflowName: string;
  displayTitle: string;
  hookedAction: string;
  description: string;
  variables: RuleVariableDto[];
}

export interface RuleValidationResultDto {
  workflowName: string;
  ruleName: string;
  isValid: boolean;
  conditionMatched: boolean;
  sampleOutput?: string | null;
  errorMessage?: string | null;
}

export interface WorkspaceContextDto {
  policyId: string;
  organizationName: string;
  fiscalYearLabel: string;
  annualLeaveQuota: number;
  sickLeaveQuota: number;
  incomeTaxRatePercent: number;
  benefitRatePercent: number;
  rulesWorkflowJson: string;
  operatorEmployeeId?: string | null;
  operatorName: string;
  operatorRole: string;
  operatorEmail?: string | null;
  availablePayrollPeriods: PayrollPeriodDto[];
  activeRulesPreview: RuleEvaluationTraceDto[];
  workflowSchemas: WorkflowVariableSchemaDto[];
}

export interface OnboardingTaskDto {
  id: string;
  employeeId: string;
  title: string;
  category: string;
  sortOrder: number;
  isCompleted: boolean;
  completedAtUtc?: string | null;
}

export interface EmployeeTimelineEventDto {
  id: string;
  title: string;
  description: string;
  timestamp: string;
  tone: 'primary' | 'secondary' | 'info' | 'success' | 'warning' | 'danger';
}

export interface PermissionDefinitionDto {
  code: string;
  label: string;
  module: string;
  description: string;
}

export interface RoleDto {
  id: string;
  name: string;
  code: string;
  description?: string | null;
  isSystem: boolean;
  assignedUsers: number;
  permissions: string[];
}

export interface UserAccountDto {
  id: string;
  username: string;
  email: string;
  displayName: string;
  isActive: boolean;
  lastLoginAtUtc?: string | null;
  roleId: string;
  roleName: string;
  roleCode: string;
  employeeId?: string | null;
  employeeCode?: string | null;
  employeeFullName?: string | null;
  avatarUrl?: string | null;
}

export interface AuthUserDto {
  id: string;
  tenantId?: string;
  tenantSlug?: string;
  tenantName?: string;
  tenantStatus?: string;
  isPlatformAdmin?: boolean;
  username: string;
  email: string;
  displayName: string;
  isActive: boolean;
  twoFactorEnabled?: boolean;
  sessionVersion?: number;
  lastLoginAtUtc?: string | null;
  roleId: string;
  roleName: string;
  roleCode: string;
  permissions: string[];
  enabledModules?: string[];
  employeeId?: string | null;
  employeeCode?: string | null;
  employeeFullName?: string | null;
  jobTitle?: string | null;
  departmentName?: string | null;
  location?: string | null;
  avatarUrl?: string | null;
}

export interface LoginResultDto {
  accessToken: string;
  expiresAtUtc?: string | null;
  user?: AuthUserDto | null;
  requiresTwoFactor?: boolean;
  challengeHint?: string | null;
  sessionId?: string | null;
}

export interface TwoFactorSetupDto {
  secret: string;
  otpAuthUri: string;
}

export interface UserSessionDto {
  id: string;
  deviceLabel: string;
  ipAddress: string;
  createdAtUtc: string;
  lastSeenAtUtc: string;
  expiresAtUtc: string;
  isRevoked: boolean;
}

export interface PayrollRecordDto {
  id: string;
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  departmentName: string;
  year: number;
  month: number;
  grossPay: number;
  overtimePay: number;
  reimbursementPay: number;
  allowancesPay: number;
  taxDeduction: number;
  benefitDeduction: number;
  loanDeduction?: number;
  netPay: number;
  isDisbursed: boolean;
  payDate: string;
}

export interface TaxDeclarationDto {
  id: string;
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  departmentName: string;
  fiscalYear: number;
  taxRegime: string;
  section80CAmount: number;
  hraRentAnnual: number;
  medicalInsuranceAmount: number;
  npsAndOtherAmount: number;
  totalDeclaredExemption: number;
  proofReference: string;
  status: string;
  reviewerNotes: string;
  createdAtUtc: string;
}

export interface SalaryLoanDto {
  id: string;
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  departmentName: string;
  loanType: string;
  principalAmount: number;
  tenureMonths: number;
  monthlyEmi: number;
  remainingBalance: number;
  paidInstallments: number;
  reason: string;
  status: string;
  disbursedDate?: string | null;
  reviewerNotes: string;
  createdAtUtc: string;
}

export interface FinalSettlementDto {
  id: string;
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  departmentName: string;
  lastWorkingDate: string;
  reason: string;
  proRatedSalary: number;
  encashedLeaveDays: number;
  leaveEncashmentAmount: number;
  bonusOrGratuity: number;
  pendingLoanRecovery: number;
  noticePeriodRecovery: number;
  netSettlementAmount: number;
  status: string;
  notes: string;
  createdAtUtc: string;
}

export interface AttendanceLogDto {
  id: string;
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  departmentName: string;
  workDate: string;
  checkInUtc: string;
  checkOutUtc?: string | null;
  totalHours: number;
  overtimeHours: number;
  workMode: string;
  notes?: string | null;
  locationLabel?: string;
  clientIp?: string;
  geoVerified?: boolean;
}

export interface AttendanceRegularizationDto {
  id: string;
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  departmentName: string;
  workDate: string;
  requestType: string;
  requestedCheckIn: string;
  requestedCheckOut: string;
  requestedHours: number;
  locationLabel: string;
  reason: string;
  status: string;
  reviewerNotes: string;
  createdAtUtc: string;
}

export interface CompOffCreditDto {
  id: string;
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  departmentName: string;
  workedDate: string;
  hoursWorked: number;
  daysCredited: number;
  reason: string;
  status: string;
  expiresOn: string;
  reviewerNotes: string;
  createdAtUtc: string;
}

export interface CompanyHolidayDto {
  id: string;
  name: string;
  holidayDate: string;
  region: string;
  isOptional: boolean;
}

export type DocumentVerificationStatus = 'Pending' | 'Verified' | 'Rejected';

export interface EmployeeDocumentDto {
  id: string;
  employeeId: string;
  title: string;
  category: string;
  fileName: string;
  contentType: string;
  sizeBytes: number;
  status: DocumentVerificationStatus;
  expiresOn?: string | null;
  notes?: string | null;
  uploadedBy: string;
  reviewedBy?: string | null;
  reviewedAtUtc?: string | null;
  rejectionReason?: string | null;
  createdAtUtc: string;
}

export interface EmployeeDocumentVaultItemDto extends EmployeeDocumentDto {
  employeeCode: string;
  employeeFullName: string;
  employeeRole: string;
  departmentId: string;
  departmentName: string;
}

export interface SalaryRevisionDto {
  id: string;
  employeeId: string;
  previousSalary: number;
  newSalary: number;
  effectiveDate: string;
  reason: string;
  changedBy: string;
  createdAtUtc: string;
}

export interface AuditLogDto {
  id: string;
  actorUserId?: string | null;
  actorName: string;
  actorRole: string;
  category: string;
  action: string;
  targetType: string;
  targetId?: string | null;
  targetLabel?: string | null;
  summary: string;
  severity: 'Info' | 'Warning' | 'Critical' | string;
  beforeJson?: string | null;
  afterJson?: string | null;
  createdAtUtc: string;
}

export interface WorkspaceNotificationDto {
  id: string;
  recipientUserId: string;
  title: string;
  message: string;
  category: string;
  severity: 'Info' | 'Warning' | 'Critical' | string;
  targetSection?: string | null;
  targetEntityId?: string | null;
  isRead: boolean;
  readAtUtc?: string | null;
  createdAtUtc: string;
}

export interface NotificationFeedResponseDto {
  items: WorkspaceNotificationDto[];
  unreadCount: number;
}

export interface ComplianceSweepResultDto {
  alertsGenerated: number;
  documentsChecked: number;
  leaveRequestsChecked: number;
  onboardingChecked: number;
  executedAtUtc: string;
}

export interface ExpenseClaimDto {
  id: string;
  employeeId: string;
  employeeCode: string;
  employeeFullName: string;
  departmentName: string;
  title: string;
  category: string;
  amount: number;
  currency: string;
  expenseDate: string;
  merchant?: string | null;
  notes?: string | null;
  hasReceipt: boolean;
  receiptFileName?: string | null;
  receiptContentType?: string | null;
  status: 'Pending' | 'Approved' | 'Rejected' | 'Reimbursed';
  reviewedBy?: string | null;
  reviewedAtUtc?: string | null;
  decisionNote?: string | null;
  reimbursedPayrollRecordId?: string | null;
  createdAtUtc: string;
}

export interface JobRequisitionDto {
  id: string;
  title: string;
  departmentId: string;
  departmentName: string;
  location: string;
  employmentType: string;
  openings: number;
  targetSalaryMin: number;
  targetSalaryMax: number;
  status: 'Open' | 'Paused' | 'Closed';
  description?: string | null;
  candidateCount: number;
  createdAtUtc: string;
}

export interface CandidateDto {
  id: string;
  jobRequisitionId: string;
  requisitionTitle: string;
  departmentId: string;
  departmentName: string;
  firstName: string;
  middleName?: string | null;
  lastName: string;
  fullName: string;
  email: string;
  phone?: string | null;
  stage: 'Applied' | 'Screening' | 'Interview' | 'Offer' | 'Hired' | 'Declined';
  rating: number;
  notes?: string | null;
  hasResume: boolean;
  resumeFileName?: string | null;
  resumeContentType?: string | null;
  convertedEmployeeId?: string | null;
  createdAtUtc: string;
}

export interface PerformanceGoalDto {
  id: string;
  employeeId: string;
  employeeCode: string;
  employeeFullName: string;
  departmentName: string;
  title: string;
  cycleLabel: string;
  metricTarget: string;
  progressPercent: number;
  status: 'OnTrack' | 'AtRisk' | 'Completed';
  ownerNote?: string | null;
  createdAtUtc: string;
}

export interface PerformanceReviewDto {
  id: string;
  employeeId: string;
  employeeCode: string;
  employeeFullName: string;
  employeeRole: string;
  departmentName: string;
  currentBaseSalary: number;
  reviewerEmployeeId?: string | null;
  reviewerName?: string | null;
  cycleLabel: string;
  selfRating?: number | null;
  managerRating?: number | null;
  selfSummary?: string | null;
  managerFeedback?: string | null;
  status: 'Draft' | 'SelfSubmitted' | 'Completed';
  proposedSalaryIncreasePercent?: number | null;
  submittedAtUtc?: string | null;
  completedAtUtc?: string | null;
  createdAtUtc: string;
}

export interface BulkImportRowErrorDto {
  rowNumber: number;
  identifier: string;
  errorMessage: string;
}

export interface BulkEmployeeImportResultDto {
  dryRun: boolean;
  totalRows: number;
  validRows: number;
  importedCount: number;
  errors: BulkImportRowErrorDto[];
}

export interface SystemHealthCheckItem {
  name: string;
  status: string;
  detail: string;
}

export interface SystemHealthDto {
  status: string;
  checkedAtUtc: string;
  checks: SystemHealthCheckItem[];
}

export interface LifecycleTaskDto {
  id: string;
  employeeId: string;
  employeeName: string;
  employeeCode: string;
  departmentName: string;
  title: string;
  category: string;
  sortOrder: number;
  isCompleted: boolean;
  completedAtUtc?: string | null;
}

export interface CompanyAssetDto {
  id: string;
  assetTag: string;
  name: string;
  category: string;
  serialNumber: string;
  status: 'Available' | 'Assigned' | 'Maintenance' | 'Retired';
  assignedToEmployeeId?: string | null;
  assignedToName?: string | null;
  assignedToCode?: string | null;
  assignedAtUtc?: string | null;
  purchaseDate: string;
  warrantyExpiryDate?: string | null;
  notes?: string | null;
}

export interface HrTicketDto {
  id: string;
  ticketNumber: string;
  employeeId: string;
  requesterName: string;
  requesterCode: string;
  title: string;
  category: string;
  priority: 'Low' | 'Normal' | 'High' | 'Urgent';
  status: 'Open' | 'InProgress' | 'Resolved' | 'Closed';
  description: string;
  resolutionNote?: string | null;
  resolvedAtUtc?: string | null;
  createdAtUtc: string;
}

export interface CompanyAnnouncementDto {
  id: string;
  title: string;
  body: string;
  category: string;
  isPinned: boolean;
  publishedByName: string;
  publishedAtUtc: string;
}

export interface BenefitPlanDto {
  id: string;
  code: string;
  name: string;
  category: string;
  provider: string;
  description: string;
  employerMonthlyContribution: number;
  employeeMonthlyContribution: number;
  isActive: boolean;
  enrolledCount: number;
}

export interface BenefitEnrollmentDto {
  id: string;
  employeeId: string;
  employeeName: string;
  employeeCode: string;
  benefitPlanId: string;
  planCode: string;
  planName: string;
  planCategory: string;
  coverageTier: 'Employee' | 'EmployeeAndSpouse' | 'Family';
  status: 'Active' | 'Waived';
  employerMonthlyContribution: number;
  employeeMonthlyContribution: number;
  enrolledAtUtc: string;
}

export interface CompensationTimelineItemDto {
  id: string;
  employeeId: string;
  employeeName: string;
  employeeCode: string;
  departmentName: string;
  previousSalary: number;
  newSalary: number;
  effectiveDate: string;
  reason: string;
  changedBy: string;
}

export interface ShiftAssignmentDto {
  id: string;
  employeeId: string;
  employeeName: string;
  employeeCode: string;
  departmentName: string;
  shiftDate: string;
  shiftType: string;
  startTime: string;
  endTime: string;
  workLocation: string;
  notes?: string | null;
}

export interface ShiftSwapRequestDto {
  id: string;
  shiftAssignmentId: string;
  shiftDate: string;
  shiftType: string;
  requestedByEmployeeId: string;
  requestedByName: string;
  targetEmployeeId: string;
  targetEmployeeName: string;
  reason: string;
  status: 'Pending' | 'Approved' | 'Rejected';
  decisionNote?: string | null;
}

export interface TrainingCourseDto {
  id: string;
  code: string;
  title: string;
  category: string;
  description: string;
  durationHours: number;
  isMandatory: boolean;
  validityMonths?: number | null;
  enrolledCount: number;
}

export interface TrainingEnrollmentDto {
  id: string;
  courseId: string;
  courseCode: string;
  courseTitle: string;
  courseCategory: string;
  isMandatory: boolean;
  employeeId: string;
  employeeName: string;
  employeeCode: string;
  status: 'Assigned' | 'InProgress' | 'Completed';
  progressPercent: number;
  completedAtUtc?: string | null;
  expiresOn?: string | null;
}

export interface PulseSurveySummaryDto {
  id: string;
  title: string;
  question: string;
  isActive: boolean;
  createdByName: string;
  createdAtUtc: string;
  responseCount: number;
  averageScore: number;
  enpsScore: number;
  myScore?: number | null;
}

export interface PeerKudoDto {
  id: string;
  fromEmployeeId: string;
  fromEmployeeName: string;
  toEmployeeId: string;
  toEmployeeName: string;
  toDepartmentName: string;
  badgeCategory: string;
  message: string;
  createdAtUtc: string;
}

export interface DepartmentBudgetOverviewDto {
  budgetId?: string | null;
  departmentId: string;
  departmentCode: string;
  departmentName: string;
  fiscalYear: number;
  headcountCap: number;
  activeHeadcount: number;
  openRequisitions: number;
  annualCompensationBudget: number;
  committedAnnualPayroll: number;
  fiscalYearActualPayroll: number;
  varianceAmount: number;
  utilizationPercent: number;
  statusFlag: 'Over Budget' | 'Near Cap' | 'On Track' | 'Unallocated';
  notes: string;
}

export interface WebhookSubscriptionDto {
  id: string;
  name: string;
  targetUrl: string;
  eventType: string;
  isActive: boolean;
  maskedSecret: string;
  lastTriggeredAtUtc?: string | null;
  deliveryCount: number;
  createdAtUtc: string;
}

export interface WebhookDeliveryLogDto {
  id: string;
  subscriptionId: string;
  subscriptionName: string;
  eventType: string;
  payloadJson: string;
  responseStatusCode?: number | null;
  isSuccess: boolean;
  responseSummary: string;
  deliveredAtUtc: string;
}

export interface ProjectSummaryDto {
  id: string;
  code: string;
  name: string;
  clientName: string;
  departmentId: string;
  departmentName: string;
  leadEmployeeId?: string | null;
  leadEmployeeName?: string | null;
  status: string;
  priority: string;
  startDate: string;
  endDate?: string | null;
  allocatedBudget: number;
  description: string;
  activeMembersCount: number;
  totalAllocatedPercent: number;
}

export interface ProjectAllocationDto {
  id: string;
  projectId: string;
  projectCode: string;
  projectName: string;
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  departmentName: string;
  roleOnProject: string;
  allocationPercent: number;
  billableType: string;
  hourlyRate?: number | null;
  startDate: string;
  endDate?: string | null;
  isActive: boolean;
  notes: string;
}

export interface ResourcePoolMemberDto {
  employeeId: string;
  employeeCode: string;
  fullName: string;
  roleTitle: string;
  departmentName: string;
  departmentCode: string;
  location: string;
  avatarUrl?: string | null;
  allocatedPercent: number;
  availablePercent: number;
  poolStatus: string;
  assignments: ProjectAllocationDto[];
}

export interface ProjectTimeEntryDto {
  id: string;
  projectId: string;
  projectCode: string;
  projectName: string;
  clientName: string;
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  roleOnProject: string;
  weekStartDate: string;
  billableHours: number;
  internalHours: number;
  totalHours: number;
  hourlyRate?: number | null;
  billableAmount: number;
  status: string;
  reviewerNotes: string;
  notes: string;
  createdAtUtc: string;
}

export interface ProjectUtilizationDto {
  projectId: string;
  projectCode: string;
  projectName: string;
  clientName: string;
  allocatedBudget: number;
  billableHours: number;
  internalHours: number;
  approvedBillingAmount: number;
  pendingBillingAmount: number;
  budgetBurnPercent: number;
  utilizationPercent: number;
}

export interface EmployeeSkillDto {
  id: string;
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  departmentName: string;
  roleTitle: string;
  skillName: string;
  category: string;
  proficiencyLevel: number;
  proficiencyLabel: string;
  yearsExperience: number;
  isVerified: boolean;
  verifiedBy: string;
  certificationName: string;
}

export interface BenchSkillMatchDto {
  employeeId: string;
  employeeCode: string;
  fullName: string;
  roleTitle: string;
  departmentName: string;
  location: string;
  allocatedPercent: number;
  availablePercent: number;
  matchPercent: number;
  fitScore: number;
  matchedSkills: string[];
  missingSkills: string[];
  skills: EmployeeSkillDto[];
}

export interface GeoHubFootprintDto {
  id: string;
  name: string;
  countryCode: string;
  countryLabel: string;
  countryShort: string;
  region: 'global' | 'americas' | 'emea' | 'apac' | string;
  longitude: number;
  latitude: number;
  utcOffset: number;
  timezone: string;
  headcount: number;
  remoteCount: number;
  remotePercent: number;
}

export interface CountryFootprintDto {
  countryCode: string;
  countryLabel: string;
  headcount: number;
}

export interface GlobalWorkforceFootprintDto {
  totalActiveEmployees: number;
  hubCount: number;
  countryCount: number;
  recommendedUtcHour: number;
  recommendedOverlapHubs: number;
  countries: CountryFootprintDto[];
  hubs: GeoHubFootprintDto[];
}

export interface TravelCurrencyRateDto {
  currency: string;
  label: string;
  exchangeRateToUsd: number;
  standardPerDiemLocal: number;
}

export interface TravelRequestDto {
  id: string;
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  departmentName: string;
  tripTitle: string;
  destination: string;
  startDate: string;
  endDate: string;
  travelDays: number;
  currency: string;
  perDiemDailyRate: number;
  perDiemTotalLocal: number;
  advanceRequestedLocal: number;
  exchangeRateToUsd: number;
  approvedAdvanceUsd: number;
  estimatedTotalUsd: number;
  projectCode: string;
  status: string;
  notes: string;
  reviewerNotes: string;
  createdAtUtc: string;
}

export interface SuccessionPlanDto {
  id: string;
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  currentRole: string;
  departmentName: string;
  targetRoleTitle: string;
  performanceTier: 1 | 2 | 3;
  potentialTier: 1 | 2 | 3;
  readinessHorizon: string;
  retentionRisk: string;
  backupEmployeeId?: string | null;
  backupEmployeeName?: string | null;
  developmentFocus: string;
  boxLabel: string;
}

export interface OneOnOneMeetingDto {
  id: string;
  employeeId: string;
  employeeName: string;
  managerEmployeeId: string;
  managerName: string;
  meetingDate: string;
  agenda: string;
  actionItems: string;
  moodRating: number;
  status: string;
}

export interface Feedback360Dto {
  id: string;
  subjectEmployeeId: string;
  subjectEmployeeName: string;
  reviewerEmployeeId: string;
  reviewerEmployeeName: string;
  relationshipType: string;
  cycleLabel: string;
  rating: number;
  strengths: string;
  growthAreas: string;
  isAnonymous: boolean;
  createdAtUtc: string;
}

export interface ApprovalDelegationDto {
  id: string;
  delegatorEmployeeId: string;
  delegatorName: string;
  delegateEmployeeId: string;
  delegateName: string;
  scope: string;
  startDate: string;
  endDate: string;
  reason: string;
  isActive: boolean;
}

export interface OfficeGeoZoneDto {
  id: string;
  name: string;
  city: string;
  latitude: number;
  longitude: number;
  radiusMeters: number;
  allowedIpPrefix: string;
  isActive: boolean;
}

export interface AttendancePunchDto {
  id: string;
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  departmentName: string;
  workDate: string;
  punchType: string;
  punchTimeUtc: string;
  geoZoneName: string;
  isWithinGeofence: boolean;
  source: string;
}

export interface LeaveRolloverResultDto {
  employeesProcessed: number;
  totalCarriedForwardDays: number;
  totalEncashedDays: number;
  estimatedEncashmentPayout: number;
}

export interface InterviewScorecardDto {
  id: string;
  candidateId: string;
  candidateName: string;
  requisitionTitle: string;
  roundName: string;
  interviewerName: string;
  technicalScore: number;
  communicationScore: number;
  problemSolvingScore: number;
  overallRating: number;
  recommendation: string;
  notes: string;
  evaluatedAtUtc: string;
}

export interface CandidateOfferPackageDto {
  id: string;
  candidateId: string;
  candidateName: string;
  requisitionTitle: string;
  annualCtc: number;
  baseSalary: number;
  variablePay: number;
  signingBonus: number;
  proposedJoiningDate: string;
  status: string;
  preBoardingProgressPercent: number;
  preBoardingNotes: string;
  candidateSignatureName?: string | null;
  candidateComments?: string | null;
  sentAtUtc?: string | null;
  respondedAtUtc?: string | null;
}

export interface CandidateBgvCheckDto {
  id: string;
  candidateId: string;
  candidateName: string;
  requisitionTitle: string;
  checkType: string;
  vendorName: string;
  status: string;
  remarks: string;
  verifiedAtUtc?: string | null;
}

export interface MeritNominationDto {
  id: string;
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  roleTitle: string;
  departmentName: string;
  cycleLabel: string;
  currentSalary: number;
  meritIncreasePercent: number;
  bonusAmount: number;
  proposedNewSalary: number;
  compaRatioPercent: number;
  calibrationRating: number;
  justification: string;
  status: string;
  approvedBy?: string | null;
  appliedAtUtc?: string | null;
}

export interface PipPlanDto {
  id: string;
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  roleTitle: string;
  departmentName: string;
  coachEmployeeId?: string | null;
  coachEmployeeName?: string | null;
  title: string;
  durationDays: number;
  startDate: string;
  targetEndDate: string;
  milestonesSummary: string;
  progressPercent: number;
  outcomeNotes: string;
  status: string;
  completedAtUtc?: string | null;
}

export interface LegalEntityDto {
  id: string;
  code: string;
  name: string;
  country: string;
  currency: string;
  costCenterCode: string;
  taxRegistrationId: string;
  isActive: boolean;
}

export interface EmployeeJobChangeDto {
  id: string;
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  changeType: string;
  previousRole: string;
  newRole: string;
  previousDepartmentName: string;
  newDepartmentName: string;
  previousLocation: string;
  newLocation: string;
  costCenterCode: string;
  effectiveDate: string;
  reason: string;
  changedBy: string;
}

export interface ContingentContractorDto {
  id: string;
  contractorCode: string;
  fullName: string;
  agencyName: string;
  email: string;
  specialtyRole: string;
  departmentId?: string | null;
  departmentName: string;
  hourlyOrDailyRate: number;
  rateUnit: string;
  startDate: string;
  contractEndDate: string;
  status: string;
}

export interface SocialFeedItemDto {
  targetType: string;
  targetKey: string;
  title: string;
  category: string;
  authorOrMeta: string;
  timestampLabel: string;
  body: string;
  celebrateCount: number;
  likeCount: number;
}

export interface HrWikiArticleDto {
  id: string;
  slug: string;
  title: string;
  category: string;
  summary: string;
  contentBody: string;
  authorName: string;
  helpfulVotes: number;
  createdAtUtc: string;
}

export interface DocumentESignPacketDto {
  id: string;
  employeeId: string;
  employeeName: string;
  title: string;
  documentCategory: string;
  signerName: string;
  signerEmail: string;
  status: string;
  signatureText?: string | null;
  notes?: string | null;
  signedAtUtc?: string | null;
  createdAtUtc: string;
}

export interface FlightRiskFactorDto {
  factor: string;
  impactPoints: number;
  detail: string;
}

export interface EmployeeFlightRiskDto {
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  roleTitle: string;
  departmentName: string;
  tenureMonths: number;
  riskScore: number;
  riskTier: string;
  primaryDriver: string;
  riskFactors: FlightRiskFactorDto[];
  recommendedAction: string;
  activeInterventionId?: string | null;
  activeInterventionSummary?: string | null;
  activeInterventionStatus?: string | null;
}

export interface DepartmentFlightRiskDto {
  departmentName: string;
  headcount: number;
  highOrCriticalCount: number;
  averageRiskScore: number;
}

export interface FlightRiskReportDto {
  totalEvaluated: number;
  criticalCount: number;
  highCount: number;
  moderateCount: number;
  lowCount: number;
  activeInterventionsCount: number;
  predictedTurnoverRatePercent: number;
  byDepartment: DepartmentFlightRiskDto[];
  employees: EmployeeFlightRiskDto[];
}

export interface TenantDiscoveryDto {
  tenantId?: string | null;
  slug: string;
  name: string;
  isPlatform: boolean;
  status: string;
}

export interface PlatformTenantDto {
  id: string;
  slug: string;
  name: string;
  primaryDomain?: string | null;
  planTier: string;
  maxEmployees: number;
  status: string;
  enabledModules: string[];
  activeEmployees: number;
  userCount: number;
  superAdminEmail?: string | null;
  createdAtUtc: string;
}

export function getApiErrorMessage(err: unknown, fallback = 'Request failed'): string {
  if (err && typeof err === 'object' && 'data' in err) {
    const data = (err as { data?: { detail?: string; title?: string } }).data;
    if (data?.detail) return data.detail;
    if (data?.title) return data.title;
  }
  if (err instanceof Error) return err.message;
  return fallback;
}

export const hrmsApi = createApi({
  reducerPath: 'hrmsApi',
  baseQuery: fetchBaseQuery({
    baseUrl: '/',
    prepareHeaders: (headers, { getState }) => {
      const token = (getState() as { auth?: { accessToken?: string | null } }).auth?.accessToken;
      if (token) {
        headers.set('Authorization', `Bearer ${token}`);
      }
      return headers;
    },
  }),
  tagTypes: [
    'AuthMe',
    'Workspace',
    'Dashboard',
    'Departments',
    'Employees',
    'OrgHierarchy',
    'Onboarding',
    'Timeline',
    'LeaveRequests',
    'Delegations',
    'Coaching',
    'Payroll',
    'TaxDeclarations',
    'SalaryLoans',
    'FinalSettlements',
    'Attendance',
    'Regularizations',
    'CompOffs',
    'Holidays',
    'Documents',
    'Compensation',
    'Roles',
    'Users',
    'AuditLogs',
    'Notifications',
    'Expenses',
    'Recruitment',
    'Performance',
    'Lifecycle',
    'Assets',
    'Helpdesk',
    'Benefits',
    'Shifts',
    'Training',
    'Engagement',
    'Budgets',
    'Webhooks',
    'Projects',
    'Skills',
    'Travel',
    'Succession',
    'PlatformTenants',
  ],
  endpoints: (builder) => ({
    login: builder.mutation<
      LoginResultDto,
      { identifier: string; password: string; rememberMe?: boolean; twoFactorCode?: string; workspaceSlug?: string }
    >({
      query: (body) => ({
        url: 'api/auth/login',
        method: 'POST',
        body,
      }),
    }),
    discoverTenant: builder.mutation<TenantDiscoveryDto, string>({
      query: (input) => ({
        url: 'api/auth/discover-tenant',
        method: 'POST',
        body: { input },
      }),
    }),
    beginTwoFactorSetup: builder.mutation<TwoFactorSetupDto, void>({
      query: () => ({
        url: 'api/auth/2fa/setup',
        method: 'POST',
      }),
    }),
    verifyTwoFactorSetup: builder.mutation<{ recoveryCodes: string[] }, { code: string }>({
      query: (body) => ({
        url: 'api/auth/2fa/verify',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['AuthMe', 'AuditLogs'],
    }),
    disableTwoFactor: builder.mutation<void, { password: string }>({
      query: (body) => ({
        url: 'api/auth/2fa/disable',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['AuthMe', 'AuditLogs'],
    }),
    getSessions: builder.query<UserSessionDto[], void>({
      query: () => 'api/auth/sessions',
      providesTags: ['AuthMe'],
    }),
    revokeSession: builder.mutation<void, string>({
      query: (id) => ({
        url: `api/auth/sessions/${id}/revoke`,
        method: 'POST',
      }),
      invalidatesTags: ['AuthMe'],
    }),
    revokeAllSessions: builder.mutation<{ revokedCount: number }, void>({
      query: () => ({
        url: 'api/auth/sessions/revoke-all',
        method: 'POST',
      }),
      invalidatesTags: ['AuthMe', 'AuditLogs'],
    }),
    getCurrentUser: builder.query<AuthUserDto, void>({
      query: () => 'api/auth/me',
      providesTags: ['AuthMe'],
    }),
    logout: builder.mutation<void, void>({
      query: () => ({
        url: 'api/auth/logout',
        method: 'POST',
      }),
    }),
    changePassword: builder.mutation<void, { currentPassword: string; newPassword: string }>({
      query: (body) => ({
        url: 'api/auth/change-password',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['AuditLogs'],
    }),
    getTeamScope: builder.query<{ teamEmployeeIds: string[] }, void>({
      query: () => 'api/auth/team-scope',
      providesTags: ['AuthMe', 'Employees', 'OrgHierarchy'],
    }),
    getWorkspaceContext: builder.query<WorkspaceContextDto, void>({
      query: () => 'api/workspace/context',
      providesTags: ['Workspace'],
    }),
    updateOrganizationPolicy: builder.mutation<
      void,
      {
        organizationName: string;
        fiscalYearLabel: string;
        annualLeaveQuota: number;
        sickLeaveQuota: number;
        incomeTaxRatePercent: number;
        benefitRatePercent: number;
        primaryOperatorEmployeeId?: string | null;
        rulesWorkflowJson?: string | null;
      }
    >({
      query: (body) => ({
        url: 'api/workspace/policy',
        method: 'PUT',
        body,
      }),
      invalidatesTags: ['Workspace'],
    }),
    evaluateWorkspaceRules: builder.mutation<
      RuleEvaluationTraceDto[],
      {
        baseSalary: number;
        departmentCode: string;
        location: string;
        tenureYears: number;
        leaveType: string;
        requestedDays: number;
        rulesWorkflowJson?: string | null;
      }
    >({
      query: (body) => ({
        url: 'api/workspace/policy/evaluate',
        method: 'POST',
        body,
      }),
    }),
    validateWorkspaceRules: builder.mutation<
      RuleValidationResultDto[],
      { rulesWorkflowJson: string }
    >({
      query: (body) => ({
        url: 'api/workspace/policy/validate',
        method: 'POST',
        body,
      }),
    }),
    getDashboard: builder.query<DashboardSummaryDto, void>({
      query: () => 'api/analytics/dashboard',
      providesTags: ['Dashboard'],
    }),
    getExecutiveAnalytics: builder.query<ExecutiveAnalyticsDto, void>({
      query: () => 'api/analytics/executive',
      providesTags: ['Dashboard', 'Payroll', 'Recruitment', 'Assets', 'Helpdesk'],
    }),
    getOffboardingImpact: builder.mutation<OffboardingImpactItemDto[], string[]>({
      query: (employeeIds) => ({
        url: 'api/analytics/offboarding-impact',
        method: 'POST',
        body: { employeeIds },
      }),
    }),
    getDepartments: builder.query<DepartmentDto[], void>({
      query: () => 'api/departments',
      providesTags: ['Departments'],
    }),
    createDepartment: builder.mutation<
      { id: string },
      { name: string; code: string; description?: string | null }
    >({
      query: (body) => ({
        url: 'api/departments',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Departments', 'Dashboard'],
    }),
    updateDepartment: builder.mutation<
      void,
      { id: string; name: string; code: string; description?: string | null }
    >({
      query: ({ id, ...body }) => ({
        url: `api/departments/${id}`,
        method: 'PUT',
        body,
      }),
      invalidatesTags: ['Departments', 'Employees', 'OrgHierarchy', 'Dashboard'],
    }),
    getEmployees: builder.query<
      PagedEmployeesDto,
      { page?: number; pageSize?: number; onlyActive?: boolean } | void
    >({
      query: (args) => {
        const page = args?.page ?? 1;
        const pageSize = args?.pageSize ?? 100;
        const onlyActive = args?.onlyActive ?? true;
        return `api/employees?page=${page}&pageSize=${pageSize}&onlyActive=${onlyActive}`;
      },
      providesTags: ['Employees'],
    }),
    getOrgHierarchy: builder.query<OrgNodeDto[], void>({
      query: () => 'api/employees/org-hierarchy',
      providesTags: ['OrgHierarchy'],
    }),
    getEmployeeOnboarding: builder.query<OnboardingTaskDto[], string>({
      query: (employeeId) => `api/employees/${employeeId}/onboarding`,
      providesTags: (_result, _error, employeeId) => [{ type: 'Onboarding', id: employeeId }],
    }),
    toggleOnboardingTask: builder.mutation<
      { isCompleted: boolean },
      { employeeId: string; taskId: string }
    >({
      query: ({ employeeId, taskId }) => ({
        url: `api/employees/${employeeId}/onboarding/${taskId}/toggle`,
        method: 'POST',
      }),
      invalidatesTags: (_result, _error, { employeeId }) => [
        { type: 'Onboarding', id: employeeId },
        { type: 'Timeline', id: employeeId },
      ],
    }),
    getEmployeeTimeline: builder.query<EmployeeTimelineEventDto[], string>({
      query: (employeeId) => `api/employees/${employeeId}/timeline`,
      providesTags: (_result, _error, employeeId) => [{ type: 'Timeline', id: employeeId }],
    }),
    createEmployee: builder.mutation<
      { id: string },
      {
        employeeCode: string;
        firstName: string;
        middleName?: string | null;
        lastName: string;
        email: string;
        role: string;
        location: string;
        baseSalary: number;
        hireDate: string;
        departmentId: string;
        managerId?: string | null;
        attendanceStatus?: string;
      }
    >({
      query: (body) => ({
        url: 'api/employees',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Employees', 'Departments', 'OrgHierarchy', 'Dashboard'],
    }),
    updateEmployee: builder.mutation<
      void,
      {
        id: string;
        firstName: string;
        middleName?: string | null;
        lastName: string;
        role: string;
        location: string;
        baseSalary: number;
        departmentId: string;
        managerId?: string | null;
        attendanceStatus: string;
      }
    >({
      query: ({ id, ...body }) => ({
        url: `api/employees/${id}`,
        method: 'PUT',
        body,
      }),
      invalidatesTags: ['Employees', 'Departments', 'OrgHierarchy', 'Dashboard', 'Users', 'AuthMe', 'Compensation'],
    }),
    offboardEmployee: builder.mutation<void, string>({
      query: (id) => ({
        url: `api/employees/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Employees', 'Departments', 'OrgHierarchy', 'Dashboard', 'Users', 'AuthMe', 'Compensation'],
    }),
    uploadEmployeeAvatar: builder.mutation<
      { avatarUrl: string },
      { employeeId: string; file: File }
    >({
      query: ({ employeeId, file }) => {
        const body = new FormData();
        body.append('file', file);
        return {
          url: `api/employees/${employeeId}/avatar`,
          method: 'POST',
          body,
        };
      },
      invalidatesTags: ['Employees', 'OrgHierarchy', 'Workspace', 'Users', 'AuthMe'],
    }),
    deleteEmployeeAvatar: builder.mutation<void, string>({
      query: (employeeId) => ({
        url: `api/employees/${employeeId}/avatar`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Employees', 'OrgHierarchy', 'Workspace', 'Users', 'AuthMe'],
    }),
    getLeaveRequests: builder.query<LeaveRequestDto[], void>({
      query: () => 'api/leaverequests',
      providesTags: ['LeaveRequests'],
    }),
    submitLeaveRequest: builder.mutation<
      { id: string },
      {
        employeeId: string;
        leaveType: string;
        startDate: string;
        endDate: string;
        reason?: string;
      }
    >({
      query: (body) => ({
        url: 'api/leaverequests',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['LeaveRequests', 'Dashboard'],
    }),
    decideLeaveRequest: builder.mutation<
      void,
      { id: string; approve: boolean; reviewerName: string; decisionNote?: string }
    >({
      query: ({ id, ...body }) => ({
        url: `api/leaverequests/${id}/decision`,
        method: 'POST',
        body,
      }),
      invalidatesTags: ['LeaveRequests', 'Employees', 'Dashboard', 'Timeline'],
    }),
    getPayrollRecords: builder.query<
      PayrollRecordDto[],
      { year?: number; month?: number; employeeId?: string } | void
    >({
      query: (args) => {
        const params = new URLSearchParams();
        if (args?.year) params.set('year', String(args.year));
        if (args?.month) params.set('month', String(args.month));
        if (args?.employeeId) params.set('employeeId', String(args.employeeId));
        const qs = params.toString();
        return qs ? `api/payroll?${qs}` : 'api/payroll';
      },
      providesTags: ['Payroll'],
    }),
    runMonthlyPayroll: builder.mutation<
      { generated: number },
      { year: number; month: number; markDisbursed?: boolean }
    >({
      query: (body) => ({
        url: 'api/payroll/run',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Payroll', 'Dashboard', 'Workspace', 'Timeline', 'Expenses', 'AuditLogs', 'Notifications'],
    }),
    disbursePayrollRecord: builder.mutation<void, string>({
      query: (id) => ({
        url: `api/payroll/${id}/disburse`,
        method: 'POST',
      }),
      invalidatesTags: ['Payroll', 'Timeline'],
    }),
    getTaxDeclarations: builder.query<TaxDeclarationDto[], { employeeId?: string } | void>({
      query: (params) =>
        params?.employeeId
          ? `api/payroll/tax-declarations?employeeId=${params.employeeId}`
          : 'api/payroll/tax-declarations',
      providesTags: ['TaxDeclarations'],
    }),
    submitTaxDeclaration: builder.mutation<
      { id: string },
      {
        employeeId?: string;
        fiscalYear: number;
        taxRegime: string;
        section80CAmount: number;
        hraRentAnnual: number;
        medicalInsuranceAmount: number;
        npsAndOtherAmount: number;
        proofReference?: string;
      }
    >({
      query: (body) => ({
        url: 'api/payroll/tax-declarations',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['TaxDeclarations'],
    }),
    verifyTaxDeclaration: builder.mutation<
      { id: string; status: string },
      { id: string; approve: boolean; reviewerNotes?: string }
    >({
      query: ({ id, ...body }) => ({
        url: `api/payroll/tax-declarations/${id}/verify`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: ['TaxDeclarations'],
    }),
    getSalaryLoans: builder.query<SalaryLoanDto[], { employeeId?: string } | void>({
      query: (params) =>
        params?.employeeId ? `api/payroll/loans?employeeId=${params.employeeId}` : 'api/payroll/loans',
      providesTags: ['SalaryLoans'],
    }),
    requestSalaryLoan: builder.mutation<
      { id: string },
      {
        employeeId?: string;
        loanType: string;
        principalAmount: number;
        tenureMonths: number;
        reason: string;
      }
    >({
      query: (body) => ({
        url: 'api/payroll/loans',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['SalaryLoans'],
    }),
    decideSalaryLoan: builder.mutation<
      { id: string; status: string },
      { id: string; approve: boolean; reviewerNotes?: string }
    >({
      query: ({ id, ...body }) => ({
        url: `api/payroll/loans/${id}/decision`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: ['SalaryLoans'],
    }),
    getFinalSettlements: builder.query<FinalSettlementDto[], void>({
      query: () => 'api/payroll/fnf',
      providesTags: ['FinalSettlements'],
    }),
    generateFinalSettlement: builder.mutation<
      { id: string },
      {
        employeeId: string;
        lastWorkingDate: string;
        reason: string;
        bonusOrGratuity: number;
        noticePeriodRecovery: number;
        notes?: string;
      }
    >({
      query: (body) => ({
        url: 'api/payroll/fnf',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['FinalSettlements'],
    }),
    updateFinalSettlementStatus: builder.mutation<
      { id: string; status: string },
      { id: string; status: 'Approved' | 'Settled' }
    >({
      query: ({ id, status }) => ({
        url: `api/payroll/fnf/${id}/status`,
        method: 'PATCH',
        body: { status },
      }),
      invalidatesTags: ['FinalSettlements', 'SalaryLoans'],
    }),
    getRoles: builder.query<RoleDto[], void>({
      query: () => 'api/roles',
      providesTags: ['Roles'],
    }),
    getPermissions: builder.query<PermissionDefinitionDto[], void>({
      query: () => 'api/roles/permissions',
    }),
    createRole: builder.mutation<
      { id: string },
      { name: string; code: string; description?: string | null; permissions: string[] }
    >({
      query: (body) => ({
        url: 'api/roles',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Roles'],
    }),
    updateRole: builder.mutation<
      void,
      { id: string; name: string; description?: string | null; permissions: string[] }
    >({
      query: ({ id, ...body }) => ({
        url: `api/roles/${id}`,
        method: 'PUT',
        body,
      }),
      invalidatesTags: ['Roles', 'Users', 'AuthMe'],
    }),
    deleteRole: builder.mutation<void, string>({
      query: (id) => ({
        url: `api/roles/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Roles'],
    }),
    getUsers: builder.query<UserAccountDto[], void>({
      query: () => 'api/users',
      providesTags: ['Users'],
    }),
    createUser: builder.mutation<
      { id: string },
      {
        username: string;
        email: string;
        displayName: string;
        password: string;
        roleId: string;
        employeeId?: string | null;
        isActive?: boolean;
      }
    >({
      query: (body) => ({
        url: 'api/users',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Users', 'Roles'],
    }),
    updateUser: builder.mutation<
      void,
      {
        id: string;
        email: string;
        displayName: string;
        roleId: string;
        employeeId?: string | null;
        isActive: boolean;
        newPassword?: string | null;
      }
    >({
      query: ({ id, ...body }) => ({
        url: `api/users/${id}`,
        method: 'PUT',
        body,
      }),
      invalidatesTags: ['Users', 'Roles'],
    }),
    toggleUserStatus: builder.mutation<{ isActive: boolean }, string>({
      query: (id) => ({
        url: `api/users/${id}/toggle-status`,
        method: 'POST',
      }),
      invalidatesTags: ['Users'],
    }),
    deleteUser: builder.mutation<void, string>({
      query: (id) => ({
        url: `api/users/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Users', 'Roles'],
    }),
    getAttendanceLogs: builder.query<
      AttendanceLogDto[],
      { employeeId?: string; fromDate?: string } | void
    >({
      query: (args) => {
        const params = new URLSearchParams();
        if (args?.employeeId) params.set('employeeId', args.employeeId);
        if (args?.fromDate) params.set('fromDate', args.fromDate);
        const qs = params.toString();
        return qs ? `api/attendance?${qs}` : 'api/attendance';
      },
      providesTags: ['Attendance'],
    }),
    clockIn: builder.mutation<
      { id: string },
      { employeeId?: string; workMode?: string; notes?: string }
    >({
      query: (body) => ({
        url: 'api/attendance/clock-in',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Attendance', 'Employees', 'Dashboard'],
    }),
    clockOut: builder.mutation<
      { totalHours: number },
      { employeeId?: string; notes?: string }
    >({
      query: (body) => ({
        url: 'api/attendance/clock-out',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Attendance'],
    }),
    logTimesheet: builder.mutation<
      { id: string },
      {
        employeeId?: string;
        workDate: string;
        totalHours: number;
        workMode?: string;
        notes?: string;
      }
    >({
      query: (body) => ({
        url: 'api/attendance/log',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Attendance'],
    }),
    getRegularizations: builder.query<
      AttendanceRegularizationDto[],
      { employeeId?: string } | void
    >({
      query: (params) =>
        params?.employeeId
          ? `api/attendance/regularizations?employeeId=${params.employeeId}`
          : 'api/attendance/regularizations',
      providesTags: ['Regularizations'],
    }),
    submitRegularization: builder.mutation<
      { id: string },
      {
        employeeId?: string;
        workDate: string;
        requestType: string;
        requestedCheckIn: string;
        requestedCheckOut: string;
        requestedHours: number;
        locationLabel?: string;
        reason: string;
      }
    >({
      query: (body) => ({
        url: 'api/attendance/regularizations',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Regularizations'],
    }),
    decideRegularization: builder.mutation<
      { id: string; status: string },
      { id: string; approve: boolean; reviewerNotes?: string }
    >({
      query: ({ id, ...body }) => ({
        url: `api/attendance/regularizations/${id}/decision`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: ['Regularizations', 'Attendance'],
    }),
    getCompOffCredits: builder.query<CompOffCreditDto[], { employeeId?: string } | void>({
      query: (params) =>
        params?.employeeId
          ? `api/attendance/comp-off?employeeId=${params.employeeId}`
          : 'api/attendance/comp-off',
      providesTags: ['CompOffs'],
    }),
    submitCompOff: builder.mutation<
      { id: string },
      {
        employeeId?: string;
        workedDate: string;
        hoursWorked: number;
        reason: string;
      }
    >({
      query: (body) => ({
        url: 'api/attendance/comp-off',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['CompOffs'],
    }),
    decideCompOff: builder.mutation<
      { id: string; status: string },
      { id: string; approve: boolean; reviewerNotes?: string }
    >({
      query: ({ id, ...body }) => ({
        url: `api/attendance/comp-off/${id}/decision`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: ['CompOffs', 'Employees', 'Dashboard'],
    }),
    getHolidays: builder.query<CompanyHolidayDto[], void>({
      query: () => 'api/holidays',
      providesTags: ['Holidays'],
    }),
    createHoliday: builder.mutation<
      { id: string },
      { name: string; holidayDate: string; region?: string; isOptional?: boolean }
    >({
      query: (body) => ({
        url: 'api/holidays',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Holidays'],
    }),
    deleteHoliday: builder.mutation<void, string>({
      query: (id) => ({
        url: `api/holidays/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Holidays'],
    }),
    getEmployeeDocuments: builder.query<EmployeeDocumentDto[], string>({
      query: (employeeId) => `api/employees/${employeeId}/documents`,
      providesTags: (_res, _err, employeeId) => [
        { type: 'Documents', id: 'LIST' },
        { type: 'Documents', id: employeeId },
      ],
    }),
    getDocumentVault: builder.query<
      EmployeeDocumentVaultItemDto[],
      {
        employeeId?: string;
        category?: string;
        status?: string;
        search?: string;
        expiry?: string;
      } | void
    >({
      query: (params) => {
        const searchParams = new URLSearchParams();
        if (params?.employeeId) searchParams.set('employeeId', params.employeeId);
        if (params?.category && params.category !== 'All') searchParams.set('category', params.category);
        if (params?.status && params.status !== 'All') searchParams.set('status', params.status);
        if (params?.search) searchParams.set('search', params.search);
        if (params?.expiry && params.expiry !== 'All') searchParams.set('expiry', params.expiry);
        const qs = searchParams.toString();
        return qs ? `api/documents?${qs}` : 'api/documents';
      },
      providesTags: [{ type: 'Documents', id: 'LIST' }],
    }),
    uploadVaultDocument: builder.mutation<
      { id: string },
      {
        employeeId?: string;
        title: string;
        category: string;
        expiresOn?: string;
        notes?: string;
        file: File;
      }
    >({
      query: ({ employeeId, title, category, expiresOn, notes, file }) => {
        const body = new FormData();
        if (employeeId) body.append('employeeId', employeeId);
        body.append('title', title);
        body.append('category', category);
        if (expiresOn) body.append('expiresOn', expiresOn);
        if (notes) body.append('notes', notes);
        body.append('file', file);
        return {
          url: 'api/documents',
          method: 'POST',
          body,
        };
      },
      invalidatesTags: [{ type: 'Documents', id: 'LIST' }],
    }),
    reviewDocument: builder.mutation<
      void,
      {
        documentId: string;
        status: 'Verified' | 'Rejected';
        notes?: string;
        rejectionReason?: string;
      }
    >({
      query: ({ documentId, status, notes, rejectionReason }) => ({
        url: `api/documents/${documentId}/review`,
        method: 'PUT',
        body: { status, notes, rejectionReason },
      }),
      invalidatesTags: [{ type: 'Documents', id: 'LIST' }],
    }),
    fetchDocumentContent: builder.mutation<
      {
        blobUrl: string;
        fileName: string;
        contentType: string;
        textPreview: string | null;
      },
      { documentId: string; fileName: string; contentType: string; inline?: boolean }
    >({
      queryFn: async ({ documentId, fileName, contentType, inline = true }, api) => {
        const token = (api.getState() as { auth?: { accessToken?: string | null } }).auth?.accessToken;
        const headers: Record<string, string> = {};
        if (token) headers.Authorization = `Bearer ${token}`;
        try {
          const response = await fetch(
            `/api/documents/${documentId}/content?inline=${inline ? 'true' : 'false'}`,
            { headers }
          );
          if (!response.ok) {
            return {
              error: {
                status: response.status,
                data: { detail: 'Unable to load document content from storage.' },
              },
            };
          }
          const blob = await response.blob();
          const resolvedType = response.headers.get('content-type') || contentType || blob.type;
          const lowerName = fileName.toLowerCase();
          const isText =
            resolvedType.toLowerCase().startsWith('text/') ||
            lowerName.endsWith('.txt') ||
            lowerName.endsWith('.csv');
          const textPreview = isText ? await blob.text() : null;
          const blobUrl = URL.createObjectURL(blob);
          return {
            data: {
              blobUrl,
              fileName,
              contentType: resolvedType,
              textPreview,
            },
          };
        } catch (err) {
          return {
            error: {
              status: 'FETCH_ERROR',
              error: err instanceof Error ? err.message : 'Unable to open document.',
            },
          };
        }
      },
    }),
    deleteVaultDocument: builder.mutation<void, string>({
      query: (documentId) => ({
        url: `api/documents/${documentId}`,
        method: 'DELETE',
      }),
      invalidatesTags: [{ type: 'Documents', id: 'LIST' }],
    }),
    uploadEmployeeDocument: builder.mutation<
      { id: string },
      { employeeId: string; title: string; category: string; expiresOn?: string; notes?: string; file: File }
    >({
      query: ({ employeeId, title, category, expiresOn, notes, file }) => {
        const body = new FormData();
        body.append('title', title);
        body.append('category', category);
        if (expiresOn) body.append('expiresOn', expiresOn);
        if (notes) body.append('notes', notes);
        body.append('file', file);
        return {
          url: `api/employees/${employeeId}/documents`,
          method: 'POST',
          body,
        };
      },
      invalidatesTags: (_res, _err, { employeeId }) => [
        { type: 'Documents', id: 'LIST' },
        { type: 'Documents', id: employeeId },
      ],
    }),
    downloadEmployeeDocument: builder.mutation<
      { blobUrl: string; fileName: string },
      { employeeId: string; documentId: string; fileName: string }
    >({
      queryFn: async ({ employeeId, documentId, fileName }, api) => {
        const token = (api.getState() as { auth?: { accessToken?: string | null } }).auth?.accessToken;
        const headers: Record<string, string> = {};
        if (token) headers.Authorization = `Bearer ${token}`;
        try {
          const response = await fetch(`/api/employees/${employeeId}/documents/${documentId}/download`, {
            headers,
          });
          if (!response.ok) {
            return {
              error: {
                status: response.status,
                data: { detail: 'Unable to download employee document.' },
              },
            };
          }
          const blob = await response.blob();
          const blobUrl = URL.createObjectURL(blob);
          return { data: { blobUrl, fileName } };
        } catch (err) {
          return {
            error: {
              status: 'FETCH_ERROR',
              error: err instanceof Error ? err.message : 'Download failed.',
            },
          };
        }
      },
    }),
    deleteEmployeeDocument: builder.mutation<void, { employeeId: string; documentId: string }>({
      query: ({ employeeId, documentId }) => ({
        url: `api/employees/${employeeId}/documents/${documentId}`,
        method: 'DELETE',
      }),
      invalidatesTags: (_res, _err, { employeeId }) => [
        { type: 'Documents', id: 'LIST' },
        { type: 'Documents', id: employeeId },
      ],
    }),
    getCompensationHistory: builder.query<SalaryRevisionDto[], string>({
      query: (employeeId) => `api/employees/${employeeId}/compensation`,
      providesTags: (_res, _err, employeeId) => [{ type: 'Compensation', id: employeeId }],
    }),
    getAuditLogs: builder.query<
      AuditLogDto[],
      { category?: string; severity?: string; search?: string; limit?: number } | void
    >({
      query: (params) => {
        const sp = new URLSearchParams();
        if (params?.category && params.category !== 'All') sp.set('category', params.category);
        if (params?.severity && params.severity !== 'All') sp.set('severity', params.severity);
        if (params?.search) sp.set('search', params.search);
        if (params?.limit) sp.set('limit', String(params.limit));
        const qs = sp.toString();
        return qs ? `api/audit?${qs}` : 'api/audit';
      },
      providesTags: ['AuditLogs'],
    }),
    exportAuditCsv: builder.mutation<
      { blobUrl: string; fileName: string },
      { category?: string; severity?: string; search?: string } | void
    >({
      queryFn: async (params, api) => {
        const token = (api.getState() as { auth?: { accessToken?: string | null } }).auth?.accessToken;
        const headers: Record<string, string> = {};
        if (token) headers.Authorization = `Bearer ${token}`;
        const sp = new URLSearchParams();
        if (params?.category && params.category !== 'All') sp.set('category', params.category);
        if (params?.severity && params.severity !== 'All') sp.set('severity', params.severity);
        if (params?.search) sp.set('search', params.search);
        const qs = sp.toString();
        try {
          const response = await fetch(qs ? `/api/audit/export?${qs}` : '/api/audit/export', { headers });
          if (!response.ok) {
            return { error: { status: response.status, data: { detail: 'Unable to export audit trail.' } } };
          }
          const blob = await response.blob();
          const blobUrl = URL.createObjectURL(blob);
          return { data: { blobUrl, fileName: `audit-trail-${new Date().toISOString().slice(0, 10)}.csv` } };
        } catch (err) {
          return {
            error: {
              status: 'FETCH_ERROR',
              error: err instanceof Error ? err.message : 'Export failed.',
            },
          };
        }
      },
    }),
    getMyNotifications: builder.query<
      NotificationFeedResponseDto,
      { unreadOnly?: boolean; category?: string } | void
    >({
      query: (params) => {
        const sp = new URLSearchParams();
        if (params?.unreadOnly) sp.set('unreadOnly', 'true');
        if (params?.category && params.category !== 'All') sp.set('category', params.category);
        const qs = sp.toString();
        return qs ? `api/notifications?${qs}` : 'api/notifications';
      },
      providesTags: ['Notifications'],
    }),
    markNotificationRead: builder.mutation<void, string>({
      query: (id) => ({
        url: `api/notifications/${id}/read`,
        method: 'POST',
      }),
      invalidatesTags: ['Notifications'],
    }),
    markAllNotificationsRead: builder.mutation<{ marked: number }, void>({
      query: () => ({
        url: 'api/notifications/read-all',
        method: 'POST',
      }),
      invalidatesTags: ['Notifications'],
    }),
    dismissNotification: builder.mutation<void, string>({
      query: (id) => ({
        url: `api/notifications/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Notifications'],
    }),
    runComplianceSweep: builder.mutation<ComplianceSweepResultDto, void>({
      query: () => ({
        url: 'api/notifications/compliance-sweep',
        method: 'POST',
      }),
      invalidatesTags: ['Notifications', 'AuditLogs'],
    }),
    exportPayrollCsv: builder.mutation<
      { blobUrl: string; fileName: string },
      { year?: number; month?: number } | void
    >({
      queryFn: async (params, api) => {
        const token = (api.getState() as { auth?: { accessToken?: string | null } }).auth?.accessToken;
        const headers: Record<string, string> = {};
        if (token) headers.Authorization = `Bearer ${token}`;
        const sp = new URLSearchParams();
        if (params?.year) sp.set('year', String(params.year));
        if (params?.month) sp.set('month', String(params.month));
        const qs = sp.toString();
        try {
          const response = await fetch(qs ? `/api/payroll/export?${qs}` : '/api/payroll/export', { headers });
          if (!response.ok) {
            return { error: { status: response.status, data: { detail: 'Unable to export payroll register.' } } };
          }
          const blob = await response.blob();
          const blobUrl = URL.createObjectURL(blob);
          const period = params?.year && params?.month
            ? `${params.year}-${String(params.month).padStart(2, '0')}`
            : 'all';
          return { data: { blobUrl, fileName: `payroll-register-${period}.csv` } };
        } catch (err) {
          return {
            error: {
              status: 'FETCH_ERROR',
              error: err instanceof Error ? err.message : 'Payroll export failed.',
            },
          };
        }
      },
    }),
    getExpenseClaims: builder.query<
      ExpenseClaimDto[],
      { employeeId?: string; status?: string; category?: string; search?: string } | void
    >({
      query: (params) => {
        const sp = new URLSearchParams();
        if (params?.employeeId) sp.set('employeeId', params.employeeId);
        if (params?.status && params.status !== 'All') sp.set('status', params.status);
        if (params?.category && params.category !== 'All') sp.set('category', params.category);
        if (params?.search) sp.set('search', params.search);
        const qs = sp.toString();
        return qs ? `api/expenses?${qs}` : 'api/expenses';
      },
      providesTags: ['Expenses'],
    }),
    submitExpenseClaim: builder.mutation<
      { id: string },
      {
        employeeId?: string;
        title: string;
        category: string;
        amount: number;
        expenseDate: string;
        merchant?: string;
        notes?: string;
        receipt?: File | null;
      }
    >({
      query: ({ employeeId, title, category, amount, expenseDate, merchant, notes, receipt }) => {
        const body = new FormData();
        if (employeeId) body.append('employeeId', employeeId);
        body.append('title', title);
        body.append('category', category);
        body.append('amount', String(amount));
        body.append('expenseDate', expenseDate);
        if (merchant) body.append('merchant', merchant);
        if (notes) body.append('notes', notes);
        if (receipt) body.append('receipt', receipt);
        return {
          url: 'api/expenses',
          method: 'POST',
          body,
        };
      },
      invalidatesTags: ['Expenses', 'Notifications', 'AuditLogs'],
    }),
    decideExpenseClaim: builder.mutation<void, { id: string; approve: boolean; decisionNote?: string }>({
      query: ({ id, approve, decisionNote }) => ({
        url: `api/expenses/${id}/decision`,
        method: 'POST',
        body: { approve, decisionNote },
      }),
      invalidatesTags: ['Expenses', 'Notifications', 'AuditLogs'],
    }),
    fetchExpenseReceipt: builder.mutation<
      { blobUrl: string; fileName: string; contentType: string; textPreview: string | null },
      { id: string; fileName: string; contentType: string; inline?: boolean }
    >({
      queryFn: async ({ id, fileName, contentType, inline = true }, api) => {
        const token = (api.getState() as { auth?: { accessToken?: string | null } }).auth?.accessToken;
        const headers: Record<string, string> = {};
        if (token) headers.Authorization = `Bearer ${token}`;
        try {
          const response = await fetch(`/api/expenses/${id}/receipt?inline=${inline ? 'true' : 'false'}`, { headers });
          if (!response.ok) {
            return { error: { status: response.status, data: { detail: 'Unable to load expense receipt.' } } };
          }
          const blob = await response.blob();
          const resolvedType = response.headers.get('content-type') || contentType || blob.type;
          const lower = fileName.toLowerCase();
          const isText = resolvedType.toLowerCase().startsWith('text/') || lower.endsWith('.txt') || lower.endsWith('.csv');
          const textPreview = isText ? await blob.text() : null;
          return {
            data: {
              blobUrl: URL.createObjectURL(blob),
              fileName,
              contentType: resolvedType,
              textPreview,
            },
          };
        } catch (err) {
          return {
            error: {
              status: 'FETCH_ERROR',
              error: err instanceof Error ? err.message : 'Unable to load receipt.',
            },
          };
        }
      },
    }),
    getJobRequisitions: builder.query<JobRequisitionDto[], void>({
      query: () => 'api/recruitment/requisitions',
      providesTags: ['Recruitment'],
    }),
    createJobRequisition: builder.mutation<
      { id: string },
      {
        title: string;
        departmentId: string;
        location: string;
        employmentType: string;
        openings: number;
        targetSalaryMin: number;
        targetSalaryMax: number;
        description?: string;
      }
    >({
      query: (body) => ({
        url: 'api/recruitment/requisitions',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Recruitment', 'AuditLogs'],
    }),
    updateRequisitionStatus: builder.mutation<void, { id: string; status: string }>({
      query: ({ id, status }) => ({
        url: `api/recruitment/requisitions/${id}/status`,
        method: 'PUT',
        body: { status },
      }),
      invalidatesTags: ['Recruitment'],
    }),
    getCandidates: builder.query<CandidateDto[], string | void>({
      query: (requisitionId) =>
        requisitionId ? `api/recruitment/candidates?requisitionId=${requisitionId}` : 'api/recruitment/candidates',
      providesTags: ['Recruitment'],
    }),
    createCandidate: builder.mutation<
      { id: string },
      {
        jobRequisitionId: string;
        firstName: string;
        middleName?: string;
        lastName: string;
        email: string;
        phone?: string;
        rating: number;
        notes?: string;
        resume?: File | null;
      }
    >({
      query: ({ jobRequisitionId, firstName, middleName, lastName, email, phone, rating, notes, resume }) => {
        const body = new FormData();
        body.append('jobRequisitionId', jobRequisitionId);
        body.append('firstName', firstName);
        if (middleName) body.append('middleName', middleName);
        body.append('lastName', lastName);
        body.append('email', email);
        if (phone) body.append('phone', phone);
        body.append('rating', String(rating));
        if (notes) body.append('notes', notes);
        if (resume) body.append('resume', resume);
        return {
          url: 'api/recruitment/candidates',
          method: 'POST',
          body,
        };
      },
      invalidatesTags: ['Recruitment', 'AuditLogs'],
    }),
    moveCandidateStage: builder.mutation<void, { id: string; stage: string; rating?: number; notes?: string }>({
      query: ({ id, stage, rating, notes }) => ({
        url: `api/recruitment/candidates/${id}/stage`,
        method: 'PUT',
        body: { stage, rating, notes },
      }),
      invalidatesTags: ['Recruitment', 'AuditLogs'],
    }),
    convertCandidateToEmployee: builder.mutation<
      { employeeId: string },
      { id: string; baseSalary: number; hireDate: string; managerId?: string; employeeCode?: string }
    >({
      query: ({ id, ...body }) => ({
        url: `api/recruitment/candidates/${id}/convert`,
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Recruitment', 'Employees', 'Dashboard', 'OrgHierarchy', 'AuditLogs', 'Notifications'],
    }),
    fetchCandidateResume: builder.mutation<
      { blobUrl: string; fileName: string; contentType: string; textPreview: string | null },
      { id: string; fileName: string; contentType: string }
    >({
      queryFn: async ({ id, fileName, contentType }, api) => {
        const token = (api.getState() as { auth?: { accessToken?: string | null } }).auth?.accessToken;
        const headers: Record<string, string> = {};
        if (token) headers.Authorization = `Bearer ${token}`;
        try {
          const response = await fetch(`/api/recruitment/candidates/${id}/resume?inline=true`, { headers });
          if (!response.ok) {
            return { error: { status: response.status, data: { detail: 'Unable to load candidate resume.' } } };
          }
          const blob = await response.blob();
          const resolvedType = response.headers.get('content-type') || contentType || blob.type;
          return {
            data: {
              blobUrl: URL.createObjectURL(blob),
              fileName,
              contentType: resolvedType,
              textPreview: resolvedType.toLowerCase().startsWith('text/') ? await blob.text() : null,
            },
          };
        } catch (err) {
          return {
            error: {
              status: 'FETCH_ERROR',
              error: err instanceof Error ? err.message : 'Unable to load resume.',
            },
          };
        }
      },
    }),
    getPerformanceGoals: builder.query<PerformanceGoalDto[], void>({
      query: () => 'api/performance/goals',
      providesTags: ['Performance'],
    }),
    createPerformanceGoal: builder.mutation<
      { id: string },
      { employeeId?: string; title: string; cycleLabel: string; metricTarget: string; ownerNote?: string }
    >({
      query: (body) => ({
        url: 'api/performance/goals',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Performance'],
    }),
    updatePerformanceGoal: builder.mutation<
      void,
      { id: string; progressPercent: number; status: string; ownerNote?: string }
    >({
      query: ({ id, ...body }) => ({
        url: `api/performance/goals/${id}`,
        method: 'PUT',
        body,
      }),
      invalidatesTags: ['Performance'],
    }),
    getPerformanceReviews: builder.query<PerformanceReviewDto[], void>({
      query: () => 'api/performance/reviews',
      providesTags: ['Performance'],
    }),
    createPerformanceReview: builder.mutation<
      { id: string },
      { employeeId: string; cycleLabel: string; reviewerEmployeeId?: string }
    >({
      query: (body) => ({
        url: 'api/performance/reviews',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Performance', 'Notifications'],
    }),
    submitSelfReview: builder.mutation<void, { id: string; selfRating: number; selfSummary: string }>({
      query: ({ id, ...body }) => ({
        url: `api/performance/reviews/${id}/self-submit`,
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Performance'],
    }),
    completeManagerReview: builder.mutation<
      void,
      {
        id: string;
        managerRating: number;
        managerFeedback: string;
        proposedSalaryIncreasePercent?: number | null;
        applySalaryIncrease?: boolean;
      }
    >({
      query: ({ id, ...body }) => ({
        url: `api/performance/reviews/${id}/complete`,
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Performance', 'Employees', 'Compensation', 'AuditLogs'],
    }),
    importEmployeesCsv: builder.mutation<
      BulkEmployeeImportResultDto,
      { file: File; dryRun: boolean }
    >({
      query: ({ file, dryRun }) => {
        const body = new FormData();
        body.append('file', file);
        return {
          url: `api/employees/import-csv?dryRun=${dryRun ? 'true' : 'false'}`,
          method: 'POST',
          body,
        };
      },
      invalidatesTags: (_res, _err, { dryRun }) =>
        dryRun ? [] : ['Employees', 'Dashboard', 'OrgHierarchy', 'AuditLogs'],
    }),
    downloadReportCsv: builder.mutation<
      { blobUrl: string; fileName: string },
      { endpoint: string; fileName: string }
    >({
      queryFn: async ({ endpoint, fileName }, api) => {
        const token = (api.getState() as { auth?: { accessToken?: string | null } }).auth?.accessToken;
        const headers: Record<string, string> = {};
        if (token) headers.Authorization = `Bearer ${token}`;
        try {
          const response = await fetch(endpoint, { headers });
          if (!response.ok) {
            return { error: { status: response.status, data: { detail: 'Unable to generate CSV report.' } } };
          }
          const blob = await response.blob();
          return { data: { blobUrl: URL.createObjectURL(blob), fileName } };
        } catch (err) {
          return {
            error: {
              status: 'FETCH_ERROR',
              error: err instanceof Error ? err.message : 'Report download failed.',
            },
          };
        }
      },
    }),
    getSystemHealth: builder.query<SystemHealthDto, void>({
      queryFn: async () => {
        try {
          const response = await fetch('/health');
          const data = (await response.json()) as SystemHealthDto;
          return { data };
        } catch (err) {
          return {
            data: {
              status: 'Degraded',
              checkedAtUtc: new Date().toISOString(),
              checks: [
                {
                  name: 'API Gateway',
                  status: 'Degraded',
                  detail: err instanceof Error ? err.message : 'Health probe unreachable.',
                },
              ],
            },
          };
        }
      },
    }),
    getLifecycleTasks: builder.query<
      LifecycleTaskDto[],
      { employeeId?: string; category?: string } | void
    >({
      query: (params) => {
        const sp = new URLSearchParams();
        if (params?.employeeId) sp.set('employeeId', params.employeeId);
        if (params?.category && params.category !== 'All') sp.set('category', params.category);
        const qs = sp.toString();
        return qs ? `api/lifecycle/tasks?${qs}` : 'api/lifecycle/tasks';
      },
      providesTags: ['Lifecycle', 'Onboarding'],
    }),
    createLifecycleTask: builder.mutation<
      { id: string },
      { employeeId: string; title: string; category: string }
    >({
      query: (body) => ({
        url: 'api/lifecycle/tasks',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Lifecycle', 'Onboarding'],
    }),
    generateOffboardingChecklist: builder.mutation<{ added: number }, string>({
      query: (employeeId) => ({
        url: `api/lifecycle/offboarding-checklist/${employeeId}`,
        method: 'POST',
      }),
      invalidatesTags: ['Lifecycle', 'Onboarding'],
    }),
    getAssets: builder.query<CompanyAssetDto[], { employeeId?: string } | void>({
      query: (params) =>
        params?.employeeId ? `api/assets?employeeId=${params.employeeId}` : 'api/assets',
      providesTags: ['Assets'],
    }),
    createAsset: builder.mutation<
      { id: string },
      {
        assetTag: string;
        name: string;
        category: string;
        serialNumber: string;
        purchaseDate: string;
        warrantyExpiryDate?: string;
        notes?: string;
      }
    >({
      query: (body) => ({
        url: 'api/assets',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Assets'],
    }),
    assignAsset: builder.mutation<void, { id: string; employeeId: string }>({
      query: ({ id, employeeId }) => ({
        url: `api/assets/${id}/assign`,
        method: 'POST',
        body: { employeeId },
      }),
      invalidatesTags: ['Assets', 'AuditLogs'],
    }),
    returnAsset: builder.mutation<void, { id: string; needsMaintenance?: boolean }>({
      query: ({ id, needsMaintenance = false }) => ({
        url: `api/assets/${id}/return`,
        method: 'POST',
        body: { needsMaintenance },
      }),
      invalidatesTags: ['Assets', 'AuditLogs'],
    }),
    updateAssetStatus: builder.mutation<void, { id: string; status: string; notes?: string }>({
      query: ({ id, status, notes }) => ({
        url: `api/assets/${id}/status`,
        method: 'PUT',
        body: { status, notes },
      }),
      invalidatesTags: ['Assets'],
    }),
    getHrTickets: builder.query<HrTicketDto[], { employeeId?: string } | void>({
      query: (params) =>
        params?.employeeId ? `api/helpdesk/tickets?employeeId=${params.employeeId}` : 'api/helpdesk/tickets',
      providesTags: ['Helpdesk'],
    }),
    createHrTicket: builder.mutation<
      { id: string },
      { employeeId?: string; title: string; category: string; priority: string; description: string }
    >({
      query: (body) => ({
        url: 'api/helpdesk/tickets',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Helpdesk'],
    }),
    updateHrTicket: builder.mutation<void, { id: string; status: string; resolutionNote?: string }>({
      query: ({ id, status, resolutionNote }) => ({
        url: `api/helpdesk/tickets/${id}`,
        method: 'PUT',
        body: { status, resolutionNote },
      }),
      invalidatesTags: ['Helpdesk', 'Notifications'],
    }),
    getAnnouncements: builder.query<CompanyAnnouncementDto[], void>({
      query: () => 'api/helpdesk/announcements',
      providesTags: ['Helpdesk'],
    }),
    createAnnouncement: builder.mutation<
      { id: string },
      { title: string; body: string; category: string; isPinned: boolean }
    >({
      query: (body) => ({
        url: 'api/helpdesk/announcements',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Helpdesk'],
    }),
    deleteAnnouncement: builder.mutation<void, string>({
      query: (id) => ({
        url: `api/helpdesk/announcements/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Helpdesk'],
    }),
    getBenefitPlans: builder.query<BenefitPlanDto[], void>({
      query: () => 'api/benefits/plans',
      providesTags: ['Benefits'],
    }),
    createBenefitPlan: builder.mutation<
      { id: string },
      {
        code: string;
        name: string;
        category: string;
        provider: string;
        description: string;
        employerMonthlyContribution: number;
        employeeMonthlyContribution: number;
      }
    >({
      query: (body) => ({
        url: 'api/benefits/plans',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Benefits'],
    }),
    getBenefitEnrollments: builder.query<BenefitEnrollmentDto[], { employeeId?: string } | void>({
      query: (params) =>
        params?.employeeId
          ? `api/benefits/enrollments?employeeId=${params.employeeId}`
          : 'api/benefits/enrollments',
      providesTags: ['Benefits'],
    }),
    enrollBenefit: builder.mutation<
      { id: string },
      { employeeId?: string; benefitPlanId: string; coverageTier: string; status: string }
    >({
      query: (body) => ({
        url: 'api/benefits/enroll',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Benefits'],
    }),
    getCompensationTimeline: builder.query<CompensationTimelineItemDto[], { employeeId?: string } | void>({
      query: (params) =>
        params?.employeeId
          ? `api/benefits/compensation-timeline?employeeId=${params.employeeId}`
          : 'api/benefits/compensation-timeline',
      providesTags: ['Benefits', 'Compensation'],
    }),
    getShifts: builder.query<ShiftAssignmentDto[], void>({
      query: () => 'api/shifts',
      providesTags: ['Shifts'],
    }),
    createShift: builder.mutation<
      { id: string },
      {
        employeeId: string;
        shiftDate: string;
        shiftType: string;
        startTime: string;
        endTime: string;
        workLocation: string;
        notes?: string;
      }
    >({
      query: (body) => ({
        url: 'api/shifts',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Shifts'],
    }),
    getShiftSwaps: builder.query<ShiftSwapRequestDto[], void>({
      query: () => 'api/shifts/swaps',
      providesTags: ['Shifts'],
    }),
    requestShiftSwap: builder.mutation<
      { id: string },
      { shiftAssignmentId: string; targetEmployeeId: string; reason: string }
    >({
      query: (body) => ({
        url: 'api/shifts/swaps',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Shifts'],
    }),
    decideShiftSwap: builder.mutation<void, { id: string; approve: boolean; decisionNote?: string }>({
      query: ({ id, approve, decisionNote }) => ({
        url: `api/shifts/swaps/${id}/decide`,
        method: 'POST',
        body: { approve, decisionNote },
      }),
      invalidatesTags: ['Shifts'],
    }),
    getTrainingCourses: builder.query<TrainingCourseDto[], void>({
      query: () => 'api/training/courses',
      providesTags: ['Training'],
    }),
    createTrainingCourse: builder.mutation<
      { id: string },
      {
        code: string;
        title: string;
        category: string;
        description: string;
        durationHours: number;
        isMandatory: boolean;
        validityMonths?: number | null;
      }
    >({
      query: (body) => ({
        url: 'api/training/courses',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Training'],
    }),
    getTrainingEnrollments: builder.query<TrainingEnrollmentDto[], void>({
      query: () => 'api/training/enrollments',
      providesTags: ['Training'],
    }),
    enrollTrainingCourse: builder.mutation<{ id: string }, { courseId: string; employeeId?: string }>({
      query: (body) => ({
        url: 'api/training/enrollments',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Training'],
    }),
    completeTrainingEnrollment: builder.mutation<void, string>({
      query: (id) => ({
        url: `api/training/enrollments/${id}/complete`,
        method: 'POST',
      }),
      invalidatesTags: ['Training'],
    }),
    fetchVerificationLetterHtml: builder.mutation<{ html: string }, string>({
      queryFn: async (employeeId, api) => {
        const token = (api.getState() as { auth?: { accessToken?: string | null } }).auth?.accessToken;
        const headers: Record<string, string> = {};
        if (token) headers.Authorization = `Bearer ${token}`;
        try {
          const response = await fetch(`/api/letters/employment-verification/${employeeId}?format=html`, {
            headers,
          });
          if (!response.ok) {
            return {
              error: {
                status: response.status,
                data: { detail: 'Unable to generate verification letter.' },
              },
            };
          }
          const html = await response.text();
          return { data: { html } };
        } catch (err) {
          return {
            error: {
              status: 'FETCH_ERROR',
              error: err instanceof Error ? err.message : 'Unable to generate letter.',
            },
          };
        }
      },
    }),
    fetchOfferLetterHtml: builder.mutation<{ html: string }, string>({
      queryFn: async (candidateId, api) => {
        const token = (api.getState() as { auth?: { accessToken?: string | null } }).auth?.accessToken;
        const headers: Record<string, string> = {};
        if (token) headers.Authorization = `Bearer ${token}`;
        try {
          const response = await fetch(`/api/letters/offer/${candidateId}?format=html`, {
            headers,
          });
          if (!response.ok) {
            return {
              error: {
                status: response.status,
                data: { detail: 'Unable to generate offer letter.' },
              },
            };
          }
          const html = await response.text();
          return { data: { html } };
        } catch (err) {
          return {
            error: {
              status: 'FETCH_ERROR',
              error: err instanceof Error ? err.message : 'Unable to generate offer letter.',
            },
          };
        }
      },
    }),
    getPulseSurveys: builder.query<PulseSurveySummaryDto[], void>({
      query: () => 'api/engagement/surveys',
      providesTags: ['Engagement'],
    }),
    createPulseSurvey: builder.mutation<{ id: string }, { title: string; question: string }>({
      query: (body) => ({
        url: 'api/engagement/surveys',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Engagement'],
    }),
    submitPulseResponse: builder.mutation<void, { surveyId: string; score: number; comment?: string }>({
      query: ({ surveyId, score, comment }) => ({
        url: `api/engagement/surveys/${surveyId}/respond`,
        method: 'POST',
        body: { score, comment },
      }),
      invalidatesTags: ['Engagement'],
    }),
    getPeerKudos: builder.query<PeerKudoDto[], void>({
      query: () => 'api/engagement/kudos',
      providesTags: ['Engagement'],
    }),
    sendPeerKudo: builder.mutation<
      { id: string },
      { toEmployeeId: string; badgeCategory: string; message: string }
    >({
      query: (body) => ({
        url: 'api/engagement/kudos',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Engagement', 'Notifications'],
    }),
    getDepartmentBudgets: builder.query<DepartmentBudgetOverviewDto[], number>({
      query: (fiscalYear = 2026) => `api/budgets?fiscalYear=${fiscalYear}`,
      providesTags: ['Budgets'],
    }),
    upsertDepartmentBudget: builder.mutation<
      { id: string },
      {
        departmentId: string;
        fiscalYear: number;
        headcountCap: number;
        annualCompensationBudget: number;
        notes?: string;
      }
    >({
      query: (body) => ({
        url: 'api/budgets',
        method: 'PUT',
        body,
      }),
      invalidatesTags: ['Budgets'],
    }),
    getWebhookSubscriptions: builder.query<WebhookSubscriptionDto[], void>({
      query: () => 'api/webhooks',
      providesTags: ['Webhooks'],
    }),
    getWebhookDeliveries: builder.query<WebhookDeliveryLogDto[], string | undefined>({
      query: (subscriptionId) =>
        subscriptionId
          ? `api/webhooks/deliveries?subscriptionId=${encodeURIComponent(subscriptionId)}`
          : 'api/webhooks/deliveries',
      providesTags: ['Webhooks'],
    }),
    createWebhookSubscription: builder.mutation<
      { id: string; secretKey: string },
      { name: string; targetUrl: string; eventType: string; secretKey?: string }
    >({
      query: (body) => ({
        url: 'api/webhooks',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Webhooks'],
    }),
    toggleWebhookSubscription: builder.mutation<
      { id: string; isActive: boolean },
      { id: string; isActive: boolean }
    >({
      query: ({ id, isActive }) => ({
        url: `api/webhooks/${id}/status`,
        method: 'PATCH',
        body: { isActive },
      }),
      invalidatesTags: ['Webhooks'],
    }),
    deleteWebhookSubscription: builder.mutation<void, string>({
      query: (id) => ({
        url: `api/webhooks/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Webhooks'],
    }),
    sendTestWebhook: builder.mutation<
      WebhookDeliveryLogDto,
      { subscriptionId: string; eventType?: string }
    >({
      query: ({ subscriptionId, eventType }) => ({
        url: `api/webhooks/${subscriptionId}/test`,
        method: 'POST',
        body: { eventType },
      }),
      invalidatesTags: ['Webhooks'],
    }),
    getProjects: builder.query<ProjectSummaryDto[], void>({
      query: () => 'api/projects',
      providesTags: ['Projects'],
    }),
    getResourcePool: builder.query<ResourcePoolMemberDto[], void>({
      query: () => 'api/projects/pool',
      providesTags: ['Projects', 'Employees'],
    }),
    createProject: builder.mutation<
      { id: string },
      {
        code: string;
        name: string;
        clientName: string;
        departmentId: string;
        leadEmployeeId?: string | null;
        priority: string;
        startDate: string;
        endDate?: string | null;
        allocatedBudget: number;
        description?: string;
      }
    >({
      query: (body) => ({
        url: 'api/projects',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Projects'],
    }),
    updateProjectStatus: builder.mutation<
      { id: string; status: string },
      { id: string; status: string }
    >({
      query: ({ id, status }) => ({
        url: `api/projects/${id}/status`,
        method: 'PATCH',
        body: { status },
      }),
      invalidatesTags: ['Projects'],
    }),
    assignProjectResource: builder.mutation<
      { id: string },
      {
        projectId: string;
        employeeId: string;
        roleOnProject: string;
        allocationPercent: number;
        billableType: string;
        hourlyRate?: number | null;
        startDate: string;
        endDate?: string | null;
        notes?: string;
      }
    >({
      query: (body) => ({
        url: 'api/projects/allocations',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Projects'],
    }),
    releaseProjectAllocation: builder.mutation<void, string>({
      query: (allocationId) => ({
        url: `api/projects/allocations/${allocationId}/release`,
        method: 'POST',
      }),
      invalidatesTags: ['Projects'],
    }),
    getProjectTimesheets: builder.query<
      ProjectTimeEntryDto[],
      { projectId?: string; employeeId?: string; status?: string } | void
    >({
      query: (params) => {
        const qs = new URLSearchParams();
        if (params?.projectId) qs.set('projectId', params.projectId);
        if (params?.employeeId) qs.set('employeeId', params.employeeId);
        if (params?.status) qs.set('status', params.status);
        const queryStr = qs.toString();
        return queryStr ? `api/projects/timesheets?${queryStr}` : 'api/projects/timesheets';
      },
      providesTags: ['Projects'],
    }),
    getProjectUtilization: builder.query<ProjectUtilizationDto[], void>({
      query: () => 'api/projects/utilization',
      providesTags: ['Projects'],
    }),
    submitProjectTimesheet: builder.mutation<
      { id: string },
      {
        projectId: string;
        employeeId: string;
        weekStartDate: string;
        billableHours: number;
        internalHours: number;
        hourlyRate?: number | null;
        notes?: string;
      }
    >({
      query: (body) => ({
        url: 'api/projects/timesheets',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Projects'],
    }),
    decideProjectTimesheet: builder.mutation<
      { id: string; status: string },
      {
        timeEntryId: string;
        status: 'Approved' | 'Rejected';
        reviewerEmployeeId?: string | null;
        reviewerNotes?: string;
      }
    >({
      query: ({ timeEntryId, ...body }) => ({
        url: `api/projects/timesheets/${timeEntryId}/decision`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: ['Projects'],
    }),
    getEmployeeSkills: builder.query<
      EmployeeSkillDto[],
      { employeeId?: string; category?: string; search?: string } | void
    >({
      query: (params) => {
        const qs = new URLSearchParams();
        if (params?.employeeId) qs.set('employeeId', params.employeeId);
        if (params?.category) qs.set('category', params.category);
        if (params?.search) qs.set('search', params.search);
        const queryStr = qs.toString();
        return queryStr ? `api/skills?${queryStr}` : 'api/skills';
      },
      providesTags: ['Skills'],
    }),
    getBenchSkillMatches: builder.query<
      BenchSkillMatchDto[],
      {
        requiredSkills?: string;
        minProficiency?: number;
        department?: string;
        onlyWithCapacity?: boolean;
      } | void
    >({
      query: (params) => {
        const qs = new URLSearchParams();
        if (params?.requiredSkills) qs.set('requiredSkills', params.requiredSkills);
        if (params?.minProficiency) qs.set('minProficiency', String(params.minProficiency));
        if (params?.department) qs.set('department', params.department);
        if (params?.onlyWithCapacity) qs.set('onlyWithCapacity', 'true');
        const queryStr = qs.toString();
        return queryStr ? `api/skills/match?${queryStr}` : 'api/skills/match';
      },
      providesTags: ['Skills', 'Projects'],
    }),
    upsertEmployeeSkill: builder.mutation<
      { id: string },
      {
        employeeId: string;
        skillName: string;
        category: string;
        proficiencyLevel: number;
        yearsExperience: number;
        certificationName?: string;
      }
    >({
      query: (body) => ({
        url: 'api/skills',
        method: 'PUT',
        body,
      }),
      invalidatesTags: ['Skills'],
    }),
    verifyEmployeeSkill: builder.mutation<
      { id: string; isVerified: boolean },
      { id: string; isVerified: boolean; verifiedBy?: string }
    >({
      query: ({ id, ...body }) => ({
        url: `api/skills/${id}/verify`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: ['Skills'],
    }),
    deleteEmployeeSkill: builder.mutation<void, string>({
      query: (id) => ({
        url: `api/skills/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Skills'],
    }),
    getGlobalFootprint: builder.query<GlobalWorkforceFootprintDto, void>({
      query: () => 'api/analytics/global-footprint',
      providesTags: ['Dashboard', 'Employees'],
    }),
    getTravelRequests: builder.query<
      TravelRequestDto[],
      { employeeId?: string; status?: string; search?: string } | void
    >({
      query: (params) => {
        const qs = new URLSearchParams();
        if (params?.employeeId) qs.set('employeeId', params.employeeId);
        if (params?.status) qs.set('status', params.status);
        if (params?.search) qs.set('search', params.search);
        const q = qs.toString();
        return q ? `api/travel?${q}` : 'api/travel';
      },
      providesTags: ['Travel'],
    }),
    getTravelRates: builder.query<TravelCurrencyRateDto[], void>({
      query: () => 'api/travel/rates',
      providesTags: ['Travel'],
    }),
    submitTravelRequest: builder.mutation<
      { id: string },
      {
        employeeId?: string;
        tripTitle: string;
        destination: string;
        startDate: string;
        endDate: string;
        currency: string;
        customDailyPerDiemLocal?: number | null;
        advanceRequestedLocal: number;
        projectCode?: string;
        notes?: string;
      }
    >({
      query: (body) => ({
        url: 'api/travel',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Travel'],
    }),
    decideTravelRequest: builder.mutation<
      { id: string; status: string },
      { id: string; status: 'Approved' | 'Rejected' | 'Settled'; reviewerNotes?: string }
    >({
      query: ({ id, ...body }) => ({
        url: `api/travel/${id}/decision`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: ['Travel'],
    }),
    getSuccessionPlans: builder.query<SuccessionPlanDto[], void>({
      query: () => 'api/performance/succession',
      providesTags: ['Succession'],
    }),
    upsertSuccessionPlan: builder.mutation<
      { id: string },
      {
        employeeId: string;
        targetRoleTitle: string;
        performanceTier: number;
        potentialTier: number;
        readinessHorizon: string;
        retentionRisk: string;
        backupEmployeeId?: string | null;
        developmentFocus?: string;
      }
    >({
      query: (body) => ({
        url: 'api/performance/succession',
        method: 'PUT',
        body,
      }),
      invalidatesTags: ['Succession'],
    }),
    deleteSuccessionPlan: builder.mutation<void, string>({
      query: (id) => ({
        url: `api/performance/succession/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Succession'],
    }),
    getOneOnOneMeetings: builder.query<OneOnOneMeetingDto[], { employeeId?: string } | void>({
      query: (params) =>
        params?.employeeId
          ? `api/performance/one-on-ones?employeeId=${params.employeeId}`
          : 'api/performance/one-on-ones',
      providesTags: ['Coaching'],
    }),
    createOneOnOne: builder.mutation<
      { id: string },
      {
        employeeId: string;
        managerEmployeeId?: string | null;
        meetingDate: string;
        agenda: string;
        actionItems?: string;
        moodRating: number;
      }
    >({
      query: (body) => ({
        url: 'api/performance/one-on-ones',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Coaching'],
    }),
    completeOneOnOne: builder.mutation<
      { id: string; status: string },
      { id: string; actionItems?: string; moodRating?: number }
    >({
      query: ({ id, ...body }) => ({
        url: `api/performance/one-on-ones/${id}/complete`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: ['Coaching'],
    }),
    getFeedback360: builder.query<Feedback360Dto[], { subjectEmployeeId?: string } | void>({
      query: (params) =>
        params?.subjectEmployeeId
          ? `api/performance/feedback-360?subjectEmployeeId=${params.subjectEmployeeId}`
          : 'api/performance/feedback-360',
      providesTags: ['Coaching'],
    }),
    submitFeedback360: builder.mutation<
      { id: string },
      {
        subjectEmployeeId: string;
        reviewerEmployeeId?: string | null;
        relationshipType: string;
        cycleLabel: string;
        rating: number;
        strengths: string;
        growthAreas?: string;
        isAnonymous: boolean;
      }
    >({
      query: (body) => ({
        url: 'api/performance/feedback-360',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Coaching'],
    }),
    getApprovalDelegations: builder.query<ApprovalDelegationDto[], { employeeId?: string } | void>({
      query: (params) =>
        params?.employeeId
          ? `api/leaverequests/delegations?employeeId=${params.employeeId}`
          : 'api/leaverequests/delegations',
      providesTags: ['Delegations'],
    }),
    createApprovalDelegation: builder.mutation<
      { id: string },
      {
        delegatorEmployeeId?: string | null;
        delegateEmployeeId: string;
        scope: string;
        startDate: string;
        endDate: string;
        reason?: string;
      }
    >({
      query: (body) => ({
        url: 'api/leaverequests/delegations',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Delegations', 'LeaveRequests'],
    }),
    revokeApprovalDelegation: builder.mutation<void, string>({
      query: (id) => ({
        url: `api/leaverequests/delegations/${id}/revoke`,
        method: 'POST',
      }),
      invalidatesTags: ['Delegations', 'LeaveRequests'],
    }),
    runLeaveYearEndRollover: builder.mutation<
      LeaveRolloverResultDto,
      { maxCarryForwardDays?: number; baseAnnualGrant?: number; encashExcess?: boolean }
    >({
      query: (body) => ({
        url: 'api/leaverequests/year-end-rollover',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Employees', 'LeaveRequests', 'Dashboard'],
    }),
    getAttendancePunches: builder.query<
      AttendancePunchDto[],
      { employeeId?: string; workDate?: string } | void
    >({
      query: (params) => {
        const qs = new URLSearchParams();
        if (params?.employeeId) qs.set('employeeId', params.employeeId);
        if (params?.workDate) qs.set('workDate', params.workDate);
        const q = qs.toString();
        return q ? `api/attendance/punches?${q}` : 'api/attendance/punches';
      },
      providesTags: ['Attendance'],
    }),
    recordAttendancePunch: builder.mutation<
      { id: string },
      {
        employeeId?: string;
        punchType: 'IN' | 'BreakStart' | 'BreakEnd' | 'OUT';
        latitude?: number | null;
        longitude?: number | null;
        geoZoneName?: string;
        source?: string;
      }
    >({
      query: (body) => ({
        url: 'api/attendance/punch',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Attendance'],
    }),
    getOfficeGeoZones: builder.query<OfficeGeoZoneDto[], void>({
      query: () => 'api/attendance/geo-zones',
      providesTags: ['Attendance'],
    }),
    createOfficeGeoZone: builder.mutation<
      { id: string },
      {
        name: string;
        city: string;
        latitude: number;
        longitude: number;
        radiusMeters: number;
        allowedIpPrefix?: string;
      }
    >({
      query: (body) => ({
        url: 'api/attendance/geo-zones',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Attendance'],
    }),
    getInterviewScorecards: builder.query<InterviewScorecardDto[], string | void>({
      query: (candidateId) =>
        candidateId ? `api/recruitment/scorecards?candidateId=${candidateId}` : 'api/recruitment/scorecards',
      providesTags: ['Recruitment'],
    }),
    createInterviewScorecard: builder.mutation<
      { id: string },
      {
        candidateId: string;
        roundName: string;
        interviewerName: string;
        technicalScore: number;
        communicationScore: number;
        problemSolvingScore: number;
        recommendation: string;
        notes?: string;
      }
    >({
      query: (body) => ({
        url: 'api/recruitment/scorecards',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Recruitment'],
    }),
    getCandidateOffers: builder.query<CandidateOfferPackageDto[], string | void>({
      query: (candidateId) =>
        candidateId ? `api/recruitment/offers?candidateId=${candidateId}` : 'api/recruitment/offers',
      providesTags: ['Recruitment'],
    }),
    upsertCandidateOffer: builder.mutation<
      { id: string },
      {
        candidateId: string;
        baseSalary: number;
        variablePay: number;
        signingBonus: number;
        proposedJoiningDate: string;
        sendImmediately?: boolean;
        preBoardingProgressPercent?: number;
        preBoardingNotes?: string;
      }
    >({
      query: (body) => ({
        url: 'api/recruitment/offers',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Recruitment'],
    }),
    respondToCandidateOffer: builder.mutation<
      { id: string; status: string },
      { id: string; accept: boolean; signatureName?: string; comments?: string; preBoardingProgressPercent?: number }
    >({
      query: ({ id, ...body }) => ({
        url: `api/recruitment/offers/${id}/respond`,
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Recruitment'],
    }),
    getCandidateBgvChecks: builder.query<CandidateBgvCheckDto[], string | void>({
      query: (candidateId) =>
        candidateId ? `api/recruitment/bgv?candidateId=${candidateId}` : 'api/recruitment/bgv',
      providesTags: ['Recruitment'],
    }),
    initiateCandidateBgv: builder.mutation<{ added: number }, { candidateId: string; vendorName?: string }>({
      query: ({ candidateId, vendorName }) => ({
        url: `api/recruitment/candidates/${candidateId}/bgv/initiate`,
        method: 'POST',
        body: { vendorName: vendorName || 'Checkr Enterprise' },
      }),
      invalidatesTags: ['Recruitment'],
    }),
    updateBgvCheck: builder.mutation<{ id: string; status: string }, { id: string; status: string; remarks?: string }>({
      query: ({ id, ...body }) => ({
        url: `api/recruitment/bgv/${id}`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: ['Recruitment'],
    }),
    getMeritNominations: builder.query<MeritNominationDto[], string | void>({
      query: (cycleLabel) =>
        cycleLabel ? `api/performance/merit-cycles?cycleLabel=${encodeURIComponent(cycleLabel)}` : 'api/performance/merit-cycles',
      providesTags: ['Performance'],
    }),
    createMeritNomination: builder.mutation<
      { id: string },
      {
        employeeId: string;
        cycleLabel: string;
        meritIncreasePercent: number;
        bonusAmount: number;
        compaRatioPercent: number;
        calibrationRating: number;
        justification: string;
      }
    >({
      query: (body) => ({
        url: 'api/performance/merit-cycles',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Performance'],
    }),
    applyMeritNomination: builder.mutation<{ id: string; status: string }, { id: string; approveAndApply: boolean }>({
      query: ({ id, approveAndApply }) => ({
        url: `api/performance/merit-cycles/${id}/apply`,
        method: 'POST',
        body: { approveAndApply },
      }),
      invalidatesTags: ['Performance', 'Employees', 'Payroll', 'Dashboard', 'Compensation', 'AuditLogs'],
    }),
    getPipPlans: builder.query<PipPlanDto[], string | void>({
      query: (employeeId) =>
        employeeId ? `api/performance/pips?employeeId=${employeeId}` : 'api/performance/pips',
      providesTags: ['Performance'],
    }),
    createPipPlan: builder.mutation<
      { id: string },
      {
        employeeId: string;
        coachEmployeeId?: string;
        title: string;
        durationDays: number;
        startDate: string;
        milestonesSummary: string;
      }
    >({
      query: (body) => ({
        url: 'api/performance/pips',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Performance'],
    }),
    updatePipPlan: builder.mutation<
      { id: string; status: string },
      { id: string; progressPercent: number; status: string; outcomeNotes?: string }
    >({
      query: ({ id, ...body }) => ({
        url: `api/performance/pips/${id}`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: ['Performance'],
    }),
    getLegalEntities: builder.query<LegalEntityDto[], void>({
      query: () => 'api/departments/legal-entities',
      providesTags: ['Departments'],
    }),
    createLegalEntity: builder.mutation<
      { id: string },
      {
        code: string;
        name: string;
        country: string;
        currency: string;
        costCenterCode: string;
        taxRegistrationId?: string;
      }
    >({
      query: (body) => ({
        url: 'api/departments/legal-entities',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Departments'],
    }),
    getEmployeeJobChanges: builder.query<EmployeeJobChangeDto[], string | void>({
      query: (employeeId) =>
        employeeId ? `api/employees/job-history?employeeId=${employeeId}` : 'api/employees/job-history',
      providesTags: ['Employees', 'Timeline'],
    }),
    recordEmployeeJobChange: builder.mutation<
      { id: string },
      {
        employeeId: string;
        changeType: string;
        newRole: string;
        newDepartmentId?: string;
        newLocation?: string;
        costCenterCode: string;
        effectiveDate: string;
        reason: string;
      }
    >({
      query: ({ employeeId, ...body }) => ({
        url: `api/employees/${employeeId}/job-changes`,
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Employees', 'Departments', 'OrgHierarchy', 'Timeline', 'Dashboard', 'AuditLogs'],
    }),
    getContingentContractors: builder.query<ContingentContractorDto[], void>({
      query: () => 'api/departments/contractors',
      providesTags: ['Departments'],
    }),
    createContingentContractor: builder.mutation<
      { id: string },
      {
        contractorCode: string;
        fullName: string;
        agencyName: string;
        email: string;
        specialtyRole: string;
        departmentId?: string;
        hourlyOrDailyRate: number;
        rateUnit: string;
        startDate: string;
        contractEndDate: string;
      }
    >({
      query: (body) => ({
        url: 'api/departments/contractors',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Departments'],
    }),
    updateContractorStatus: builder.mutation<
      { id: string; status: string },
      { id: string; status?: string; extendDays?: number }
    >({
      query: ({ id, ...body }) => ({
        url: `api/departments/contractors/${id}`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: ['Departments'],
    }),
    getSocialFeed: builder.query<SocialFeedItemDto[], void>({
      query: () => 'api/engagement/social-feed',
      providesTags: ['Engagement', 'Helpdesk'],
    }),
    reactToSocialFeed: builder.mutation<
      { id: string },
      { targetType: string; targetKey: string; reactionType: 'Celebrate' | 'Like' | 'Insightful'; commentText?: string }
    >({
      query: (body) => ({
        url: 'api/engagement/social-feed/react',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Engagement'],
    }),
    getHrWikiArticles: builder.query<HrWikiArticleDto[], { search?: string; category?: string } | void>({
      query: (params) => {
        const sp = new URLSearchParams();
        if (params?.search) sp.set('search', params.search);
        if (params?.category && params.category !== 'All') sp.set('category', params.category);
        const qs = sp.toString();
        return qs ? `api/helpdesk/wiki?${qs}` : 'api/helpdesk/wiki';
      },
      providesTags: ['Helpdesk'],
    }),
    createHrWikiArticle: builder.mutation<
      { id: string },
      { title: string; category: string; summary: string; contentBody: string }
    >({
      query: (body) => ({
        url: 'api/helpdesk/wiki',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Helpdesk'],
    }),
    voteWikiHelpful: builder.mutation<{ id: string; helpfulVotes: number }, string>({
      query: (id) => ({
        url: `api/helpdesk/wiki/${id}/helpful`,
        method: 'POST',
      }),
      invalidatesTags: ['Helpdesk'],
    }),
    getDocumentESignPackets: builder.query<DocumentESignPacketDto[], string | void>({
      query: (employeeId) =>
        employeeId ? `api/documents/esign?employeeId=${employeeId}` : 'api/documents/esign',
      providesTags: [{ type: 'Documents', id: 'LIST' }],
    }),
    createDocumentESignPacket: builder.mutation<
      { id: string },
      { employeeId: string; title: string; documentCategory: string; notes?: string }
    >({
      query: (body) => ({
        url: 'api/documents/esign',
        method: 'POST',
        body,
      }),
      invalidatesTags: [{ type: 'Documents', id: 'LIST' }],
    }),
    signDocumentPacket: builder.mutation<
      { id: string; status: string },
      { id: string; accept: boolean; signatureText?: string }
    >({
      query: ({ id, ...body }) => ({
        url: `api/documents/esign/${id}/sign`,
        method: 'POST',
        body,
      }),
      invalidatesTags: [{ type: 'Documents', id: 'LIST' }],
    }),
    getFlightRiskReport: builder.query<FlightRiskReportDto, string | void>({
      query: (departmentName) =>
        departmentName && departmentName !== 'All'
          ? `api/analytics/flight-risk?departmentName=${encodeURIComponent(departmentName)}`
          : 'api/analytics/flight-risk',
      providesTags: ['Dashboard', 'Employees', 'Performance', 'Compensation'],
    }),
    createAttritionIntervention: builder.mutation<
      { id: string },
      {
        employeeId: string;
        riskScoreAtCreation: number;
        riskTierAtCreation: string;
        actionType: string;
        targetDate: string;
        notes: string;
      }
    >({
      query: (body) => ({
        url: 'api/analytics/flight-risk/interventions',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Dashboard', 'Employees'],
    }),
    updateAttritionInterventionStatus: builder.mutation<
      { id: string; status: string },
      { id: string; status: string; notes?: string }
    >({
      query: ({ id, ...body }) => ({
        url: `api/analytics/flight-risk/interventions/${id}`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: ['Dashboard', 'Employees'],
    }),
    getPlatformTenants: builder.query<PlatformTenantDto[], void>({
      query: () => 'api/platform/tenants',
      providesTags: ['PlatformTenants'],
    }),
    provisionTenant: builder.mutation<
      { id: string },
      {
        name: string;
        slug: string;
        primaryDomain?: string | null;
        planTier: string;
        maxEmployees: number;
        enabledModules: string[];
        adminFullName: string;
        adminUsername: string;
        adminEmail: string;
        adminPassword: string;
      }
    >({
      query: (body) => ({
        url: 'api/platform/tenants',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['PlatformTenants'],
    }),
    updateTenant: builder.mutation<
      void,
      {
        id: string;
        planTier?: string;
        maxEmployees?: number;
        status?: string;
        enabledModules?: string[];
      }
    >({
      query: ({ id, ...body }) => ({
        url: `api/platform/tenants/${id}`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: ['PlatformTenants'],
    }),
    impersonateTenant: builder.mutation<LoginResultDto, string>({
      query: (id) => ({
        url: `api/platform/tenants/${id}/impersonate`,
        method: 'POST',
      }),
    }),
  }),
});

export const {
  useLoginMutation,
  useBeginTwoFactorSetupMutation,
  useVerifyTwoFactorSetupMutation,
  useDisableTwoFactorMutation,
  useGetSessionsQuery,
  useRevokeSessionMutation,
  useRevokeAllSessionsMutation,
  useGetCurrentUserQuery,
  useLogoutMutation,
  useChangePasswordMutation,
  useGetTeamScopeQuery,
  useGetWorkspaceContextQuery,
  useUpdateOrganizationPolicyMutation,
  useEvaluateWorkspaceRulesMutation,
  useValidateWorkspaceRulesMutation,
  useGetDashboardQuery,
  useGetExecutiveAnalyticsQuery,
  useGetGlobalFootprintQuery,
  useGetOffboardingImpactMutation,
  useGetDepartmentsQuery,
  useCreateDepartmentMutation,
  useUpdateDepartmentMutation,
  useGetEmployeesQuery,
  useGetOrgHierarchyQuery,
  useGetEmployeeOnboardingQuery,
  useToggleOnboardingTaskMutation,
  useGetEmployeeTimelineQuery,
  useCreateEmployeeMutation,
  useUpdateEmployeeMutation,
  useOffboardEmployeeMutation,
  useUploadEmployeeAvatarMutation,
  useDeleteEmployeeAvatarMutation,
  useGetLeaveRequestsQuery,
  useSubmitLeaveRequestMutation,
  useDecideLeaveRequestMutation,
  useGetPayrollRecordsQuery,
  useRunMonthlyPayrollMutation,
  useDisbursePayrollRecordMutation,
  useGetTaxDeclarationsQuery,
  useSubmitTaxDeclarationMutation,
  useVerifyTaxDeclarationMutation,
  useGetSalaryLoansQuery,
  useRequestSalaryLoanMutation,
  useDecideSalaryLoanMutation,
  useGetFinalSettlementsQuery,
  useGenerateFinalSettlementMutation,
  useUpdateFinalSettlementStatusMutation,
  useGetRolesQuery,
  useGetPermissionsQuery,
  useCreateRoleMutation,
  useUpdateRoleMutation,
  useDeleteRoleMutation,
  useGetUsersQuery,
  useCreateUserMutation,
  useUpdateUserMutation,
  useToggleUserStatusMutation,
  useDeleteUserMutation,
  useGetAttendanceLogsQuery,
  useClockInMutation,
  useClockOutMutation,
  useLogTimesheetMutation,
  useGetRegularizationsQuery,
  useSubmitRegularizationMutation,
  useDecideRegularizationMutation,
  useGetCompOffCreditsQuery,
  useSubmitCompOffMutation,
  useDecideCompOffMutation,
  useGetHolidaysQuery,
  useCreateHolidayMutation,
  useDeleteHolidayMutation,
  useGetEmployeeDocumentsQuery,
  useGetDocumentVaultQuery,
  useUploadVaultDocumentMutation,
  useReviewDocumentMutation,
  useFetchDocumentContentMutation,
  useDeleteVaultDocumentMutation,
  useUploadEmployeeDocumentMutation,
  useDownloadEmployeeDocumentMutation,
  useDeleteEmployeeDocumentMutation,
  useGetCompensationHistoryQuery,
  useGetAuditLogsQuery,
  useExportAuditCsvMutation,
  useGetMyNotificationsQuery,
  useMarkNotificationReadMutation,
  useMarkAllNotificationsReadMutation,
  useDismissNotificationMutation,
  useRunComplianceSweepMutation,
  useExportPayrollCsvMutation,
  useGetExpenseClaimsQuery,
  useSubmitExpenseClaimMutation,
  useDecideExpenseClaimMutation,
  useFetchExpenseReceiptMutation,
  useGetJobRequisitionsQuery,
  useCreateJobRequisitionMutation,
  useUpdateRequisitionStatusMutation,
  useGetCandidatesQuery,
  useCreateCandidateMutation,
  useMoveCandidateStageMutation,
  useConvertCandidateToEmployeeMutation,
  useFetchCandidateResumeMutation,
  useGetPerformanceGoalsQuery,
  useCreatePerformanceGoalMutation,
  useUpdatePerformanceGoalMutation,
  useGetPerformanceReviewsQuery,
  useCreatePerformanceReviewMutation,
  useSubmitSelfReviewMutation,
  useCompleteManagerReviewMutation,
  useImportEmployeesCsvMutation,
  useDownloadReportCsvMutation,
  useGetSystemHealthQuery,
  useGetLifecycleTasksQuery,
  useCreateLifecycleTaskMutation,
  useGenerateOffboardingChecklistMutation,
  useGetAssetsQuery,
  useCreateAssetMutation,
  useAssignAssetMutation,
  useReturnAssetMutation,
  useUpdateAssetStatusMutation,
  useGetHrTicketsQuery,
  useCreateHrTicketMutation,
  useUpdateHrTicketMutation,
  useGetAnnouncementsQuery,
  useCreateAnnouncementMutation,
  useDeleteAnnouncementMutation,
  useGetBenefitPlansQuery,
  useCreateBenefitPlanMutation,
  useGetBenefitEnrollmentsQuery,
  useEnrollBenefitMutation,
  useGetCompensationTimelineQuery,
  useGetShiftsQuery,
  useCreateShiftMutation,
  useGetShiftSwapsQuery,
  useRequestShiftSwapMutation,
  useDecideShiftSwapMutation,
  useGetTrainingCoursesQuery,
  useCreateTrainingCourseMutation,
  useGetTrainingEnrollmentsQuery,
  useEnrollTrainingCourseMutation,
  useCompleteTrainingEnrollmentMutation,
  useFetchVerificationLetterHtmlMutation,
  useFetchOfferLetterHtmlMutation,
  useGetPulseSurveysQuery,
  useCreatePulseSurveyMutation,
  useSubmitPulseResponseMutation,
  useGetPeerKudosQuery,
  useSendPeerKudoMutation,
  useGetDepartmentBudgetsQuery,
  useUpsertDepartmentBudgetMutation,
  useGetWebhookSubscriptionsQuery,
  useGetWebhookDeliveriesQuery,
  useCreateWebhookSubscriptionMutation,
  useToggleWebhookSubscriptionMutation,
  useDeleteWebhookSubscriptionMutation,
  useSendTestWebhookMutation,
  useGetProjectsQuery,
  useGetResourcePoolQuery,
  useCreateProjectMutation,
  useUpdateProjectStatusMutation,
  useAssignProjectResourceMutation,
  useReleaseProjectAllocationMutation,
  useGetProjectTimesheetsQuery,
  useGetProjectUtilizationQuery,
  useSubmitProjectTimesheetMutation,
  useDecideProjectTimesheetMutation,
  useGetEmployeeSkillsQuery,
  useGetBenchSkillMatchesQuery,
  useUpsertEmployeeSkillMutation,
  useVerifyEmployeeSkillMutation,
  useDeleteEmployeeSkillMutation,
  useGetTravelRequestsQuery,
  useGetTravelRatesQuery,
  useSubmitTravelRequestMutation,
  useDecideTravelRequestMutation,
  useGetSuccessionPlansQuery,
  useUpsertSuccessionPlanMutation,
  useDeleteSuccessionPlanMutation,
  useGetOneOnOneMeetingsQuery,
  useCreateOneOnOneMutation,
  useCompleteOneOnOneMutation,
  useGetFeedback360Query,
  useSubmitFeedback360Mutation,
  useGetApprovalDelegationsQuery,
  useCreateApprovalDelegationMutation,
  useRevokeApprovalDelegationMutation,
  useRunLeaveYearEndRolloverMutation,
  useGetAttendancePunchesQuery,
  useRecordAttendancePunchMutation,
  useGetOfficeGeoZonesQuery,
  useCreateOfficeGeoZoneMutation,
  useGetInterviewScorecardsQuery,
  useCreateInterviewScorecardMutation,
  useGetCandidateOffersQuery,
  useUpsertCandidateOfferMutation,
  useRespondToCandidateOfferMutation,
  useGetCandidateBgvChecksQuery,
  useInitiateCandidateBgvMutation,
  useUpdateBgvCheckMutation,
  useGetMeritNominationsQuery,
  useCreateMeritNominationMutation,
  useApplyMeritNominationMutation,
  useGetPipPlansQuery,
  useCreatePipPlanMutation,
  useUpdatePipPlanMutation,
  useGetLegalEntitiesQuery,
  useCreateLegalEntityMutation,
  useGetEmployeeJobChangesQuery,
  useRecordEmployeeJobChangeMutation,
  useGetContingentContractorsQuery,
  useCreateContingentContractorMutation,
  useUpdateContractorStatusMutation,
  useGetSocialFeedQuery,
  useReactToSocialFeedMutation,
  useGetHrWikiArticlesQuery,
  useCreateHrWikiArticleMutation,
  useVoteWikiHelpfulMutation,
  useGetDocumentESignPacketsQuery,
  useCreateDocumentESignPacketMutation,
  useSignDocumentPacketMutation,
  useGetFlightRiskReportQuery,
  useCreateAttritionInterventionMutation,
  useUpdateAttritionInterventionStatusMutation,
  useDiscoverTenantMutation,
  useGetPlatformTenantsQuery,
  useProvisionTenantMutation,
  useUpdateTenantMutation,
  useImpersonateTenantMutation,
} = hrmsApi;

import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Award,
  Briefcase,
  Building2,
  CalendarCheck,
  CalendarDays,
  CalendarPlus,
  CalendarRange,
  Clock,
  FolderKanban,
  FolderLock,
  Globe,
  GraduationCap,
  HeartHandshake,
  History,
  Laptop,
  LayoutDashboard,
  LifeBuoy,
  ListChecks,
  LogOut,
  Moon,
  Network,
  Palette,
  PiggyBank,
  Receipt,
  ShieldCheck,
  SlidersHorizontal,
  Sun,
  Target,
  Upload,
  User,
  UserCog,
  UserPlus,
  Users,
  Wallet,
  Webhook,
} from 'lucide-react';
import {
  Alert,
  Avatar,
  Badge,
  BulkImportModal,
  Button,
  Card,
  ChangePasswordModal,
  CommandPalette,
  CommandPaletteTrigger,
  ConfirmDialog,
  DetailList,
  DocumentPreviewModal,
  Drawer,
  Modal,
  Navbar,
  NotificationBell,
  NotificationCenterDrawer,
  PageHeader,
  SelectField,
  SidebarNav,
  Spinner,
  Switch,
  TextField,
  Toast,
  UserProfileCard,
  applyGlobalFont,
  applyGlobalPalette,
  applyGlobalTextSize,
  getColorPaletteMeta,
  getTextSizeMeta,
  loadFontFamily,
  useModal,
  type BulkImportPreviewResult,
  type CommandPaletteItem,
  type ThemeTone,
  type LoginCredentials,
} from '@oceanslate/ui';
import {
  getApiErrorMessage,
  hrmsApi,
  useChangePasswordMutation,
  useClockInMutation,
  useClockOutMutation,
  useCreateAttritionInterventionMutation,
  useCreateDepartmentMutation,
  useDecideLeaveRequestMutation,
  useDeleteVaultDocumentMutation,
  useDiscoverTenantMutation,
  useDismissNotificationMutation,
  useDownloadEmployeeDocumentMutation,
  useDownloadReportCsvMutation,
  useExportPayrollCsvMutation,
  useFetchDocumentContentMutation,
  useFetchExpenseReceiptMutation,
  useFetchOfferLetterHtmlMutation,
  useFetchVerificationLetterHtmlMutation,
  useGetAttendanceLogsQuery,
  useGetAnnouncementsQuery,
  useGetAuditLogsQuery,
  useGetCandidatesQuery,
  useGetCurrentUserQuery,
  useGetDashboardQuery,
  useGetDepartmentsQuery,
  useGetDocumentVaultQuery,
  useGetEmployeeOnboardingQuery,
  useGetEmployeesQuery,
  useGetExecutiveAnalyticsQuery,
  useGetExpenseClaimsQuery,
  useGetFlightRiskReportQuery,
  useGetGlobalFootprintQuery,
  useGetHolidaysQuery,
  useGetJobRequisitionsQuery,
  useGetLeaveRequestsQuery,
  useGetMyNotificationsQuery,
  useGetOffboardingImpactMutation,
  useGetOrgHierarchyQuery,
  useGetPayrollRecordsQuery,
  useGetPerformanceGoalsQuery,
  useGetPerformanceReviewsQuery,
  useGetPermissionsQuery,
  useGetRolesQuery,
  useGetSystemHealthQuery,
  useGetTeamScopeQuery,
  useGetUsersQuery,
  useGetWorkspaceContextQuery,
  useImportEmployeesCsvMutation,
  useLoginMutation,
  useLogoutMutation,
  useMarkAllNotificationsReadMutation,
  useMarkNotificationReadMutation,
  useOffboardEmployeeMutation,
  useReviewDocumentMutation,
  useRunComplianceSweepMutation,
  useRunMonthlyPayrollMutation,
  useSubmitLeaveRequestMutation,
  useUpdateAttritionInterventionStatusMutation,
  useUpdateDepartmentMutation,
  useUploadEmployeeAvatarMutation,
  type DepartmentDto,
  type EmployeeDocumentDto,
  type EmployeeDto,
  type ExpenseClaimDto,
  type OffboardingImpactItemDto,
  type UserAccountDto,
} from './store/hrmsApi';
import { buildGeoAnalytics } from './utils/geoMapping';
import {
  MONTH_OPTIONS,
  VALID_HRMS_SECTIONS,
  isoDateOffset,
  mapOrgTree,
} from './utils/hrmsHelpers';
import { LoginScreen } from './features/auth/LoginScreen';
import { SecuritySettingsPanel } from './features/auth/SecuritySettingsPanel';
import { useAppDispatch, useAppSelector } from './store/hooks';

const AppearanceWorkspace = lazy(() =>
  import('./features/appearance/AppearanceWorkspace').then((m) => ({
    default: m.AppearanceWorkspace,
  }))
);
const AssetsWorkspace = lazy(() =>
  import('./features/assets/AssetsWorkspace').then((m) => ({ default: m.AssetsWorkspace }))
);
const AttendanceWorkspace = lazy(() =>
  import('./features/attendance/AttendanceAndHolidaysWorkspaces').then((m) => ({
    default: m.AttendanceWorkspace,
  }))
);
const AuditWorkspace = lazy(() =>
  import('./features/audit/AuditWorkspace').then((m) => ({ default: m.AuditWorkspace }))
);
const BenefitsWorkspace = lazy(() =>
  import('./features/benefits/BenefitsWorkspace').then((m) => ({ default: m.BenefitsWorkspace }))
);
const BudgetsWorkspace = lazy(() =>
  import('./features/budgets/BudgetsWorkspace').then((m) => ({ default: m.BudgetsWorkspace }))
);
const DepartmentsWorkspace = lazy(() =>
  import('./features/employees/OrgAndDepartmentsWorkspaces').then((m) => ({
    default: m.DepartmentsWorkspace,
  }))
);
const DocumentsWorkspace = lazy(() =>
  import('./features/documents/DocumentsWorkspace').then((m) => ({
    default: m.DocumentsWorkspace,
  }))
);
const EmployeeModalsAndDrawer = lazy(() =>
  import('./features/employees/EmployeeModalsAndDrawer').then((m) => ({
    default: m.EmployeeModalsAndDrawer,
  }))
);
const EmployeesGridWorkspace = lazy(() =>
  import('./features/employees/EmployeesGridWorkspace').then((m) => ({
    default: m.EmployeesGridWorkspace,
  }))
);
const EngagementWorkspace = lazy(() =>
  import('./features/engagement/EngagementWorkspace').then((m) => ({
    default: m.EngagementWorkspace,
  }))
);
const ExpensesWorkspace = lazy(() =>
  import('./features/expenses/ExpensesWorkspace').then((m) => ({
    default: m.ExpensesWorkspace,
  }))
);
const HelpdeskWorkspace = lazy(() =>
  import('./features/helpdesk/HelpdeskWorkspace').then((m) => ({ default: m.HelpdeskWorkspace }))
);
const HolidaysWorkspace = lazy(() =>
  import('./features/attendance/AttendanceAndHolidaysWorkspaces').then((m) => ({
    default: m.HolidaysWorkspace,
  }))
);
const LeavesWorkspace = lazy(() =>
  import('./features/leaves/LeavesWorkspace').then((m) => ({ default: m.LeavesWorkspace }))
);
const LifecycleWorkspace = lazy(() =>
  import('./features/lifecycle/LifecycleWorkspace').then((m) => ({
    default: m.LifecycleWorkspace,
  }))
);
const MyWorkspaceView = lazy(() =>
  import('./features/my-workspace/MyWorkspaceView').then((m) => ({
    default: m.MyWorkspaceView,
  }))
);
const OrgWorkspace = lazy(() =>
  import('./features/employees/OrgAndDepartmentsWorkspaces').then((m) => ({
    default: m.OrgWorkspace,
  }))
);
const OverviewWorkspace = lazy(() =>
  import('./features/overview/OverviewWorkspace').then((m) => ({ default: m.OverviewWorkspace }))
);
const PayrollWorkspace = lazy(() =>
  import('./features/payroll/PayrollWorkspace').then((m) => ({ default: m.PayrollWorkspace }))
);
const PerformanceWorkspace = lazy(() =>
  import('./features/performance/PerformanceWorkspace').then((m) => ({
    default: m.PerformanceWorkspace,
  }))
);
const PlatformTenantsWorkspace = lazy(() =>
  import('./features/platform/PlatformTenantsWorkspace').then((m) => ({
    default: m.PlatformTenantsWorkspace,
  }))
);
const ProjectsWorkspace = lazy(() =>
  import('./features/projects/ProjectsWorkspace').then((m) => ({
    default: m.ProjectsWorkspace,
  }))
);
const RecruitmentWorkspace = lazy(() =>
  import('./features/recruitment/RecruitmentWorkspace').then((m) => ({
    default: m.RecruitmentWorkspace,
  }))
);
const RolesWorkspace = lazy(() =>
  import('./features/users/UsersAndRolesWorkspaces').then((m) => ({ default: m.RolesWorkspace }))
);
const ShiftsWorkspace = lazy(() =>
  import('./features/shifts/ShiftsWorkspace').then((m) => ({ default: m.ShiftsWorkspace }))
);
const TrainingWorkspace = lazy(() =>
  import('./features/training/TrainingWorkspace').then((m) => ({ default: m.TrainingWorkspace }))
);
const UsersWorkspace = lazy(() =>
  import('./features/users/UsersAndRolesWorkspaces').then((m) => ({ default: m.UsersWorkspace }))
);
const WebhooksWorkspace = lazy(() =>
  import('./features/webhooks/WebhooksWorkspace').then((m) => ({ default: m.WebhooksWorkspace }))
);
const WorkspacePolicyWorkspace = lazy(() =>
  import('./features/settings/WorkspacePolicyWorkspace').then((m) => ({
    default: m.WorkspacePolicyWorkspace,
  }))
);
import { useRealtimeNotifications } from './hooks/useRealtimeNotifications';
import { clearAuth, returnToPlatformSession, setCredentials, setCurrentUser } from './store/authSlice';
import {
  clearToast,
  setInspectedEmployeeId,
  setSection,
  setSidebarCollapsed,
  showToast,
  toggleTheme,
  type HrmsSectionId,
} from './store/uiSlice';

export function App() {
  const dispatch = useAppDispatch();
  const location = useLocation();
  const navigate = useNavigate();
  const {
    section,
    theme,
    fontKey,
    textSize,
    paletteKey,
    navbarTheme,
    navbarImageUrl,
    sidebarCollapsed,
    inspectedEmployeeId,
    toast,
  } = useAppSelector((s) => s.ui);
  const { accessToken, user: currentUser, platformReturnSession } = useAppSelector((s) => s.auth);
  const activePaletteMeta = useMemo(() => getColorPaletteMeta(paletteKey), [paletteKey]);
  const activeTextSizeMeta = useMemo(() => getTextSizeMeta(textSize), [textSize]);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);

  const now = useMemo(() => new Date(), []);
  const [payrollYear, setPayrollYear] = useState<number>(now.getFullYear());
  const [payrollMonth, setPayrollMonth] = useState<number>(now.getMonth() + 1);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [twoFactorChallenge, setTwoFactorChallenge] = useState<{
    required: boolean;
    hint: string | null;
  }>({ required: false, hint: null });
  const [accountDrawerOpen, setAccountDrawerOpen] = useState(false);
  const accountAvatarInputRef = useRef<HTMLInputElement>(null);

  const isAuthenticated = Boolean(accessToken);
  useRealtimeNotifications(isAuthenticated);
  const [fetchVerificationLetterHtml] = useFetchVerificationLetterHtmlMutation();
  const [fetchOfferLetterHtml] = useFetchOfferLetterHtmlMutation();

  const openHtmlLetterPrint = (html: string) => {
    if (typeof window === 'undefined') return;
    const win = window.open('', '_blank', 'width=820,height=720');
    if (!win) return;
    win.document.open();
    win.document.write(html);
    win.document.close();
    win.focus();
  };

  const handlePrintVerificationLetter = async (employeeId: string) => {
    try {
      const res = await fetchVerificationLetterHtml(employeeId).unwrap();
      openHtmlLetterPrint(res.html);
    } catch (err) {
      dispatch(
        showToast({
          title: 'Letter Generation Failed',
          body: getApiErrorMessage(err, 'Unable to open employment verification letter.'),
          tone: 'danger',
        })
      );
    }
  };

  const handlePrintOfferLetter = async (candidateId: string) => {
    try {
      const res = await fetchOfferLetterHtml(candidateId).unwrap();
      openHtmlLetterPrint(res.html);
    } catch (err) {
      dispatch(
        showToast({
          title: 'Offer Letter Failed',
          body: getApiErrorMessage(err, 'Unable to open candidate offer letter.'),
          tone: 'danger',
        })
      );
    }
  };

  const userPermissions = useMemo(
    () => new Set((currentUser?.permissions ?? []).map((p) => p.toLowerCase())),
    [currentUser?.permissions]
  );
  const hasPermission = (code: string) => userPermissions.has(code.toLowerCase());
  const hasAnyPermission = (...codes: string[]) => codes.some((c) => hasPermission(c));

  const canViewEmployees = hasAnyPermission('employees.view', 'employees.manage');
  const canManageEmployees = hasPermission('employees.manage');
  const canManageTeam = hasPermission('team.manage');
  const canManageDepartments = hasPermission('departments.manage');
  const canManageProjects = hasAnyPermission('projects.manage', 'departments.manage', 'employees.manage');
  const canAssignProjects = hasAnyPermission('projects.manage', 'departments.manage', 'employees.manage', 'team.manage');
  const canManageRecruitment = hasAnyPermission('recruitment.manage', 'employees.manage');
  const canManagePerformance = hasAnyPermission('performance.manage', 'employees.manage', 'team.manage');
  const canManageAssets = hasAnyPermission('assets.manage', 'employees.manage');
  const canManageHelpdesk = hasAnyPermission('helpdesk.manage', 'employees.manage');
  const canManageBenefits = hasAnyPermission('benefits.manage', 'payroll.run', 'employees.manage');
  const canManageShifts = hasAnyPermission('shifts.manage', 'employees.manage', 'team.manage');
  const canManageTraining = hasAnyPermission('training.manage', 'employees.manage', 'team.manage');
  const canManageEngagement = hasAnyPermission('engagement.manage', 'employees.manage');
  const canApproveLeave = hasAnyPermission('leaves.approve', 'team.manage');
  const canSubmitLeave = hasAnyPermission('leaves.submit', 'leaves.approve', 'team.manage');
  const canViewOrgPayroll = hasAnyPermission('payroll.view', 'payroll.run');
  const canRunPayroll = hasPermission('payroll.run');
  const canViewBudgets = hasAnyPermission('budgets.manage', 'payroll.view', 'payroll.run', 'departments.manage');
  const canManageBudgets = hasAnyPermission('budgets.manage', 'payroll.run', 'departments.manage');
  const canManageWebhooks = hasAnyPermission('webhooks.manage', 'policy.manage');
  const canApproveExpenses = hasAnyPermission('expenses.approve', 'payroll.run', 'employees.manage', 'team.manage');
  const canSubmitExpenses = hasAnyPermission('expenses.submit', 'expenses.approve', 'team.manage');
  const canManagePolicy = hasPermission('policy.manage');
  const canManageUsers = hasPermission('users.manage');
  const canManageRoles = hasPermission('roles.manage');
  const canViewAudit = hasPermission('audit.view');
  const isPlatformMode = Boolean(currentUser?.isPlatformAdmin);
  const isTenantMode = isAuthenticated && !isPlatformMode;
  const canManagePlatform = hasPermission('platform.tenants.manage') || isPlatformMode;
  const enabledModulesList = currentUser?.enabledModules ?? [];
  const enabledModuleSet = useMemo(
    () => new Set(enabledModulesList.map((m) => m.toLowerCase())),
    [enabledModulesList]
  );
  const isModuleEnabled = (name: string) =>
    enabledModulesList.length === 0 || enabledModuleSet.has(name.toLowerCase());
  const modulePayrollEnabled = isModuleEnabled('Payroll');
  const moduleRecruitmentEnabled = isModuleEnabled('Recruitment');
  const modulePerformanceEnabled = isModuleEnabled('Performance');
  const moduleAttendanceEnabled = isModuleEnabled('Attendance');
  const moduleLeavesEnabled = isModuleEnabled('Leaves');
  const moduleProjectsEnabled = isModuleEnabled('Projects');
  const moduleAttritionEnabled = isModuleEnabled('Attrition Radar');
  const canViewOrgDashboard = hasAnyPermission(
    'employees.manage',
    'departments.manage',
    'leaves.approve',
    'payroll.view',
    'payroll.run',
    'policy.manage',
    'users.manage',
    'roles.manage',
    'audit.view'
  );

  const [login, { isLoading: loggingIn }] = useLoginMutation();
  const [discoverTenant] = useDiscoverTenantMutation();
  const [logout] = useLogoutMutation();
  const [changePassword, { isLoading: changingPassword }] = useChangePasswordMutation();
  const [changePasswordOpen, setChangePasswordOpen] = useState(false);
  const [changePasswordError, setChangePasswordError] = useState<string | null>(null);
  const {
    data: verifiedUser,
    error: currentUserError,
    isFetching: verifyingSession,
  } = useGetCurrentUserQuery(undefined, { skip: !accessToken });
  const { data: teamScopeData } = useGetTeamScopeQuery(undefined, {
    skip: !isAuthenticated || !currentUser?.employeeId,
  });
  const teamEmployeeIds = teamScopeData?.teamEmployeeIds ?? [];
  const teamEmployeeSet = useMemo(() => new Set(teamEmployeeIds), [teamEmployeeIds]);
  const { data: auditLogs = [], isLoading: loadingAudit, refetch: refetchAudit } = useGetAuditLogsQuery(
    undefined,
    { skip: !isAuthenticated || !canViewAudit }
  );
  const [exportPayrollCsv, { isLoading: exportingPayroll }] = useExportPayrollCsvMutation();
  const { data: expenseClaims = [], isLoading: loadingExpenses } = useGetExpenseClaimsQuery(
    undefined,
    { skip: !isAuthenticated || (!canSubmitExpenses && !canApproveExpenses) }
  );
  const [fetchExpenseReceipt] = useFetchExpenseReceiptMutation();

  const { data: jobRequisitions = [] } = useGetJobRequisitionsQuery(undefined, {
    skip: !isAuthenticated || !canManageRecruitment,
  });
  const { data: candidates = [], isLoading: loadingCandidates } = useGetCandidatesQuery(undefined, {
    skip: !isAuthenticated || !canManageRecruitment,
  });

  const { data: performanceGoals = [], isLoading: loadingGoals } = useGetPerformanceGoalsQuery(undefined, {
    skip: !isAuthenticated || (!canManagePerformance && !currentUser?.employeeId),
  });
  const { data: performanceReviews = [], isLoading: loadingReviews } = useGetPerformanceReviewsQuery(undefined, {
    skip: !isAuthenticated || (!canManagePerformance && !currentUser?.employeeId),
  });
  const [submitExpenseTrigger, setSubmitExpenseTrigger] = useState(0);
  const [newReqTrigger, setNewReqTrigger] = useState(0);
  const [addCandidateTrigger, setAddCandidateTrigger] = useState(0);
  const [addGoalTrigger, setAddGoalTrigger] = useState(0);
  const [startReviewTrigger, setStartReviewTrigger] = useState(0);
  const [importEmployeesCsv] = useImportEmployeesCsvMutation();
  const [downloadReportCsv, { isLoading: downloadingReport }] = useDownloadReportCsvMutation();
  const {
    data: systemHealth,
    isFetching: checkingHealth,
    refetch: refetchHealth,
  } = useGetSystemHealthQuery(undefined, {
    skip: !isAuthenticated || !canViewAudit || section !== 'audit',
  });
  const [importCsvOpen, setImportCsvOpen] = useState(false);
  const [importCsvFile, setImportCsvFile] = useState<File | null>(null);
  const [importCsvPreview, setImportCsvPreview] = useState<BulkImportPreviewResult | null>(null);
  const [validatingCsv, setValidatingCsv] = useState(false);
  const [committingCsv, setCommittingCsv] = useState(false);

  const handleDownloadCsvReport = async (endpoint: string, fileName: string) => {
    try {
      const res = await downloadReportCsv({ endpoint, fileName }).unwrap();
      const link = document.createElement('a');
      link.href = res.blobUrl;
      link.download = res.fileName;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(res.blobUrl), 1500);
    } catch (err) {
      dispatch(showToast({ title: 'Report Failed', body: getApiErrorMessage(err), tone: 'danger' }));
    }
  };

  const handleDryRunImport = async () => {
    if (!importCsvFile) return;
    setValidatingCsv(true);
    try {
      const res = await importEmployeesCsv({ file: importCsvFile, dryRun: true }).unwrap();
      setImportCsvPreview(res);
    } catch (err) {
      dispatch(showToast({ title: 'CSV Validation Failed', body: getApiErrorMessage(err), tone: 'danger' }));
    } finally {
      setValidatingCsv(false);
    }
  };

  const handleCommitCsvImport = async () => {
    if (!importCsvFile) return;
    setCommittingCsv(true);
    try {
      const res = await importEmployeesCsv({ file: importCsvFile, dryRun: false }).unwrap();
      setImportCsvPreview(res);
      if (res.errors.length === 0) {
        setImportCsvOpen(false);
        setImportCsvFile(null);
        setImportCsvPreview(null);
        dispatch(
          showToast({
            title: 'Bulk Import Complete',
            body: `Onboarded ${res.importedCount} employee record(s) from CSV.`,
            tone: 'success',
          })
        );
      }
    } catch (err) {
      dispatch(showToast({ title: 'Import Failed', body: getApiErrorMessage(err), tone: 'danger' }));
    } finally {
      setCommittingCsv(false);
    }
  };
  const [notificationDrawerOpen, setNotificationDrawerOpen] = useState(false);
  const { data: notificationFeed, isLoading: loadingNotifications } = useGetMyNotificationsQuery(
    undefined,
    {
      skip: !isAuthenticated,
      pollingInterval: isAuthenticated ? 30000 : 0,
    }
  );
  const [markNotificationRead] = useMarkNotificationReadMutation();
  const [markAllNotificationsRead] = useMarkAllNotificationsReadMutation();
  const [dismissNotification] = useDismissNotificationMutation();
  const [runComplianceSweep, { isLoading: runningComplianceSweep }] = useRunComplianceSweepMutation();
  const notificationItems = notificationFeed?.items ?? [];
  const unreadNotifications = notificationFeed?.unreadCount ?? 0;
  const hasUrgentNotifications = useMemo(
    () => notificationItems.some((n) => !n.isRead && n.severity === 'Critical'),
    [notificationItems]
  );

  const handleRunComplianceSweep = async () => {
    try {
      const res = await runComplianceSweep().unwrap();
      dispatch(
        showToast({
          title: 'Compliance Scan Complete',
          body:
            res.alertsGenerated > 0
              ? `Generated ${res.alertsGenerated} new compliance alert(s) across documents, leave SLAs, and onboarding.`
              : `Scanned ${res.documentsChecked} document(s) and ${res.leaveRequestsChecked} pending leave(s) — no new alerts.`,
          tone: res.alertsGenerated > 0 ? 'primary' : 'success',
        })
      );
    } catch (err) {
      dispatch(showToast({ title: 'Scan Failed', body: getApiErrorMessage(err), tone: 'danger' }));
    }
  };

  const { data: workspace } = useGetWorkspaceContextQuery(undefined, { skip: !isTenantMode });
  const {
    data: dashboard,
    isLoading: loadingDash,
    error: dashError,
    refetch: refetchDash,
  } = useGetDashboardQuery(undefined, { skip: !isTenantMode });
  const { data: executiveAnalytics } = useGetExecutiveAnalyticsQuery(undefined, {
    skip: !isTenantMode || !canViewOrgDashboard,
  });
  const { data: globalFootprint } = useGetGlobalFootprintQuery(undefined, {
    skip: !isTenantMode,
  });
  const { data: flightRiskReport } = useGetFlightRiskReportQuery(undefined, {
    skip: !isTenantMode || !canViewOrgDashboard || !moduleAttritionEnabled,
  });
  const [createAttritionIntervention] = useCreateAttritionInterventionMutation();
  const [updateAttritionInterventionStatus] = useUpdateAttritionInterventionStatusMutation();
  const [fetchOffboardingImpact, { isLoading: loadingOffboardImpact }] =
    useGetOffboardingImpactMutation();
  const [offboardImpact, setOffboardImpact] = useState<OffboardingImpactItemDto[]>([]);
  const { data: departments = [] } = useGetDepartmentsQuery(undefined, {
    skip: !isTenantMode || (!canViewEmployees && !canManageDepartments),
  });
  const { data: employeesPage, isLoading: loadingEmployees } = useGetEmployeesQuery(
    { page: 1, pageSize: 100 },
    { skip: !isTenantMode || !canViewEmployees }
  );
  const { data: allEmployeesPage } = useGetEmployeesQuery(
    { page: 1, pageSize: 100, onlyActive: false },
    { skip: !isTenantMode || (!canViewEmployees && !canManageUsers) }
  );
  const { data: orgData = [] } = useGetOrgHierarchyQuery(undefined, {
    skip: !isTenantMode || !canViewEmployees,
  });
  const { data: leaveRequests = [] } = useGetLeaveRequestsQuery(undefined, {
    skip: !isTenantMode || (!canSubmitLeave && !canViewEmployees),
  });
  const { data: announcements = [] } = useGetAnnouncementsQuery(undefined, {
    skip: !isTenantMode,
  });
  const { data: attendanceLogs = [] } = useGetAttendanceLogsQuery(undefined, {
    skip: !isTenantMode,
  });
  const { data: holidays = [] } = useGetHolidaysQuery(undefined, {
    skip: !isTenantMode,
  });
  const { data: payrollRecords = [] } = useGetPayrollRecordsQuery(
    { year: payrollYear, month: payrollMonth },
    { skip: !isTenantMode || !canViewOrgPayroll }
  );
  const { data: myPayrollRecords = [] } = useGetPayrollRecordsQuery(
    { employeeId: currentUser?.employeeId ?? undefined },
    { skip: !isTenantMode || !currentUser?.employeeId }
  );
  const { data: myOnboardingTasks = [] } = useGetEmployeeOnboardingQuery(
    currentUser?.employeeId ?? '',
    { skip: !isTenantMode || !currentUser?.employeeId }
  );
  const { data: roles = [] } = useGetRolesQuery(undefined, {
    skip: !isTenantMode || (!canManageRoles && !canManageUsers),
  });
  const { data: permissionCatalog = [] } = useGetPermissionsQuery(undefined, {
    skip: !isTenantMode || !canManageRoles,
  });
  const { data: users = [] } = useGetUsersQuery(undefined, {
    skip: !isTenantMode || !canManageUsers,
  });
  const { data: documentVaultItems = [], isLoading: loadingVault } = useGetDocumentVaultQuery(
    undefined,
    {
      skip: !isTenantMode || (!canManageEmployees && !currentUser?.employeeId),
    }
  );

  const [offboardEmployee] = useOffboardEmployeeMutation();
  const [uploadAvatar, { isLoading: uploadingAvatar }] = useUploadEmployeeAvatarMutation();
  const [downloadDocument] = useDownloadEmployeeDocumentMutation();
  const [reviewDocument, { isLoading: reviewingDocument }] = useReviewDocumentMutation();
  const [fetchDocumentContent] = useFetchDocumentContentMutation();
  const [deleteVaultDocument] = useDeleteVaultDocumentMutation();
  const [clockIn, { isLoading: clockingIn }] = useClockInMutation();
  const [clockOut, { isLoading: clockingOut }] = useClockOutMutation();
  const [createDepartment] = useCreateDepartmentMutation();
  const [updateDepartment] = useUpdateDepartmentMutation();
  const [submitLeaveRequest] = useSubmitLeaveRequestMutation();
  const [decideLeaveRequest] = useDecideLeaveRequestMutation();
  const [runMonthlyPayroll, { isLoading: runningPayroll }] = useRunMonthlyPayrollMutation();
  const [addEmployeeTrigger, setAddEmployeeTrigger] = useState(0);
  const [createUserTrigger, setCreateUserTrigger] = useState(0);
  const [requestedUserModal, setRequestedUserModal] = useState<{
    key: number;
    editUser?: UserAccountDto | null;
    linkEmployee?: EmployeeDto | null;
  } | null>(null);
  const [createRoleTrigger, setCreateRoleTrigger] = useState(0);
  const [exportAuditTrigger, setExportAuditTrigger] = useState(0);
  const [savePolicyTrigger, setSavePolicyTrigger] = useState(0);
  const [vaultUploadTrigger, setVaultUploadTrigger] = useState(0);
  const [addHolidayTrigger, setAddHolidayTrigger] = useState(0);

  const employees = employeesPage?.items ?? [];
  const allEmployees = allEmployeesPage?.items ?? employees;
  const selfEmployee = useMemo(
    () =>
      currentUser?.employeeId
        ? allEmployees.find((e) => e.id === currentUser.employeeId) ?? null
        : null,
    [allEmployees, currentUser?.employeeId]
  );
  const myLeaveRequests = useMemo(
    () =>
      currentUser?.employeeId
        ? leaveRequests.filter((l) => l.employeeId === currentUser.employeeId)
        : [],
    [leaveRequests, currentUser?.employeeId]
  );

  const allowedSections = useMemo<HrmsSectionId[]>(() => {
    if (isPlatformMode) {
      return ['tenants', 'appearance'];
    }
    const list: HrmsSectionId[] = [];
    if (canManagePlatform) list.push('tenants');
    if (canViewOrgDashboard) list.push('overview');
    if (currentUser?.employeeId) list.push('my-workspace');
    if (!canViewOrgDashboard && !list.includes('my-workspace')) list.push('my-workspace');
    if (canViewEmployees) list.push('employees', 'org', 'departments');
    if (moduleProjectsEnabled && (canViewEmployees || canManageProjects || canAssignProjects || currentUser?.employeeId))
      list.push('projects');
    if (canManageEmployees || canManageTeam || currentUser?.employeeId) list.push('lifecycle');
    if (canManageAssets || currentUser?.employeeId) list.push('assets');
    if (moduleRecruitmentEnabled && canManageRecruitment) list.push('recruitment');
    if (modulePerformanceEnabled && (canManagePerformance || currentUser?.employeeId)) list.push('performance');
    if (canManageTraining || currentUser?.employeeId) list.push('training');
    if (canManageEmployees || currentUser?.employeeId) list.push('documents');
    if (moduleAttendanceEnabled) list.push('attendance');
    list.push('holidays');
    if (moduleAttendanceEnabled && (canManageShifts || currentUser?.employeeId)) list.push('shifts');
    if (moduleLeavesEnabled && canSubmitLeave) list.push('leaves');
    if (canSubmitExpenses || canApproveExpenses) list.push('expenses');
    if (modulePayrollEnabled && canViewOrgPayroll) list.push('payroll');
    if (canManageBenefits || currentUser?.employeeId) list.push('benefits');
    if (modulePayrollEnabled && canViewBudgets) list.push('budgets');
    if (canManageHelpdesk || currentUser?.employeeId) list.push('helpdesk');
    if (canManageEngagement || currentUser?.employeeId) list.push('engagement');
    if (canManageUsers) list.push('users');
    if (canManageRoles) list.push('roles');
    if (canViewAudit) list.push('audit');
    if (canManageWebhooks) list.push('webhooks');
    if (canManagePolicy) list.push('settings');
    list.push('appearance');
    return list;
  }, [
    canViewOrgDashboard,
    currentUser?.employeeId,
    canViewEmployees,
    canManageProjects,
    canAssignProjects,
    canManageRecruitment,
    canManagePerformance,
    canManageAssets,
    canManageHelpdesk,
    canManageEngagement,
    canManageBenefits,
    canManageShifts,
    canManageTraining,
    canSubmitLeave,
    canSubmitExpenses,
    canApproveExpenses,
    canViewOrgPayroll,
    canViewBudgets,
    canManageUsers,
    canManageRoles,
    canViewAudit,
    canManageWebhooks,
    canManagePolicy,
    isPlatformMode,
    canManagePlatform,
    modulePayrollEnabled,
    moduleRecruitmentEnabled,
    modulePerformanceEnabled,
    moduleAttendanceEnabled,
    moduleLeavesEnabled,
    moduleProjectsEnabled,
  ]);

  useEffect(() => {
    if (isAuthenticated && currentUser && !allowedSections.includes(section)) {
      dispatch(setSection(allowedSections[0] ?? 'appearance'));
    }
  }, [isAuthenticated, currentUser, allowedSections, section, dispatch]);

  const prevPathRef = useRef<string | null>(null);
  const prevSectionRef = useRef<HrmsSectionId>(section);

  useEffect(() => {
    const pathname = location.pathname;
    if (pathname !== prevPathRef.current) {
      const priorPath = prevPathRef.current;
      prevPathRef.current = pathname;
      const [rawSeg = '', rawSubId] = pathname.replace(/^\/+/, '').split('/');

      if (!rawSeg) {
        if (isAuthenticated) {
          const target = `/${section}`;
          prevPathRef.current = target;
          navigate(target, { replace: true });
        }
        return;
      }

      if (VALID_HRMS_SECTIONS.has(rawSeg as HrmsSectionId)) {
        const urlSection = rawSeg as HrmsSectionId;
        if (urlSection !== section) {
          prevSectionRef.current = urlSection;
          dispatch(setSection(urlSection));
        }
        if (urlSection === 'employees') {
          if (rawSubId && rawSubId !== inspectedEmployeeId) {
            dispatch(setInspectedEmployeeId(rawSubId));
          } else if (!rawSubId && priorPath?.startsWith('/employees/') && inspectedEmployeeId) {
            dispatch(setInspectedEmployeeId(null));
          }
        }
        return;
      }

      if (isAuthenticated) {
        const fallback = `/${allowedSections[0] ?? 'overview'}`;
        prevPathRef.current = fallback;
        navigate(fallback, { replace: true });
      }
      return;
    }

    if (section !== prevSectionRef.current) {
      prevSectionRef.current = section;
      if (isAuthenticated) {
        const nextPath =
          section === 'employees' && inspectedEmployeeId
            ? `/employees/${inspectedEmployeeId}`
            : `/${section}`;
        if (pathname !== nextPath) {
          prevPathRef.current = nextPath;
          navigate(nextPath);
        }
      }
      return;
    }

    if (isAuthenticated && section === 'employees' && pathname.startsWith('/employees')) {
      const target = inspectedEmployeeId ? `/employees/${inspectedEmployeeId}` : '/employees';
      if (pathname !== target) {
        prevPathRef.current = target;
        navigate(target);
      }
    }
  }, [
    location.pathname,
    section,
    inspectedEmployeeId,
    isAuthenticated,
    allowedSections,
    dispatch,
    navigate,
  ]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        if (!isAuthenticated) return;
        e.preventDefault();
        setCommandPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isAuthenticated]);
  const orgTree = useMemo(() => mapOrgTree(orgData), [orgData]);
  const geoData = useMemo(() => buildGeoAnalytics(dashboard?.byLocation ?? []), [dashboard?.byLocation]);
  const inspectedEmployee = useMemo(
    () => allEmployees.find((e) => e.id === inspectedEmployeeId) ?? null,
    [allEmployees, inspectedEmployeeId]
  );
  const inspectedEmployeeUser = useMemo(
    () => (inspectedEmployee ? users.find((u) => u.employeeId === inspectedEmployee.id) ?? null : null),
    [users, inspectedEmployee]
  );

  const [selectedEmployees, setSelectedEmployees] = useState<EmployeeDto[]>([]);
  const [confirmOffboardOpen, setConfirmOffboardOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [editingDept, setEditingDept] = useState<DepartmentDto | null>(null);

  const addLeaveModal = useModal(false);
  const deptModal = useModal(false);

  const [deptForm, setDeptForm] = useState({
    name: '',
    code: '',
    description: '',
  });

  const [attendanceWorkMode, setAttendanceWorkMode] = useState('Office');

  const [previewTarget, setPreviewTarget] = useState<{
    doc: EmployeeDocumentDto;
    employeeName?: string;
    source?: 'document' | 'expense';
  } | null>(null);
  const [previewPayload, setPreviewPayload] = useState<{
    loading: boolean;
    blobUrl: string | null;
    textPreview: string | null;
    contentType: string;
    error: string | null;
  }>({
    loading: false,
    blobUrl: null,
    textPreview: null,
    contentType: '',
    error: null,
  });

  const [leaveForm, setLeaveForm] = useState({
    employeeId: '',
    leaveType: 'Annual',
    startDate: isoDateOffset(1),
    endDate: isoDateOffset(3),
    reason: '',
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-bs-theme', theme);
  }, [theme]);

  useEffect(() => {
    if (verifiedUser) {
      dispatch(setCurrentUser(verifiedUser));
    }
  }, [verifiedUser, dispatch]);

  useEffect(() => {
    if (
      currentUserError &&
      typeof currentUserError === 'object' &&
      'status' in currentUserError &&
      (currentUserError as { status?: number }).status === 401
    ) {
      dispatch(clearAuth());
      dispatch(hrmsApi.util.resetApiState());
    }
  }, [currentUserError, dispatch]);

  useEffect(() => {
    loadFontFamily(fontKey);
    applyGlobalFont(fontKey);
  }, [fontKey]);

  useEffect(() => {
    applyGlobalPalette(paletteKey);
  }, [paletteKey]);

  useEffect(() => {
    applyGlobalTextSize(textSize);
  }, [textSize]);

  useEffect(() => {
    if (employees.length > 0 && !leaveForm.employeeId) {
      setLeaveForm((prev) => ({ ...prev, employeeId: employees[0].id }));
    }
  }, [employees, leaveForm.employeeId]);

  const todayIso = isoDateOffset(0);
  const myTodayAttendance = useMemo(
    () =>
      currentUser?.employeeId
        ? attendanceLogs.find(
            (a) => a.employeeId === currentUser.employeeId && a.workDate.slice(0, 10) === todayIso
          ) ?? null
        : null,
    [attendanceLogs, currentUser?.employeeId, todayIso]
  );

  const getDocStatusMeta = (status: string): { label: string; tone: ThemeTone } => {
    if (status === 'Verified') return { label: 'Verified', tone: 'success' };
    if (status === 'Rejected') return { label: 'Needs Re-upload', tone: 'danger' };
    return { label: 'Pending Review', tone: 'info' };
  };

  const openExpenseReceiptPreview = async (claim: ExpenseClaimDto) => {
    const fakeDoc: EmployeeDocumentDto = {
      id: claim.id,
      employeeId: claim.employeeId,
      title: `${claim.title} Receipt`,
      category: claim.category,
      fileName: claim.receiptFileName ?? 'receipt',
      contentType: claim.receiptContentType ?? 'application/octet-stream',
      sizeBytes: 0,
      status: 'Verified',
      expiresOn: null,
      notes: claim.notes,
      uploadedBy: claim.employeeFullName,
      createdAtUtc: claim.createdAtUtc,
    };
    if (previewPayload.blobUrl) URL.revokeObjectURL(previewPayload.blobUrl);
    setPreviewTarget({ doc: fakeDoc, employeeName: claim.employeeFullName, source: 'expense' });
    setPreviewPayload({
      loading: true,
      blobUrl: null,
      textPreview: null,
      contentType: fakeDoc.contentType,
      error: null,
    });
    try {
      const res = await fetchExpenseReceipt({
        id: claim.id,
        fileName: fakeDoc.fileName,
        contentType: fakeDoc.contentType,
        inline: true,
      }).unwrap();
      setPreviewPayload({
        loading: false,
        blobUrl: res.blobUrl,
        textPreview: res.textPreview,
        contentType: res.contentType,
        error: null,
      });
    } catch (err) {
      setPreviewPayload({
        loading: false,
        blobUrl: null,
        textPreview: null,
        contentType: fakeDoc.contentType,
        error: getApiErrorMessage(err, 'Unable to load expense receipt.'),
      });
    }
  };

  const handleExportPayrollCsv = async () => {
    try {
      const res = await exportPayrollCsv({ year: payrollYear, month: payrollMonth }).unwrap();
      const link = document.createElement('a');
      link.href = res.blobUrl;
      link.download = res.fileName;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(res.blobUrl), 1500);
    } catch (err) {
      dispatch(showToast({ title: 'Export Failed', body: getApiErrorMessage(err), tone: 'danger' }));
    }
  };

  const handleChangePassword = async (payload: { currentPassword: string; newPassword: string }) => {
    setChangePasswordError(null);
    try {
      await changePassword(payload).unwrap();
      setChangePasswordOpen(false);
      dispatch(
        showToast({
          title: 'Password Updated',
          body: 'Your account password has been changed securely.',
          tone: 'success',
        })
      );
    } catch (err) {
      setChangePasswordError(getApiErrorMessage(err, 'Unable to update password.'));
    }
  };

  const handleOffboardSelected = async () => {
    try {
      await Promise.all(selectedEmployees.map((e) => offboardEmployee(e.id).unwrap()));
      setConfirmOffboardOpen(false);
      setSelectedEmployees([]);
      dispatch(
        showToast({
          title: 'Employee Offboarded',
          body: 'Selected employee(s) have been marked inactive.',
          tone: 'primary',
        })
      );
    } catch (err) {
      dispatch(
        showToast({
          title: 'Offboard Failed',
          body: getApiErrorMessage(err),
          tone: 'danger',
        })
      );
    }
  };

  const handleSubmitLeave = async () => {
    try {
      await submitLeaveRequest({
        employeeId: leaveForm.employeeId || employees[0]?.id,
        leaveType: leaveForm.leaveType,
        startDate: leaveForm.startDate,
        endDate: leaveForm.endDate,
        reason: leaveForm.reason,
      }).unwrap();
      addLeaveModal.closeModal();
      dispatch(
        showToast({
          title: 'Leave Request Submitted',
          body: 'Your leave request has been submitted for approval.',
          tone: 'success',
        })
      );
    } catch (err) {
      dispatch(
        showToast({
          title: 'Leave Request Rejected',
          body: getApiErrorMessage(err, 'Validation failed'),
          tone: 'danger',
        })
      );
    }
  };

  const operatorName = currentUser?.displayName || workspace?.operatorName || 'HR Administrator';
  const operatorRole = currentUser?.roleName || workspace?.operatorRole || 'People Operations';
  const operatorInitials = useMemo(
    () =>
      operatorName
        .split(' ')
        .filter(Boolean)
        .map((p) => p[0])
        .slice(0, 2)
        .join('')
        .toUpperCase() || 'HR',
    [operatorName]
  );

  const handleLogin = async ({ workspaceSlug, identifier, password, rememberMe, twoFactorCode }: LoginCredentials) => {
    setLoginError(null);
    try {
      const result = await login({ workspaceSlug, identifier, password, rememberMe, twoFactorCode }).unwrap();
      if (result.requiresTwoFactor) {
        setTwoFactorChallenge({
          required: true,
          hint: result.challengeHint ?? 'Enter your 6-digit authenticator code or recovery code.',
        });
        return;
      }
      if (!result.user || !result.accessToken) {
        setLoginError('Unable to complete sign-in.');
        return;
      }
      setTwoFactorChallenge({ required: false, hint: null });
      dispatch(
        setCredentials({
          accessToken: result.accessToken,
          user: result.user,
          rememberMe,
        })
      );
      dispatch(hrmsApi.util.resetApiState());
      dispatch(setSection(result.user.isPlatformAdmin ? 'tenants' : 'overview'));
      dispatch(
        showToast({
          title: `Welcome, ${result.user.displayName}`,
          body: `Signed in to ${result.user.tenantName ?? 'Workspace'} (${result.user.roleName}).`,
          tone: 'success',
        })
      );
    } catch (err) {
      setLoginError(getApiErrorMessage(err, 'Invalid workspace, username/email, or password.'));
    }
  };

  const handleDiscoverWorkspace = async (identifier: string): Promise<string | null> => {
    try {
      const detected = await discoverTenant(identifier).unwrap();
      return detected?.slug ?? null;
    } catch {
      return null;
    }
  };

  const handleReturnToPlatform = () => {
    dispatch(returnToPlatformSession());
    dispatch(hrmsApi.util.resetApiState());
    dispatch(setInspectedEmployeeId(null));
    dispatch(setSection('tenants'));
    dispatch(
      showToast({
        title: 'Returned to Platform Administration',
        body: 'Restored Platform Administrator session.',
        tone: 'primary',
      })
    );
  };

  const handleSignOut = async () => {
    try {
      await logout().unwrap();
    } catch {
      // Clear local session even if sign-out acknowledgment fails.
    }
    setAccountDrawerOpen(false);
    setMobileNavOpen(false);
    dispatch(setInspectedEmployeeId(null));
    dispatch(clearAuth());
    dispatch(hrmsApi.util.resetApiState());
    dispatch(setSection('overview'));
    dispatch(
      showToast({
        title: 'Signed Out',
        body: 'Your session has been closed securely.',
        tone: 'primary',
      })
    );
  };

  const selectedPeriodLabel = useMemo(() => {
    const mName = MONTH_OPTIONS.find((m) => Number(m.value) === payrollMonth)?.label ?? String(payrollMonth);
    return `${mName} ${payrollYear}`;
  }, [payrollMonth, payrollYear]);

  const payrollYearOptions = useMemo(() => {
    const years = new Set<number>([now.getFullYear(), now.getFullYear() - 1, now.getFullYear() + 1]);
    workspace?.availablePayrollPeriods.forEach((p) => years.add(p.year));
    return Array.from(years)
      .sort((a, b) => b - a)
      .map((y) => ({ value: String(y), label: String(y) }));
  }, [now, workspace?.availablePayrollPeriods]);

  const attendanceAvailability = useMemo(() => {
    const total = dashboard?.activeEmployees ?? 0;
    if (total === 0) return { pct: 0, workingCount: 0 };
    const workingCount = (dashboard?.byAttendanceStatus ?? [])
      .filter((s) => s.status === 'Present' || s.status === 'Remote' || s.status === 'HalfDay')
      .reduce((acc, s) => acc + s.count, 0);
    return {
      pct: Math.round((workingCount / total) * 100),
      workingCount,
    };
  }, [dashboard]);

  const handleClockIn = async () => {
    try {
      await clockIn({ workMode: attendanceWorkMode }).unwrap();
      dispatch(
        showToast({
          title: 'Clocked In',
          body: `Daily shift started (${attendanceWorkMode}).`,
          tone: 'success',
        })
      );
    } catch (err) {
      dispatch(showToast({ title: 'Clock-In Failed', body: getApiErrorMessage(err), tone: 'danger' }));
    }
  };

  const handleClockOut = async () => {
    try {
      const res = await clockOut({}).unwrap();
      dispatch(
        showToast({
          title: 'Clocked Out',
          body: `Recorded ${res.totalHours.toFixed(2)} hours for today.`,
          tone: 'primary',
        })
      );
    } catch (err) {
      dispatch(showToast({ title: 'Clock-Out Failed', body: getApiErrorMessage(err), tone: 'danger' }));
    }
  };

  const handleDownloadDocumentFile = async (employeeId: string, documentId: string, fileName: string) => {
    try {
      const result = await downloadDocument({ employeeId, documentId, fileName }).unwrap();
      const link = document.createElement('a');
      link.href = result.blobUrl;
      link.download = result.fileName;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(result.blobUrl), 1500);
    } catch (err) {
      dispatch(showToast({ title: 'Download Failed', body: getApiErrorMessage(err), tone: 'danger' }));
    }
  };

  const closeVaultPreview = () => {
    if (previewPayload.blobUrl) {
      URL.revokeObjectURL(previewPayload.blobUrl);
    }
    setPreviewTarget(null);
    setPreviewPayload({
      loading: false,
      blobUrl: null,
      textPreview: null,
      contentType: '',
      error: null,
    });
  };

  const openVaultPreview = async (doc: EmployeeDocumentDto, employeeName?: string) => {
    if (previewPayload.blobUrl) {
      URL.revokeObjectURL(previewPayload.blobUrl);
    }
    setPreviewTarget({ doc, employeeName });
    setPreviewPayload({
      loading: true,
      blobUrl: null,
      textPreview: null,
      contentType: doc.contentType,
      error: null,
    });
    try {
      const content = await fetchDocumentContent({
        documentId: doc.id,
        fileName: doc.fileName,
        contentType: doc.contentType,
        inline: true,
      }).unwrap();
      setPreviewPayload({
        loading: false,
        blobUrl: content.blobUrl,
        textPreview: content.textPreview,
        contentType: content.contentType,
        error: null,
      });
    } catch (err) {
      setPreviewPayload({
        loading: false,
        blobUrl: null,
        textPreview: null,
        contentType: doc.contentType,
        error: getApiErrorMessage(err, 'Unable to load preview from storage.'),
      });
    }
  };

  const handleReviewVaultDoc = async (
    doc: EmployeeDocumentDto,
    status: 'Verified' | 'Rejected',
    rejectionReason?: string
  ) => {
    try {
      await reviewDocument({
        documentId: doc.id,
        status,
        rejectionReason,
      }).unwrap();
      setPreviewTarget((prev) =>
        prev && prev.doc.id === doc.id
          ? {
              ...prev,
              doc: {
                ...prev.doc,
                status,
                rejectionReason: status === 'Rejected' ? rejectionReason ?? null : null,
                reviewedBy: currentUser?.displayName ?? 'HR Reviewer',
              },
            }
          : prev
      );
      dispatch(
        showToast({
          title: status === 'Verified' ? 'Document Verified' : 'Revision Requested',
          body: `${doc.title} marked as ${status}.`,
          tone: status === 'Verified' ? 'success' : 'primary',
        })
      );
    } catch (err) {
      dispatch(showToast({ title: 'Review Failed', body: getApiErrorMessage(err), tone: 'danger' }));
    }
  };

  const handleDeleteVaultDoc = async (doc: EmployeeDocumentDto) => {
    try {
      await deleteVaultDocument(doc.id).unwrap();
      if (previewTarget?.doc.id === doc.id) {
        closeVaultPreview();
      }
      dispatch(
        showToast({
          title: 'Document Removed',
          body: `'${doc.title}' removed from the vault.`,
          tone: 'primary',
        })
      );
    } catch (err) {
      dispatch(showToast({ title: 'Delete Failed', body: getApiErrorMessage(err), tone: 'danger' }));
    }
  };

  const handleLeaveDecision = async (id: string, approve: boolean) => {
    try {
      await decideLeaveRequest({
        id,
        approve,
        reviewerName: operatorName,
        decisionNote: approve ? 'Approved by People Operations' : 'Declined by People Operations',
      }).unwrap();
      dispatch(
        showToast({
          title: approve ? 'Leave Approved' : 'Leave Declined',
          body: 'Decision saved and employee leave balances refreshed.',
          tone: approve ? 'success' : 'primary',
        })
      );
    } catch (err) {
      dispatch(
        showToast({
          title: 'Decision Failed',
          body: getApiErrorMessage(err),
          tone: 'danger',
        })
      );
    }
  };

  const handleRunPayroll = async () => {
    try {
      const res = await runMonthlyPayroll({
        year: payrollYear,
        month: payrollMonth,
        markDisbursed: false,
      }).unwrap();
      dispatch(
        showToast({
          title: 'Payroll Batch Completed',
          body:
            res.generated > 0
              ? `Generated ${res.generated} payslip(s) for ${selectedPeriodLabel}.`
              : `All active employees already have payslips for ${selectedPeriodLabel}.`,
          tone: 'success',
        })
      );
    } catch (err) {
      dispatch(
        showToast({
          title: 'Payroll Run Failed',
          body: getApiErrorMessage(err),
          tone: 'danger',
        })
      );
    }
  };

  const openCreateDepartment = () => {
    setEditingDept(null);
    setDeptForm({ name: '', code: '', description: '' });
    deptModal.openModal();
  };

  const openEditDepartment = (dept: DepartmentDto) => {
    setEditingDept(dept);
    setDeptForm({
      name: dept.name,
      code: dept.code,
      description: dept.description ?? '',
    });
    deptModal.openModal();
  };

  const handleSaveDepartment = async () => {
    try {
      if (editingDept) {
        await updateDepartment({
          id: editingDept.id,
          name: deptForm.name,
          code: deptForm.code,
          description: deptForm.description || null,
        }).unwrap();
      } else {
        await createDepartment({
          name: deptForm.name,
          code: deptForm.code,
          description: deptForm.description || null,
        }).unwrap();
      }
      deptModal.closeModal();
      dispatch(
        showToast({
          title: editingDept ? 'Department Updated' : 'Department Created',
          body: `${deptForm.name} has been saved.`,
          tone: 'success',
        })
      );
    } catch (err) {
      dispatch(
        showToast({
          title: 'Department Save Failed',
          body: getApiErrorMessage(err),
          tone: 'danger',
        })
      );
    }
  };

  const orgBrandName = currentUser?.isPlatformAdmin
    ? 'Vynqor Platform'
    : (currentUser?.tenantName || workspace?.organizationName || 'Vynqor');

  const openSelfLeaveModal = () => {
    if (currentUser?.employeeId) {
      setLeaveForm((p) => ({ ...p, employeeId: currentUser.employeeId! }));
    }
    addLeaveModal.openModal();
  };

  const pageHeaderConfig = useMemo(() => {
    const homeHref = allowedSections.includes('overview') ? '#overview' : '#my-workspace';
    switch (section) {
      case 'my-workspace':
        return {
          breadcrumb: [
            { label: orgBrandName, href: homeHref },
            { label: 'Personal' },
            { label: 'My Self-Service', active: true },
          ],
          title: `Welcome, ${currentUser?.displayName ?? 'Team Member'}`,
          subtitle: 'View your leave balances, payslips, onboarding progress, and profile photo',
          actions: canSubmitLeave && currentUser?.employeeId ? (
            <Button size="sm" onClick={openSelfLeaveModal}>
              + Request Leave
            </Button>
          ) : undefined,
        };
      case 'employees':
        return {
          breadcrumb: [
            { label: orgBrandName, href: homeHref },
            { label: 'Workforce' },
            { label: 'Employee Directory', active: true },
          ],
          title: 'Employee Directory',
          subtitle: canManageEmployees
            ? 'Manage staff profiles, roles, compensation, and active status'
            : 'Browse active staff profiles, departments, and locations',
          actions: canManageEmployees ? (
            <>
              {selectedEmployees.length > 0 && (
                <Button
                  size="sm"
                  variant="outline"
                  tone="danger"
                  onClick={() => {
                    setOffboardImpact([]);
                    setConfirmOffboardOpen(true);
                    void fetchOffboardingImpact(selectedEmployees.map((e) => e.id))
                      .unwrap()
                      .then(setOffboardImpact)
                      .catch(() => setOffboardImpact([]));
                  }}
                >
                  Offboard ({selectedEmployees.length})
                </Button>
              )}
              <Button
                size="sm"
                variant="outline"
                tone="secondary"
                loading={downloadingReport}
                onClick={() =>
                  void handleDownloadCsvReport(
                    '/api/reports/employees.csv',
                    `employee-roster-${isoDateOffset(0)}.csv`
                  )
                }
              >
                Export CSV
              </Button>
              <Button
                size="sm"
                variant="outline"
                tone="primary"
                onClick={() => {
                  setImportCsvFile(null);
                  setImportCsvPreview(null);
                  setImportCsvOpen(true);
                }}
              >
                Import CSV
              </Button>
              <Button size="sm" onClick={() => setAddEmployeeTrigger((n) => n + 1)}>
                + Add Employee
              </Button>
            </>
          ) : undefined,
        };
      case 'org':
        return {
          breadcrumb: [
            { label: orgBrandName, href: homeHref },
            { label: 'Workforce' },
            { label: 'Organization Hierarchy', active: true },
          ],
          title: 'Organization Hierarchy',
          subtitle: 'Reporting structure and team distribution across departments',
          actions: canManageEmployees ? (
            <Button size="sm" onClick={() => setAddEmployeeTrigger((n) => n + 1)}>
              + Add Employee
            </Button>
          ) : undefined,
        };
      case 'departments':
        return {
          breadcrumb: [
            { label: orgBrandName, href: homeHref },
            { label: 'Workforce' },
            { label: 'Departments', active: true },
          ],
          title: 'Departments',
          subtitle: canManageDepartments
            ? 'Manage functional teams, department codes, and active headcount'
            : 'Browse functional teams and active headcount across departments',
          actions: canManageDepartments ? (
            <Button size="sm" onClick={openCreateDepartment}>
              + Add Department
            </Button>
          ) : undefined,
        };
      case 'recruitment':
        return {
          breadcrumb: [
            { label: orgBrandName, href: homeHref },
            { label: 'Workforce' },
            { label: 'Recruitment & ATS', active: true },
          ],
          title: 'Recruitment & Talent Acquisition',
          subtitle: 'Manage open job requisitions, track candidate stages, and convert hires to onboarding',
          actions: (
            <>
              <Button
                size="sm"
                variant="outline"
                tone="secondary"
                onClick={() => setNewReqTrigger((n) => n + 1)}
              >
                + New Requisition
              </Button>
              <Button
                size="sm"
                disabled={jobRequisitions.length === 0}
                onClick={() => setAddCandidateTrigger((n) => n + 1)}
              >
                + Add Candidate
              </Button>
            </>
          ),
        };
      case 'performance':
        return {
          breadcrumb: [
            { label: orgBrandName, href: homeHref },
            { label: canManagePerformance ? 'Workforce' : 'Personal' },
            { label: 'Performance & OKRs', active: true },
          ],
          title: 'Performance Management & OKRs',
          subtitle: 'Track measurable cycle objectives, self-assessments, manager reviews, and salary calibration',
          actions: (
            <>
              <Button
                size="sm"
                variant="outline"
                tone="secondary"
                onClick={() => setAddGoalTrigger((n) => n + 1)}
              >
                + Add OKR Goal
              </Button>
              {canManagePerformance && (
                <Button size="sm" onClick={() => setStartReviewTrigger((n) => n + 1)}>
                  + Start Review
                </Button>
              )}
            </>
          ),
        };
      case 'documents':
        return {
          breadcrumb: [
            { label: orgBrandName, href: homeHref },
            { label: canManageEmployees || canManageTeam ? 'Workforce' : 'Personal' },
            { label: 'Document Vault', active: true },
          ],
          title: canManageEmployees
            ? 'Employee Document Vault'
            : canManageTeam
              ? 'Team Document Vault'
              : 'My Document Vault',
          subtitle: canManageEmployees
            ? 'Store, verify, and track expiration compliance for employee records'
            : canManageTeam
              ? `Review compliance documents across your reporting team (${teamEmployeeIds.length} team member${teamEmployeeIds.length === 1 ? '' : 's'})`
              : 'Upload personal compliance documents, view verification status, and download copies',
          actions:
            canManageEmployees || currentUser?.employeeId ? (
              <Button size="sm" onClick={() => setVaultUploadTrigger((n) => n + 1)}>
                + Upload Document
              </Button>
            ) : undefined,
        };
      case 'leaves':
        return {
          breadcrumb: [
            { label: orgBrandName, href: homeHref },
            { label: 'Time & Pay' },
            { label: canApproveLeave ? 'Leave Approvals' : 'My Leave Requests', active: true },
          ],
          title: canApproveLeave ? 'Leave Approvals' : 'My Leave Requests',
          subtitle: canApproveLeave
            ? canManageTeam && !hasPermission('leaves.approve') && !canManageEmployees
              ? `Review pending requests across your reporting team (${teamEmployeeIds.length} team member${teamEmployeeIds.length === 1 ? '' : 's'})`
              : 'Review pending requests and update employee leave balances'
            : 'Submit time-off requests and track approval status',
          actions: canSubmitLeave ? (
            <Button size="sm" onClick={openSelfLeaveModal}>
              + Request Leave
            </Button>
          ) : undefined,
        };
      case 'attendance':
        return {
          breadcrumb: [
            { label: orgBrandName, href: homeHref },
            { label: 'Time & Pay' },
            { label: 'Attendance & Timesheets', active: true },
          ],
          title: 'Attendance & Timesheets',
          subtitle: 'Track daily check-ins, logged hours, work mode, and overtime',
          actions: currentUser?.employeeId ? (
            myTodayAttendance && !myTodayAttendance.checkOutUtc ? (
              <Button size="sm" tone="secondary" loading={clockingOut} onClick={() => void handleClockOut()}>
                Clock Out Today
              </Button>
            ) : !myTodayAttendance ? (
              <Button size="sm" loading={clockingIn} onClick={() => void handleClockIn()}>
                Clock In Today
              </Button>
            ) : (
              <Badge variant="subtle" tone="success" pill>
                Today Logged ({myTodayAttendance.totalHours.toFixed(2)}h)
              </Badge>
            )
          ) : undefined,
        };
      case 'holidays':
        return {
          breadcrumb: [
            { label: orgBrandName, href: homeHref },
            { label: 'Time & Pay' },
            { label: 'Holidays & Leave Calendar', active: true },
          ],
          title: 'Holidays & Leave Calendar',
          subtitle: 'Company holidays alongside approved and pending team leave overlaps',
          actions:
            canManageDepartments || canManagePolicy ? (
              <Button size="sm" onClick={() => setAddHolidayTrigger((n) => n + 1)}>
                + Add Holiday
              </Button>
            ) : undefined,
        };
      case 'expenses':
        return {
          breadcrumb: [
            { label: orgBrandName, href: homeHref },
            { label: 'Time & Pay' },
            { label: 'Expense Claims', active: true },
          ],
          title: 'Expense Claims & Reimbursements',
          subtitle: 'Submit receipts, track manager approvals, and queue reimbursements for payroll payout',
          actions: canSubmitExpenses ? (
            <Button size="sm" onClick={() => setSubmitExpenseTrigger((n) => n + 1)}>
              + Submit Expense
            </Button>
          ) : undefined,
        };
      case 'payroll':
        return {
          breadcrumb: [
            { label: orgBrandName, href: homeHref },
            { label: 'Time & Pay' },
            { label: 'Payroll & Payslips', active: true },
          ],
          title: 'Payroll & Payslips',
          subtitle: `Monthly earnings, overtime, reimbursements, and disbursement summary for ${selectedPeriodLabel}`,
          actions: (
            <>
              <Button
                size="sm"
                variant="outline"
                tone="secondary"
                loading={exportingPayroll}
                onClick={() => void handleExportPayrollCsv()}
              >
                Export CSV
              </Button>
              {canRunPayroll ? (
                <Button size="sm" loading={runningPayroll} onClick={() => void handleRunPayroll()}>
                  Run {selectedPeriodLabel} Payroll
                </Button>
              ) : (
                <Badge variant="subtle" tone="secondary" pill>
                  View Only
                </Badge>
              )}
            </>
          ),
        };
      case 'lifecycle':
        return {
          breadcrumb: [
            { label: orgBrandName, href: homeHref },
            { label: 'Workforce' },
            { label: 'Onboarding & Exit', active: true },
          ],
          title: 'Onboarding & Offboarding Checklists',
          subtitle: 'Track new-hire orientation milestones, IT setup steps, and exit clearance workflows',
        };
      case 'assets':
        return {
          breadcrumb: [
            { label: orgBrandName, href: homeHref },
            { label: 'Workforce' },
            { label: 'Assets & Equipment', active: true },
          ],
          title: canManageAssets ? 'IT Asset & Equipment Inventory' : 'My Assigned Equipment',
          subtitle: 'Track company laptops, monitors, access badges, custody assignments, and warranties',
        };
      case 'benefits':
        return {
          breadcrumb: [
            { label: orgBrandName, href: homeHref },
            { label: 'Time & Pay' },
            { label: 'Benefits & Compensation', active: true },
          ],
          title: 'Benefits & Compensation Timeline',
          subtitle: 'Compare health and retirement plans, manage coverage tiers, and review salary revisions',
        };
      case 'helpdesk':
        return {
          breadcrumb: [
            { label: orgBrandName, href: homeHref },
            { label: 'Personal' },
            { label: 'HR Helpdesk & News', active: true },
          ],
          title: 'HR Helpdesk & Announcements',
          subtitle: 'Submit employee support requests, track HR responses, and review company updates',
        };
      case 'shifts':
        return {
          breadcrumb: [
            { label: orgBrandName, href: homeHref },
            { label: 'Time & Pay' },
            { label: 'Shift Roster & Swaps', active: true },
          ],
          title: 'Shift Scheduling & Roster Swaps',
          subtitle: 'Plan daily coverage rotations, manage on-call assignments, and approve shift swaps',
        };
      case 'training':
        return {
          breadcrumb: [
            { label: orgBrandName, href: homeHref },
            { label: 'Workforce' },
            { label: 'Compliance Training', active: true },
          ],
          title: 'Compliance Training & Certifications',
          subtitle: 'Complete mandatory security and ethics modules and track certification renewals',
        };
      case 'engagement':
        return {
          breadcrumb: [
            { label: orgBrandName, href: homeHref },
            { label: 'Personal' },
            { label: 'Engagement & Kudos', active: true },
          ],
          title: 'Pulse Surveys & Peer Kudos',
          subtitle: 'Share team recognition badges and respond to confidential workplace pulse polls',
        };
      case 'budgets':
        return {
          breadcrumb: [
            { label: orgBrandName, href: homeHref },
            { label: 'Time & Pay' },
            { label: 'Department Budgets', active: true },
          ],
          title: 'Department Budgets & Headcount Caps',
          subtitle: 'Plan fiscal year compensation envelopes and track hiring variance against payroll run-rate',
        };
      case 'projects':
        return {
          breadcrumb: [
            { label: orgBrandName, href: homeHref },
            { label: 'Workforce' },
            { label: 'Projects & Resource Pool', active: true },
          ],
          title: 'Project Allocations & Resource Pool',
          subtitle: 'Monitor bench availability, track team utilization, and staff delivery initiatives without overallocation',
        };
      case 'webhooks':
        return {
          breadcrumb: [
            { label: orgBrandName, href: homeHref },
            { label: 'Administration' },
            { label: 'Outbound Webhooks', active: true },
          ],
          title: 'Outbound Webhooks & Event Logs',
          subtitle: 'Connect external systems with signed event subscriptions and inspect delivery acknowledgments',
        };
      case 'users':
        return {
          breadcrumb: [
            { label: orgBrandName, href: '#overview' },
            { label: 'Administration' },
            { label: 'User Management', active: true },
          ],
          title: 'User Management',
          subtitle: 'Provision workspace accounts, assign roles, link staff profiles, and control access',
          actions: (
            <Button size="sm" onClick={() => setCreateUserTrigger((n) => n + 1)}>
              + Add User
            </Button>
          ),
        };
      case 'roles':
        return {
          breadcrumb: [
            { label: orgBrandName, href: '#overview' },
            { label: 'Administration' },
            { label: 'Role Management', active: true },
          ],
          title: 'Role Management',
          subtitle: 'Define custom roles and configure module-level access permissions',
          actions: (
            <Button size="sm" onClick={() => setCreateRoleTrigger((n) => n + 1)}>
              + Create Role
            </Button>
          ),
        };
      case 'audit':
        return {
          breadcrumb: [
            { label: orgBrandName, href: homeHref },
            { label: 'Administration' },
            { label: 'Audit Trail', active: true },
          ],
          title: 'Security & Compliance Audit Trail',
          subtitle: 'Immutable activity history across workforce, compensation, policy rules, documents, and security',
          actions: (
            <>
              <Button size="sm" variant="outline" tone="secondary" onClick={() => void refetchAudit()}>
                Refresh
              </Button>
              <Button size="sm" onClick={() => setExportAuditTrigger((n) => n + 1)}>
                Export CSV
              </Button>
            </>
          ),
        };
      case 'settings':
        return {
          breadcrumb: [
            { label: orgBrandName, href: '#overview' },
            { label: 'Administration' },
            { label: 'Workspace Policy', active: true },
          ],
          title: 'Workspace Policy',
          subtitle: 'Configure organization identity, leave quotas, tax rates, and active HR reviewer',
          actions: (
            <Button size="sm" onClick={() => setSavePolicyTrigger((n) => n + 1)}>
              Save Policy Changes
            </Button>
          ),
        };
      case 'tenants':
        return {
          breadcrumb: [
            { label: 'Vynqor Platform', href: '#overview' },
            { label: 'Platform Administration' },
            { label: 'Customer Workspaces', active: true },
          ],
          title: 'Customer Workspaces & Subscriptions',
          subtitle: 'Provision customer organizations, manage workspace plans, and monitor active seat usage',
        };
      case 'appearance':
        return {
          breadcrumb: [
            { label: orgBrandName, href: '#overview' },
            { label: 'Administration' },
            { label: 'Appearance & Theme', active: true },
          ],
          title: 'Appearance & Theme',
          subtitle: 'Customize color mode, Color Hunt palette, and workspace typography',
          actions: (
            <Badge variant="subtle" tone="primary" pill>
              {activePaletteMeta.name} · {fontKey} · {activeTextSizeMeta.name} ({activeTextSizeMeta.bodyPx}px) · {theme === 'dark' ? 'Dark' : 'Light'}
            </Badge>
          ),
        };
      case 'overview':
      default:
        return {
          breadcrumb: [
            { label: orgBrandName, href: '#overview' },
            { label: 'Workforce' },
            { label: 'Analytics Overview', active: true },
          ],
          title: 'People Operations Dashboard',
          subtitle: 'Workforce overview, attendance, and payroll summary',
          actions: (
            <>
              {canSubmitLeave && (
                <Button size="sm" variant="outline" tone="secondary" onClick={openSelfLeaveModal}>
                  + Request Leave
                </Button>
              )}
              {canManageEmployees && (
                <Button size="sm" onClick={() => setAddEmployeeTrigger((n) => n + 1)}>
                  + Add Employee
                </Button>
              )}
            </>
          ),
        };
    }
  }, [
    orgBrandName,
    allowedSections,
    currentUser?.displayName,
    currentUser?.employeeId,
    section,
    selectedEmployees.length,
    selectedPeriodLabel,
    runningPayroll,
    exportingPayroll,
    teamEmployeeIds.length,
    fontKey,
    activeTextSizeMeta.name,
    activeTextSizeMeta.bodyPx,
    activePaletteMeta.name,
    theme,
    canManageEmployees,
    canManageDepartments,
    canApproveLeave,
    canSubmitLeave,
    canRunPayroll,
    canManagePolicy,
    myTodayAttendance,
    clockingIn,
    clockingOut,
    addLeaveModal,
  ]);

  const sidebarSections = useMemo(() => {
    if (isPlatformMode) {
      return [
        {
          title: 'Platform Administration',
          items: [
            {
              id: 'tenants',
              label: 'Customer Workspaces',
              icon: <Globe size={18} strokeWidth={1.75} />,
              active: section === 'tenants',
            },
            {
              id: 'appearance',
              label: 'Appearance & Theme',
              icon: <Palette size={18} strokeWidth={1.75} />,
              active: section === 'appearance',
            },
          ],
        },
      ];
    }

    const sections = [];

    if (canManageEmployees || canManageTeam || currentUser?.employeeId) {
      sections.push({
        title: 'Personal',
        items: [
          ...(currentUser?.employeeId
            ? [
                {
                  id: 'my-workspace',
                  label: 'My Self-Service',
                  icon: <User size={18} strokeWidth={1.75} />,
                  badge: myLeaveRequests.filter((l) => l.status === 'Pending').length || undefined,
                  active: section === 'my-workspace',
                },
              ]
            : []),
          ...(canManageHelpdesk || currentUser?.employeeId
            ? [
                {
                  id: 'helpdesk',
                  label: 'HR Helpdesk & News',
                  icon: <LifeBuoy size={18} strokeWidth={1.75} />,
                  active: section === 'helpdesk',
                },
              ]
            : []),
          ...(canManageEngagement || currentUser?.employeeId
            ? [
                {
                  id: 'engagement',
                  label: 'Engagement & Kudos',
                  icon: <Award size={18} strokeWidth={1.75} />,
                  active: section === 'engagement',
                },
              ]
            : []),
        ],
      });
    }

    const workforceItems = [];
    if (canViewOrgDashboard) {
      workforceItems.push({
        id: 'overview',
        label: 'Analytics Overview',
        icon: <LayoutDashboard size={18} strokeWidth={1.75} />,
        active: section === 'overview',
      });
    }
    if (canViewEmployees) {
      workforceItems.push(
        {
          id: 'employees',
          label: 'Employees Grid',
          icon: <Users size={18} strokeWidth={1.75} />,
          badge: dashboard?.activeEmployees ?? employees.length,
          active: section === 'employees',
        },
        {
          id: 'org',
          label: 'Org Hierarchy',
          icon: <Network size={18} strokeWidth={1.75} />,
          active: section === 'org',
        },
        {
          id: 'departments',
          label: 'Departments',
          icon: <Building2 size={18} strokeWidth={1.75} />,
          badge: departments.length,
          active: section === 'departments',
        }
      );
    }
    if (moduleProjectsEnabled && (canViewEmployees || canManageProjects || canAssignProjects || currentUser?.employeeId)) {
      workforceItems.push({
        id: 'projects',
        label: 'Projects & Pool',
        icon: <FolderKanban size={18} strokeWidth={1.75} />,
        active: section === 'projects',
      });
    }
    if (moduleRecruitmentEnabled && canManageRecruitment) {
      workforceItems.push({
        id: 'recruitment',
        label: 'Recruitment & ATS',
        icon: <Briefcase size={18} strokeWidth={1.75} />,
        badge: jobRequisitions.filter((r) => r.status === 'Open').length || undefined,
        active: section === 'recruitment',
      });
    }
    if (modulePerformanceEnabled && (canManagePerformance || currentUser?.employeeId)) {
      workforceItems.push({
        id: 'performance',
        label: 'Performance & OKRs',
        icon: <Target size={18} strokeWidth={1.75} />,
        badge: performanceGoals.length || undefined,
        active: section === 'performance',
      });
    }
    if (canManageEmployees || currentUser?.employeeId) {
      workforceItems.push({
        id: 'documents',
        label: canManageEmployees || canManageTeam ? 'Document Vault' : 'My Document Vault',
        icon: <FolderLock size={18} strokeWidth={1.75} />,
        badge: documentVaultItems.length || undefined,
        active: section === 'documents',
      });
    }
    if (canManageEmployees || canManageTeam || currentUser?.employeeId) {
      workforceItems.push({
        id: 'lifecycle',
        label: 'Onboarding & Exit',
        icon: <ListChecks size={18} strokeWidth={1.75} />,
        active: section === 'lifecycle',
      });
    }
    if (canManageAssets || currentUser?.employeeId) {
      workforceItems.push({
        id: 'assets',
        label: canManageAssets ? 'Assets & Equipment' : 'My Equipment',
        icon: <Laptop size={18} strokeWidth={1.75} />,
        active: section === 'assets',
      });
    }
    if (canManageTraining || currentUser?.employeeId) {
      workforceItems.push({
        id: 'training',
        label: 'Training & LMS',
        icon: <GraduationCap size={18} strokeWidth={1.75} />,
        active: section === 'training',
      });
    }
    if (workforceItems.length > 0) {
      sections.push({ title: 'Workforce', items: workforceItems });
    }

    const timePayItems = [];
    if (moduleAttendanceEnabled) {
      timePayItems.push({
        id: 'attendance',
        label: 'Attendance & Timesheets',
        icon: <Clock size={18} strokeWidth={1.75} />,
        badge: attendanceLogs.length || undefined,
        active: section === 'attendance',
      });
      if (canManageShifts || currentUser?.employeeId) {
        timePayItems.push({
          id: 'shifts',
          label: 'Shift Schedules',
          icon: <CalendarRange size={18} strokeWidth={1.75} />,
          active: section === 'shifts',
        });
      }
    }
    if (moduleLeavesEnabled && canSubmitLeave) {
      timePayItems.push({
        id: 'leaves',
        label: canApproveLeave ? 'Leave Approvals' : 'My Leave Requests',
        icon: <CalendarCheck size={18} strokeWidth={1.75} />,
        badge: canApproveLeave
          ? (dashboard?.pendingLeaveRequests ?? 0)
          : myLeaveRequests.length,
        active: section === 'leaves',
      });
    }
    if (canSubmitExpenses || canApproveExpenses) {
      timePayItems.push({
        id: 'expenses',
        label: 'Expense Claims',
        icon: <Receipt size={18} strokeWidth={1.75} />,
        badge: expenseClaims.filter((c) => c.status === 'Pending').length || undefined,
        active: section === 'expenses',
      });
    }
    timePayItems.push({
      id: 'holidays',
      label: 'Holidays & Calendar',
      icon: <CalendarDays size={18} strokeWidth={1.75} />,
      badge: holidays.length || undefined,
      active: section === 'holidays',
    });
    if (modulePayrollEnabled && canViewOrgPayroll) {
      timePayItems.push({
        id: 'payroll',
        label: 'Payroll & Payslips',
        icon: <Wallet size={18} strokeWidth={1.75} />,
        badge: payrollRecords.length,
        active: section === 'payroll',
      });
    }
    if (canManageBenefits || currentUser?.employeeId) {
      timePayItems.push({
        id: 'benefits',
        label: 'Benefits & Comp',
        icon: <HeartHandshake size={18} strokeWidth={1.75} />,
        active: section === 'benefits',
      });
    }
    if (modulePayrollEnabled && canViewBudgets) {
      timePayItems.push({
        id: 'budgets',
        label: 'Department Budgets',
        icon: <PiggyBank size={18} strokeWidth={1.75} />,
        active: section === 'budgets',
      });
    }
    if (timePayItems.length > 0) {
      sections.push({ title: 'Time & Pay', items: timePayItems });
    }

    const adminItems = [];
    if (canManageUsers) {
      adminItems.push({
        id: 'users',
        label: 'User Management',
        icon: <UserCog size={18} strokeWidth={1.75} />,
        badge: users.length,
        active: section === 'users',
      });
    }
    if (canManageRoles) {
      adminItems.push({
        id: 'roles',
        label: 'Role Management',
        icon: <ShieldCheck size={18} strokeWidth={1.75} />,
        badge: roles.length,
        active: section === 'roles',
      });
    }
    if (canViewAudit) {
      adminItems.push({
        id: 'audit',
        label: 'Audit Trail',
        icon: <History size={18} strokeWidth={1.75} />,
        badge: auditLogs.length || undefined,
        active: section === 'audit',
      });
    }
    if (canManageWebhooks) {
      adminItems.push({
        id: 'webhooks',
        label: 'Outbound Webhooks',
        icon: <Webhook size={18} strokeWidth={1.75} />,
        active: section === 'webhooks',
      });
    }
    if (canManagePolicy) {
      adminItems.push({
        id: 'settings',
        label: 'Workspace Policy',
        icon: <SlidersHorizontal size={18} strokeWidth={1.75} />,
        active: section === 'settings',
      });
    }
    adminItems.push({
      id: 'appearance',
      label: 'Appearance & Theme',
      icon: <Palette size={18} strokeWidth={1.75} />,
      active: section === 'appearance',
    });

    sections.push({
      title: adminItems.length > 1 ? 'Administration' : 'Preferences',
      items: adminItems,
    });

    return sections;
  }, [
    section,
    currentUser?.employeeId,
    myLeaveRequests,
    canViewOrgDashboard,
    canViewEmployees,
    canManageProjects,
    canAssignProjects,
    canManageRecruitment,
    canManagePerformance,
    canManageAssets,
    canManageHelpdesk,
    canManageEngagement,
    canManageBenefits,
    canManageShifts,
    canManageTraining,
    canSubmitLeave,
    canApproveLeave,
    canSubmitExpenses,
    canApproveExpenses,
    expenseClaims,
    canViewOrgPayroll,
    canViewBudgets,
    canManageUsers,
    canManageRoles,
    canViewAudit,
    canManageWebhooks,
    canManagePolicy,
    canManageTeam,
    jobRequisitions,
    performanceGoals.length,
    auditLogs.length,
    dashboard?.activeEmployees,
    dashboard?.pendingLeaveRequests,
    employees.length,
    departments.length,
    documentVaultItems.length,
    attendanceLogs.length,
    holidays.length,
    payrollRecords.length,
    users.length,
    roles.length,
    modulePayrollEnabled,
    moduleRecruitmentEnabled,
    modulePerformanceEnabled,
    moduleAttendanceEnabled,
    moduleLeavesEnabled,
    moduleProjectsEnabled,
  ]);

  const commandPaletteItems = useMemo<CommandPaletteItem[]>(() => {
    const items: CommandPaletteItem[] = [];

    for (const sec of sidebarSections) {
      for (const navItem of sec.items) {
        items.push({
          id: `nav-${navItem.id}`,
          group: `Navigate · ${sec.title}`,
          title: navItem.label,
          subtitle: `Open ${navItem.label} workspace`,
          icon: navItem.icon,
          badge: navItem.badge !== undefined ? String(navItem.badge) : undefined,
          keywords: [navItem.id, sec.title],
          onSelect: () => dispatch(setSection(navItem.id as HrmsSectionId)),
        });
      }
    }

    if (canManageEmployees) {
      items.push(
        {
          id: 'action-add-employee',
          group: 'Quick Actions',
          title: 'Add Employee',
          subtitle: 'Create a new staff profile',
          icon: <UserPlus size={16} strokeWidth={1.75} />,
          keywords: ['hire', 'new staff', 'onboard'],
          onSelect: () => setAddEmployeeTrigger((n) => n + 1),
        },
        {
          id: 'action-import-employees',
          group: 'Quick Actions',
          title: 'Bulk Import Employees (CSV)',
          subtitle: 'Upload and validate a staff CSV roster',
          icon: <Upload size={16} strokeWidth={1.75} />,
          keywords: ['csv', 'bulk', 'upload'],
          onSelect: () => setImportCsvOpen(true),
        }
      );
    }

    if (canSubmitLeave) {
      items.push({
        id: 'action-request-leave',
        group: 'Quick Actions',
        title: 'Request Time Off',
        subtitle: 'Submit a new leave request for approval',
        icon: <CalendarPlus size={16} strokeWidth={1.75} />,
        keywords: ['leave', 'vacation', 'pto'],
        onSelect: () => addLeaveModal.openModal(),
      });
    }

    if (canSubmitExpenses) {
      items.push({
        id: 'action-submit-expense',
        group: 'Quick Actions',
        title: 'Submit Expense Claim',
        subtitle: 'File a reimbursement receipt',
        icon: <Receipt size={16} strokeWidth={1.75} />,
        keywords: ['expense', 'reimbursement', 'claim'],
        onSelect: () => {
          dispatch(setSection('expenses'));
          setSubmitExpenseTrigger((n) => n + 1);
        },
      });
    }

    if (canManageEmployees || currentUser?.employeeId) {
      items.push({
        id: 'action-upload-document',
        group: 'Quick Actions',
        title: 'Upload to Document Vault',
        subtitle: 'Store an employment record or certificate',
        icon: <FolderLock size={16} strokeWidth={1.75} />,
        keywords: ['vault', 'document', 'file'],
        onSelect: () => {
          dispatch(setSection('documents'));
          setVaultUploadTrigger((n) => n + 1);
        },
      });
    }

    items.push({
      id: 'action-toggle-theme',
      group: 'Quick Actions',
      title: theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode',
      subtitle: 'Toggle workspace color theme',
      icon: theme === 'dark' ? <Sun size={16} strokeWidth={1.75} /> : <Moon size={16} strokeWidth={1.75} />,
      keywords: ['theme', 'dark', 'light', 'appearance'],
      onSelect: () => dispatch(toggleTheme()),
    });

    if (canViewEmployees) {
      for (const emp of allEmployees) {
        items.push({
          id: `emp-${emp.id}`,
          group: 'People Directory',
          title: emp.fullName,
          subtitle: `${emp.role} · ${emp.departmentName}`,
          icon: <User size={16} strokeWidth={1.75} />,
          badge: emp.employeeCode,
          keywords: [emp.email, emp.departmentName, emp.role, emp.employeeCode],
          onSelect: () => {
            dispatch(setSection('employees'));
            dispatch(setInspectedEmployeeId(emp.id));
          },
        });
      }
    }

    return items;
  }, [
    sidebarSections,
    canManageEmployees,
    canSubmitLeave,
    canSubmitExpenses,
    canViewEmployees,
    currentUser?.employeeId,
    theme,
    allEmployees,
    dispatch,
    addLeaveModal,
  ]);

  const renderSidebarFooter = (surface: 'ink' | 'auto') => (
    <div className="d-flex flex-column gap-3">
      <div
        className="d-flex align-items-center justify-content-between gap-2 pb-2"
        style={{ borderBottom: '1px solid var(--border-color-translucent)' }}
      >
        <Switch
          controlSize="sm"
          tone="info"
          label="Dark Mode"
          checked={theme === 'dark'}
          onChange={() => dispatch(toggleTheme())}
        />
        <Badge variant="subtle" tone="info" pill>
          {theme === 'dark' ? 'Dark' : 'Light'}
        </Badge>
      </div>

      {currentUser ? (
        <UserProfileCard
          surface={surface}
          displayName={currentUser.displayName}
          roleName={currentUser.roleName}
          badgeText={currentUser.employeeCode ?? undefined}
          subtitle={
            currentUser.jobTitle
              ? `${currentUser.jobTitle}${currentUser.departmentName ? ` · ${currentUser.departmentName}` : ''}`
              : currentUser.email
          }
          avatarUrl={currentUser.avatarUrl}
          status="online"
          onOpenProfile={() => {
            setMobileNavOpen(false);
            setAccountDrawerOpen(true);
          }}
          onSignOut={() => void handleSignOut()}
        />
      ) : (
        <div className="d-flex align-items-center gap-2">
          <Avatar size="sm" initials={operatorInitials} tone="secondary" status="online" />
          <div className="small lh-sm min-w-0">
            <div className="fw-semibold text-truncate">{operatorName}</div>
            <div className="text-truncate" style={{ opacity: 0.75, fontSize: '0.75rem' }}>
              {operatorRole}
            </div>
          </div>
        </div>
      )}
    </div>
  );

  const renderCollapsedSidebarFooter = () => {
    const userInitials = currentUser
      ? currentUser.displayName
          .trim()
          .split(/\s+/)
          .filter(Boolean)
          .slice(0, 2)
          .map((p) => p[0]?.toUpperCase() ?? '')
          .join('') || 'U'
      : operatorInitials;

    return (
      <div className="d-flex flex-column align-items-center gap-2">
        <button
          type="button"
          onClick={() => dispatch(toggleTheme())}
          aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          className="btn btn-sm border-0 d-inline-flex align-items-center justify-content-center rounded-2 ocean-sidebar-toggle"
          style={{
            width: '2.25rem',
            height: '2.25rem',
            color: '#CFE8F9',
            backgroundColor: 'rgba(255, 255, 255, 0.06)',
          }}
        >
          {theme === 'dark' ? (
            <Sun size={17} strokeWidth={1.75} aria-hidden="true" />
          ) : (
            <Moon size={17} strokeWidth={1.75} aria-hidden="true" />
          )}
        </button>

        {currentUser ? (
          <>
            <button
              type="button"
              onClick={() => {
                setMobileNavOpen(false);
                setAccountDrawerOpen(true);
              }}
              aria-label={`Open account profile for ${currentUser.displayName}`}
              title={`${currentUser.displayName} (${currentUser.roleName})`}
              className="btn btn-link p-0 border-0 rounded-circle d-inline-flex align-items-center justify-content-center"
            >
              <Avatar
                size="sm"
                src={currentUser.avatarUrl ?? undefined}
                alt={currentUser.displayName}
                initials={userInitials}
                tone="secondary"
                status="online"
              />
            </button>
            <button
              type="button"
              onClick={() => void handleSignOut()}
              aria-label="Sign out"
              title="Sign out"
              className="btn btn-sm border-0 d-inline-flex align-items-center justify-content-center rounded-2 ocean-sidebar-toggle"
              style={{
                width: '2.25rem',
                height: '2.25rem',
                color: '#CFE8F9',
                backgroundColor: 'rgba(255, 255, 255, 0.06)',
              }}
            >
              <LogOut size={16} strokeWidth={1.75} aria-hidden="true" />
            </button>
          </>
        ) : (
          <Avatar size="sm" initials={userInitials} tone="secondary" status="online" />
        )}
      </div>
    );
  };

  if (!accessToken || !currentUser) {
    return (
      <LoginScreen
        brandTitle="Vynqor"
        theme={theme}
        hasAccessToken={Boolean(accessToken)}
        verifyingSession={verifyingSession}
        loggingIn={loggingIn}
        loginError={loginError}
        twoFactorRequired={twoFactorChallenge.required}
        twoFactorHint={twoFactorChallenge.hint}
        onCancelTwoFactor={() => {
          setTwoFactorChallenge({ required: false, hint: null });
          setLoginError(null);
        }}
        toast={toast}
        onLogin={handleLogin}
        onAutoDetectWorkspace={handleDiscoverWorkspace}
      />
    );
  }

  return (
    <div className="ocean-app-shell d-flex flex-column" style={{ backgroundColor: 'var(--bg-body)' }}>
      <header className="sticky-top flex-shrink-0">
        <Navbar
          flush
          headerTheme={navbarTheme}
          headerImageUrl={navbarImageUrl}
          onMenuClick={() => setMobileNavOpen(true)}
          menuLabel="Open HRMS navigation"
          brand={
            <span className="d-inline-flex align-items-center gap-2">
              <span>{orgBrandName}</span>
              <Badge variant="subtle" tone="info" pill className="d-none md:d-inline-flex">
                {currentUser?.tenantSlug ?? 'oceanslate'}
              </Badge>
            </span>
          }
          center={
            <CommandPaletteTrigger
              surface="navbar-dark"
              onClick={() => setCommandPaletteOpen(true)}
            />
          }
          tone="primary"
          actions={
            <div className="d-flex align-items-center gap-2">
              {platformReturnSession && (
                <Button size="xs" variant="subtle" tone="info" onClick={handleReturnToPlatform}>
                  Return to Platform
                </Button>
              )}
              <NotificationBell
                surface="navbar-dark"
                unreadCount={unreadNotifications}
                hasUrgent={hasUrgentNotifications}
                onClick={() => setNotificationDrawerOpen(true)}
              />
            </div>
          }
          onNavigate={(href) => {
            if (href === '#brand') {
              dispatch(setSection('overview'));
            }
          }}
        />
      </header>

      <div className="ocean-app-body flex-grow-1 d-flex flex-column lg:flex-row align-items-stretch min-w-0">
        <div className="d-none lg:d-flex">
          <SidebarNav
            flush
            tone="ink"
            collapsible
            collapsed={sidebarCollapsed}
            onCollapsedChange={(next) => dispatch(setSidebarCollapsed(next))}
            sections={sidebarSections}
            onSelect={(id) => dispatch(setSection(id as HrmsSectionId))}
            footer={renderSidebarFooter('ink')}
            collapsedFooter={renderCollapsedSidebarFooter()}
          />
        </div>

        <Drawer
          open={mobileNavOpen}
          onClose={() => setMobileNavOpen(false)}
          placement="start"
          width="290px"
          title={orgBrandName}
        >
          <SidebarNav
            fullWidth
            tone="surface"
            className="border-0 p-0 h-100"
            sections={sidebarSections}
            onSelect={(id) => {
              dispatch(setSection(id as HrmsSectionId));
              setMobileNavOpen(false);
            }}
            footer={renderSidebarFooter('auto')}
          />
        </Drawer>

        <main className="ocean-app-main flex-grow-1 min-w-0 d-flex flex-column">
          <PageHeader
            className="flex-shrink-0"
            breadcrumb={pageHeaderConfig.breadcrumb}
            title={pageHeaderConfig.title}
            subtitle={pageHeaderConfig.subtitle}
            actions={pageHeaderConfig.actions}
            onNavigateBreadcrumb={(href) => {
              if (href === '#overview') dispatch(setSection('overview'));
            }}
          />

          <div className="ocean-app-content p-3 md:p-4 flex-grow-1 d-flex flex-column gap-4">
            {Boolean(dashError) && (
              <Alert tone="danger" title="Unable to Load Dashboard">
                <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
                  <span>{getApiErrorMessage(dashError, 'Unable to load people operations data right now. Please try again.')}</span>
                  <Button size="xs" variant="outline" tone="danger" onClick={() => void refetchDash()}>
                    Retry
                  </Button>
                </div>
              </Alert>
            )}

            {loadingDash || loadingEmployees ? (
              <div className="d-flex align-items-center justify-content-center py-5 gap-3">
                <Spinner tone="primary" />
                <span className="fw-semibold">Loading people operations data...</span>
              </div>
            ) : (
              <Suspense
                fallback={
                  <div className="d-flex align-items-center justify-content-center py-5 gap-3">
                    <Spinner tone="primary" />
                    <span className="fw-semibold">Loading workspace module...</span>
                  </div>
                }
              >
                {section === 'tenants' && canManagePlatform && <PlatformTenantsWorkspace />}

                {section === 'my-workspace' && (
                  <MyWorkspaceView
                    currentUser={currentUser}
                    selfEmployee={selfEmployee}
                    operatorInitials={operatorInitials}
                    workspace={workspace}
                    orgBrandName={orgBrandName}
                    myTodayAttendance={myTodayAttendance}
                    attendanceWorkMode={attendanceWorkMode}
                    clockingIn={clockingIn}
                    clockingOut={clockingOut}
                    canSubmitLeave={canSubmitLeave}
                    myOnboardingTasks={myOnboardingTasks}
                    myPayrollRecords={myPayrollRecords}
                    myLeaveRequests={myLeaveRequests}
                    announcements={announcements}
                    onClockIn={() => void handleClockIn()}
                    onClockOut={() => void handleClockOut()}
                    onOpenAccountDrawer={() => setAccountDrawerOpen(true)}
                    onPrintVerificationLetter={(id) => void handlePrintVerificationLetter(id)}
                    onRequestLeave={openSelfLeaveModal}
                  />
                )}

                {section === 'overview' && dashboard && (
                  <OverviewWorkspace
                    dashboard={dashboard}
                    executiveAnalytics={executiveAnalytics}
                    globalFootprint={globalFootprint}
                    flightRiskReport={flightRiskReport}
                    canManageAttrition={canManageEmployees || canManageTeam}
                    showAttritionRadar={moduleAttritionEnabled}
                    onScheduleStayInterview={(emp) => {
                      void createAttritionIntervention({
                        employeeId: emp.employeeId,
                        riskScoreAtCreation: emp.riskScore,
                        riskTierAtCreation: emp.riskTier,
                        actionType: 'Stay Interview',
                        targetDate: isoDateOffset(7),
                        notes: `Proactive stay interview addressing: ${emp.primaryDriver}`,
                      })
                        .unwrap()
                        .then(() =>
                          dispatch(
                            showToast({
                              title: 'Stay Interview Scheduled',
                              body: `Created retention action plan for ${emp.employeeName}.`,
                              tone: 'success',
                            })
                          )
                        )
                        .catch((err) =>
                          dispatch(
                            showToast({
                              title: 'Action Failed',
                              body: getApiErrorMessage(err),
                              tone: 'danger',
                            })
                          )
                        );
                    }}
                    onCreateRetentionPlan={async (emp, actionType, targetDate, notes) => {
                      try {
                        await createAttritionIntervention({
                          employeeId: emp.employeeId,
                          riskScoreAtCreation: emp.riskScore,
                          riskTierAtCreation: emp.riskTier,
                          actionType,
                          targetDate,
                          notes,
                        }).unwrap();
                        dispatch(
                          showToast({
                            title: 'Retention Plan Saved',
                            body: `Logged ${actionType} for ${emp.employeeName}.`,
                            tone: 'success',
                          })
                        );
                      } catch (err) {
                        dispatch(
                          showToast({
                            title: 'Save Failed',
                            body: getApiErrorMessage(err),
                            tone: 'danger',
                          })
                        );
                      }
                    }}
                    onMarkRetained={(interventionId) => {
                      void updateAttritionInterventionStatus({
                        id: interventionId,
                        status: 'Retained',
                        notes: 'Confirmed retained following retention check-in.',
                      })
                        .unwrap()
                        .then(() =>
                          dispatch(
                            showToast({
                              title: 'Employee Marked Retained',
                              body: 'Updated attrition radar and risk score.',
                              tone: 'success',
                            })
                          )
                        );
                    }}
                    onInspectEmployee={(id) => dispatch(setInspectedEmployeeId(id))}
                    chartColors={activePaletteMeta.chartColors}
                    attendanceAvailability={attendanceAvailability}
                    geoData={geoData}
                  />
                )}

                {section === 'employees' && (
                  <EmployeesGridWorkspace
                    employees={employees}
                    canManageEmployees={canManageEmployees}
                    onSelectionChange={setSelectedEmployees}
                    onInspectEmployee={(id) => dispatch(setInspectedEmployeeId(id))}
                  />
                )}

                {section === 'org' && (
                  <OrgWorkspace
                    orgTree={orgTree}
                    selectedEmployeeId={inspectedEmployeeId}
                    onSelectEmployee={(id) => dispatch(setInspectedEmployeeId(id))}
                  />
                )}

                {section === 'departments' && (
                  <DepartmentsWorkspace
                    departments={departments}
                    canManageDepartments={canManageDepartments}
                    onEditDepartment={openEditDepartment}
                  />
                )}

                {section === 'recruitment' && (
                  <RecruitmentWorkspace
                    jobRequisitions={jobRequisitions}
                    candidates={candidates}
                    loadingCandidates={loadingCandidates}
                    departments={departments}
                    employees={employees}
                    onPrintOfferLetter={(id) => void handlePrintOfferLetter(id)}
                    newReqTrigger={newReqTrigger}
                    addCandidateTrigger={addCandidateTrigger}
                  />
                )}

                {section === 'performance' && (
                  <PerformanceWorkspace
                    performanceGoals={performanceGoals}
                    performanceReviews={performanceReviews}
                    loadingGoals={loadingGoals}
                    loadingReviews={loadingReviews}
                    employees={employees}
                    currentEmployeeId={currentUser?.employeeId}
                    canManagePerformance={canManagePerformance}
                    addGoalTrigger={addGoalTrigger}
                    startReviewTrigger={startReviewTrigger}
                  />
                )}

                {section === 'documents' && (
                  <DocumentsWorkspace
                    documentVaultItems={documentVaultItems}
                    loadingVault={loadingVault}
                    employees={employees}
                    allEmployees={allEmployees}
                    currentEmployeeId={currentUser?.employeeId}
                    canManageEmployees={canManageEmployees}
                    canManageTeam={canManageTeam}
                    teamEmployeeSet={teamEmployeeSet}
                    onPreviewDocument={(doc, empName) => void openVaultPreview(doc, empName)}
                    onDownloadDocument={(empId, docId, fileName) =>
                      void handleDownloadDocumentFile(empId, docId, fileName)
                    }
                    onVerifyDocument={(doc) => void handleReviewVaultDoc(doc, 'Verified')}
                    onDeleteDocument={(doc) => void handleDeleteVaultDoc(doc)}
                    uploadTrigger={vaultUploadTrigger}
                  />
                )}

                {section === 'attendance' && (
                  <AttendanceWorkspace
                    attendanceLogs={attendanceLogs}
                    employees={employees}
                    currentEmployeeId={currentUser.employeeId}
                    canManageEmployees={canManageEmployees}
                    canApproveRequests={canApproveLeave || canManageEmployees}
                    myTodayAttendance={myTodayAttendance}
                    attendanceWorkMode={attendanceWorkMode}
                    onChangeWorkMode={setAttendanceWorkMode}
                    clockingIn={clockingIn}
                    clockingOut={clockingOut}
                    onClockIn={() => void handleClockIn()}
                    onClockOut={() => void handleClockOut()}
                  />
                )}

                {section === 'holidays' && (
                  <HolidaysWorkspace
                    holidays={holidays}
                    leaveRequests={leaveRequests}
                    canManageHolidays={canManageDepartments || canManagePolicy}
                    addTrigger={addHolidayTrigger}
                  />
                )}

                {section === 'leaves' && (
                  <LeavesWorkspace
                    leaveRequests={leaveRequests}
                    employees={allEmployees}
                    currentEmployeeId={currentUser?.employeeId}
                    canApproveLeave={canApproveLeave}
                    onDecideLeave={(id, approve) => void handleLeaveDecision(id, approve)}
                  />
                )}

                {section === 'expenses' && (
                  <ExpensesWorkspace
                    expenseClaims={expenseClaims}
                    loadingExpenses={loadingExpenses}
                    employees={employees}
                    currentEmployeeId={currentUser?.employeeId}
                    canSubmitExpenses={canSubmitExpenses}
                    canSelectAnyEmployee={hasAnyPermission('expenses.approve', 'employees.manage')}
                    canApproveAllExpenses={hasAnyPermission(
                      'expenses.approve',
                      'payroll.run',
                      'employees.manage'
                    )}
                    canManageTeam={canManageTeam}
                    teamEmployeeSet={teamEmployeeSet}
                    onPreviewReceipt={(claim) => void openExpenseReceiptPreview(claim)}
                    submitTrigger={submitExpenseTrigger}
                  />
                )}

                {section === 'payroll' && (
                  <PayrollWorkspace
                    payrollRecords={payrollRecords}
                    payrollMonth={payrollMonth}
                    payrollYear={payrollYear}
                    payrollYearOptions={payrollYearOptions}
                    selectedPeriodLabel={selectedPeriodLabel}
                    orgBrandName={orgBrandName}
                    workspace={workspace}
                    employees={allEmployees}
                    currentEmployeeId={currentUser?.employeeId}
                    canRunPayroll={canRunPayroll}
                    onChangeMonth={setPayrollMonth}
                    onChangeYear={setPayrollYear}
                  />
                )}

                {section === 'users' && (
                  <UsersWorkspace
                    users={users}
                    roles={roles}
                    allEmployees={allEmployees}
                    permissionCatalog={permissionCatalog}
                    createTrigger={createUserTrigger}
                    requestedModal={requestedUserModal}
                  />
                )}

                {section === 'roles' && (
                  <RolesWorkspace
                    roles={roles}
                    permissionCatalog={permissionCatalog}
                    createTrigger={createRoleTrigger}
                  />
                )}

                {section === 'audit' && (
                  <AuditWorkspace
                    auditLogs={auditLogs}
                    loadingAudit={loadingAudit}
                    payrollYear={payrollYear}
                    payrollMonth={payrollMonth}
                    systemHealth={systemHealth}
                    checkingHealth={checkingHealth}
                    onRefetchHealth={() => void refetchHealth()}
                    exportTrigger={exportAuditTrigger}
                  />
                )}

                {section === 'appearance' && <AppearanceWorkspace />}

                {section === 'settings' && (
                  <WorkspacePolicyWorkspace
                    workspace={workspace}
                    departments={departments}
                    employees={employees}
                    saveTrigger={savePolicyTrigger}
                  />
                )}

                {section === 'lifecycle' && (
                  <LifecycleWorkspace
                    employees={allEmployees}
                    canManageLifecycle={canManageEmployees}
                  />
                )}

                {section === 'assets' && (
                  <AssetsWorkspace
                    employees={allEmployees}
                    canManageAssets={canManageAssets}
                  />
                )}

                {section === 'helpdesk' && (
                  <HelpdeskWorkspace canManageHelpdesk={canManageHelpdesk} />
                )}

                {section === 'benefits' && (
                  <BenefitsWorkspace
                    currentEmployeeId={currentUser?.employeeId}
                    canManageBenefits={canManageBenefits}
                  />
                )}

                {section === 'shifts' && (
                  <ShiftsWorkspace
                    employees={allEmployees}
                    currentEmployeeId={currentUser?.employeeId}
                    canManageShifts={canManageShifts}
                    globalFootprint={globalFootprint}
                  />
                )}

                {section === 'training' && (
                  <TrainingWorkspace
                    employees={allEmployees}
                    currentEmployeeId={currentUser?.employeeId}
                    canManageTraining={canManageTraining}
                  />
                )}

                {section === 'engagement' && (
                  <EngagementWorkspace
                    employees={allEmployees}
                    currentEmployeeId={currentUser?.employeeId}
                    canManageEngagement={canManageEngagement}
                  />
                )}

                {section === 'budgets' && (
                  <BudgetsWorkspace
                    canManageBudgets={canManageBudgets}
                    chartColors={activePaletteMeta.chartColors}
                  />
                )}

                {section === 'projects' && (
                  <ProjectsWorkspace
                    canManageProjects={canManageProjects}
                    canAssignProjects={canAssignProjects}
                    currentEmployeeId={currentUser?.employeeId}
                    departments={departments}
                    employees={allEmployees}
                    chartColors={activePaletteMeta.chartColors}
                  />
                )}

                {section === 'webhooks' && <WebhooksWorkspace />}
              </Suspense>
            )}
          </div>
        </main>
      </div>

      {/* Employee 360° Drawer powered by Tabs + DetailList + LeaveBalanceCard + Stepper + Timeline */}
      <Suspense fallback={null}>
        <EmployeeModalsAndDrawer
          inspectedEmployee={inspectedEmployee}
          inspectedEmployeeUser={inspectedEmployeeUser}
          allEmployees={allEmployees}
          employees={employees}
          departments={departments}
          roles={roles}
          dashboard={dashboard}
          workspace={workspace}
          currentUser={currentUser}
          canManageEmployees={canManageEmployees}
          canViewEmployees={canViewEmployees}
          canManageUsers={canManageUsers}
          canViewOrgPayroll={canViewOrgPayroll}
          addTrigger={addEmployeeTrigger}
          onCloseDrawer={() => dispatch(setInspectedEmployeeId(null))}
          onPrintVerificationLetter={(id) => void handlePrintVerificationLetter(id)}
          onRequestLeaveForEmployee={(empId) => {
            setLeaveForm((p) => ({ ...p, employeeId: empId }));
            addLeaveModal.openModal();
          }}
          onRequestUserAccessModal={({ editUser, linkEmployee }) => {
            setRequestedUserModal({
              key: Date.now(),
              editUser,
              linkEmployee,
            });
            dispatch(setInspectedEmployeeId(null));
            dispatch(setSection('users'));
          }}
          onPreviewDocument={(doc, empName) => void openVaultPreview(doc, empName)}
          onDownloadDocument={(empId, docId, fileName) =>
            void handleDownloadDocumentFile(empId, docId, fileName)
          }
        />
      </Suspense>

      <Modal
        open={deptModal.isOpen}
        onClose={deptModal.closeModal}
        title={editingDept ? `Edit ${editingDept.name}` : 'Add Department'}
        subtitle="Define functional team details and department code"
        footer={
          <>
            <Button variant="subtle" tone="secondary" onClick={deptModal.closeModal}>
              Cancel
            </Button>
            <Button onClick={() => void handleSaveDepartment()}>
              {editingDept ? 'Save Department' : 'Create Department'}
            </Button>
          </>
        }
      >
        <div className="d-flex flex-column gap-3">
          <TextField
            label="Department Name"
            placeholder="Product Management"
            value={deptForm.name}
            onChange={(e) => setDeptForm((p) => ({ ...p, name: e.target.value }))}
          />
          <TextField
            label="Department Code"
            placeholder="PROD"
            value={deptForm.code}
            onChange={(e) => setDeptForm((p) => ({ ...p, code: e.target.value }))}
          />
          <TextField
            label="Description"
            placeholder="Product strategy, roadmap, and analytics"
            value={deptForm.description}
            onChange={(e) => setDeptForm((p) => ({ ...p, description: e.target.value }))}
          />
        </div>
      </Modal>

      <Modal
        open={addLeaveModal.isOpen}
        onClose={addLeaveModal.closeModal}
        title="Request Leave"
        footer={
          <>
            <Button variant="subtle" tone="secondary" onClick={addLeaveModal.closeModal}>
              Cancel
            </Button>
            <Button onClick={() => void handleSubmitLeave()}>Submit Request</Button>
          </>
        }
      >
        <div className="d-flex flex-column gap-3">
          <SelectField
            label="Employee"
            value={leaveForm.employeeId}
            disabled={!canApproveLeave && !canManageEmployees}
            onChange={(e) => setLeaveForm((p) => ({ ...p, employeeId: e.target.value }))}
            options={employees.map((e) => ({
              value: e.id,
              label: `${e.fullName} (${e.annualLeaveBalance}d annual left)`,
            }))}
          />
          <SelectField
            label="Leave Type"
            value={leaveForm.leaveType}
            onChange={(e) => setLeaveForm((p) => ({ ...p, leaveType: e.target.value }))}
            options={[
              { value: 'Annual', label: 'Annual Leave' },
              { value: 'Sick', label: 'Sick Leave' },
              { value: 'WorkFromHome', label: 'Work From Home' },
            ]}
          />
          <TextField
            label="Start Date"
            type="date"
            value={leaveForm.startDate}
            onChange={(e) => setLeaveForm((p) => ({ ...p, startDate: e.target.value }))}
          />
          <TextField
            label="End Date"
            type="date"
            value={leaveForm.endDate}
            onChange={(e) => setLeaveForm((p) => ({ ...p, endDate: e.target.value }))}
          />
          <TextField
            label="Reason"
            placeholder="Family travel"
            value={leaveForm.reason}
            onChange={(e) => setLeaveForm((p) => ({ ...p, reason: e.target.value }))}
          />
        </div>
      </Modal>

      <ConfirmDialog
        open={confirmOffboardOpen}
        onClose={() => setConfirmOffboardOpen(false)}
        onConfirm={() => void handleOffboardSelected()}
        title="Offboard Selected Employees?"
        description={
          <div className="d-flex flex-column gap-2">
            <span>
              This will mark {selectedEmployees.length} selected employee(s) as inactive.
            </span>
            {loadingOffboardImpact ? (
              <span className="small" style={{ color: 'var(--fg-3)' }}>
                Checking assigned hardware, checklists, leaves, and expense claims...
              </span>
            ) : (
              offboardImpact.length > 0 && (
                <div
                  className="rounded-2 p-2 small d-flex flex-column gap-1"
                  style={{
                    backgroundColor: 'var(--bg-1)',
                    border: '1px solid var(--border-color)',
                  }}
                >
                  {offboardImpact.map((imp) => (
                    <div key={imp.employeeId}>
                      <strong>{imp.fullName}:</strong> {imp.assignedAssetsCount} asset(s),{' '}
                      {imp.pendingTasksCount} checklist task(s), {imp.pendingLeavesCount}{' '}
                      leave(s), {imp.pendingExpensesCount} claim(s)
                    </div>
                  ))}
                </div>
              )
            )}
          </div>
        }
        confirmLabel="Confirm Offboard"
        tone="danger"
      />

      {/* Logged-in User Account & Profile Details Drawer */}
      <Drawer
        open={accountDrawerOpen && Boolean(currentUser)}
        onClose={() => setAccountDrawerOpen(false)}
        title={currentUser?.displayName ?? 'My Account'}
        subtitle={
          currentUser
            ? `${currentUser.roleName}${currentUser.employeeCode ? ` · ${currentUser.employeeCode}` : ''}`
            : ''
        }
        width="440px"
        footer={
          <>
            <Button
              variant="outline"
              tone="danger"
              onClick={() => void handleSignOut()}
            >
              Sign Out
            </Button>
            <Button
              variant="outline"
              tone="secondary"
              onClick={() => {
                setChangePasswordError(null);
                setChangePasswordOpen(true);
              }}
            >
              Change Password
            </Button>
            {currentUser?.employeeId && (
              <Button
                variant="subtle"
                tone="primary"
                onClick={() => {
                  const empId = currentUser.employeeId;
                  setAccountDrawerOpen(false);
                  if (empId) dispatch(setInspectedEmployeeId(empId));
                }}
              >
                Employee 360°
              </Button>
            )}
            <Button variant="subtle" tone="secondary" onClick={() => setAccountDrawerOpen(false)}>
              Close
            </Button>
          </>
        }
      >
        {currentUser && (
          <div className="d-flex flex-column gap-4">
            <Card variant="subtle">
              <div className="d-flex flex-wrap align-items-center justify-content-between gap-3">
                <div className="d-flex align-items-center gap-3 min-w-0">
                  <Avatar
                    size="xl"
                    src={currentUser.avatarUrl ?? undefined}
                    alt={currentUser.displayName}
                    initials={operatorInitials}
                    tone="primary"
                    status="online"
                  />
                  <div className="min-w-0">
                    <div className="fw-bold fs-6 text-truncate">{currentUser.displayName}</div>
                    <div className="small text-truncate" style={{ color: 'var(--fg-3)' }}>
                      {currentUser.email}
                    </div>
                    <div className="d-flex align-items-center gap-1 flex-wrap mt-2">
                      <Badge variant="subtle" tone="primary" pill>
                        {currentUser.roleName}
                      </Badge>
                      {currentUser.departmentName && (
                        <Badge variant="subtle" tone="secondary" pill>
                          {currentUser.departmentName}
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>

                {currentUser.employeeId && (
                  <div className="d-flex align-items-center gap-2">
                    <input
                      ref={accountAvatarInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      className="d-none"
                      onChange={(e) => {
                        const file = e.target.files?.[0] ?? null;
                        if (currentUser.employeeId && file) {
                          void uploadAvatar({ employeeId: currentUser.employeeId, file })
                            .unwrap()
                            .then(() =>
                              dispatch(
                                showToast({
                                  title: 'Profile Photo Updated',
                                  body: 'Profile picture saved successfully.',
                                  tone: 'success',
                                })
                              )
                            )
                            .catch((err) =>
                              dispatch(
                                showToast({
                                  title: 'Photo Upload Failed',
                                  body: getApiErrorMessage(err),
                                  tone: 'danger',
                                })
                              )
                            )
                            .finally(() => {
                              if (accountAvatarInputRef.current) {
                                accountAvatarInputRef.current.value = '';
                              }
                            });
                        }
                      }}
                    />
                    <Button
                      size="xs"
                      variant="outline"
                      tone="primary"
                      loading={uploadingAvatar}
                      onClick={() => accountAvatarInputRef.current?.click()}
                    >
                      {currentUser.avatarUrl ? 'Change Photo' : 'Upload Photo'}
                    </Button>
                  </div>
                )}
              </div>
            </Card>

            <DetailList
              columns={1}
              items={[
                { label: 'Full Name', value: currentUser.displayName },
                { label: 'Username', value: currentUser.username },
                { label: 'Work Email', value: currentUser.email },
                { label: 'Assigned Role', value: `${currentUser.roleName} (${currentUser.roleCode})` },
                {
                  label: 'Employee Record',
                  value: currentUser.employeeCode
                    ? `${currentUser.employeeCode} · ${currentUser.employeeFullName ?? currentUser.displayName}`
                    : 'Not linked to staff directory',
                },
                { label: 'Job Title', value: currentUser.jobTitle || '—' },
                { label: 'Department', value: currentUser.departmentName || '—' },
                { label: 'Work Location', value: currentUser.location || '—' },
                {
                  label: 'Last Sign-In',
                  value: currentUser.lastLoginAtUtc
                    ? new Date(currentUser.lastLoginAtUtc).toLocaleString()
                    : 'Current session',
                },
              ]}
            />

            <div>
              <div className="small fw-semibold mb-2" style={{ color: 'var(--fg-2)' }}>
                Role Permissions ({currentUser.permissions.length})
              </div>
              <div className="d-flex flex-wrap gap-2">
                {currentUser.permissions.map((perm) => {
                  const meta = permissionCatalog.find((p) => p.code === perm);
                  return (
                    <Badge key={perm} variant="subtle" tone="info" pill>
                      {meta?.label ?? perm}
                    </Badge>
                  );
                })}
              </div>
            </div>

            <SecuritySettingsPanel twoFactorEnabled={Boolean(currentUser.twoFactorEnabled)} />
          </div>
        )}
      </Drawer>

      {/* Inline Document Preview & Review Modal */}
      {previewTarget && (
        <DocumentPreviewModal
          open
          onClose={closeVaultPreview}
          title={previewTarget.doc.title}
          fileName={previewTarget.doc.fileName}
          contentType={previewPayload.contentType || previewTarget.doc.contentType}
          sizeBytes={previewTarget.doc.sizeBytes}
          category={previewTarget.doc.category}
          employeeName={previewTarget.employeeName}
          statusBadge={getDocStatusMeta(previewTarget.doc.status)}
          expiresOn={previewTarget.doc.expiresOn ? previewTarget.doc.expiresOn.slice(0, 10) : null}
          notes={previewTarget.doc.notes}
          rejectionReason={previewTarget.doc.rejectionReason}
          previewUrl={previewPayload.blobUrl}
          textPreview={previewPayload.textPreview}
          loading={previewPayload.loading}
          error={previewPayload.error}
          onDownload={() => {
            if (previewTarget.source === 'expense') {
              void (async () => {
                try {
                  const res = await fetchExpenseReceipt({
                    id: previewTarget.doc.id,
                    fileName: previewTarget.doc.fileName,
                    contentType: previewTarget.doc.contentType,
                    inline: false,
                  }).unwrap();
                  const link = document.createElement('a');
                  link.href = res.blobUrl;
                  link.download = res.fileName;
                  document.body.appendChild(link);
                  link.click();
                  link.remove();
                  setTimeout(() => URL.revokeObjectURL(res.blobUrl), 1500);
                } catch (err) {
                  dispatch(showToast({ title: 'Download Failed', body: getApiErrorMessage(err), tone: 'danger' }));
                }
              })();
              return;
            }
            void handleDownloadDocumentFile(
              previewTarget.doc.employeeId,
              previewTarget.doc.id,
              previewTarget.doc.fileName
            );
          }}
          canReview={
            previewTarget.source !== 'expense' &&
            (canManageEmployees ||
              (canManageTeam && teamEmployeeSet.has(previewTarget.doc.employeeId)))
          }
          reviewing={reviewingDocument}
          onVerify={() => void handleReviewVaultDoc(previewTarget.doc, 'Verified')}
          onReject={(reason) =>
            void handleReviewVaultDoc(previewTarget.doc, 'Rejected', reason)
          }
        />
      )}

      <ChangePasswordModal
        open={changePasswordOpen}
        onClose={() => {
          setChangePasswordOpen(false);
          setChangePasswordError(null);
        }}
        loading={changingPassword}
        error={changePasswordError}
        userName={currentUser?.displayName}
        onSubmit={handleChangePassword}
      />

      <NotificationCenterDrawer
        open={notificationDrawerOpen}
        onClose={() => setNotificationDrawerOpen(false)}
        items={notificationItems}
        unreadCount={unreadNotifications}
        loading={loadingNotifications}
        scanning={runningComplianceSweep}
        canRunComplianceSweep={canManageEmployees || canManagePolicy}
        onRunComplianceSweep={() => void handleRunComplianceSweep()}
        onMarkRead={(id) => void markNotificationRead(id)}
        onMarkAllRead={() => void markAllNotificationsRead()}
        onDismiss={(id) => void dismissNotification(id)}
        onNavigateTarget={(item) => {
          if (!item.isRead) {
            void markNotificationRead(item.id);
          }
          if (item.targetSection && allowedSections.includes(item.targetSection as HrmsSectionId)) {
            dispatch(setSection(item.targetSection as HrmsSectionId));
          }
          setNotificationDrawerOpen(false);
        }}
      />

      <BulkImportModal
        open={importCsvOpen}
        onClose={() => setImportCsvOpen(false)}
        file={importCsvFile}
        onFileChange={(f) => {
          setImportCsvFile(f);
          setImportCsvPreview(null);
        }}
        previewResult={importCsvPreview}
        validating={validatingCsv}
        importing={committingCsv}
        onDownloadTemplate={() =>
          void handleDownloadCsvReport('/api/employees/import-template.csv', 'employee-import-template.csv')
        }
        onValidateDryRun={() => void handleDryRunImport()}
        onCommitImport={() => void handleCommitCsvImport()}
      />

      <CommandPalette
        open={commandPaletteOpen}
        onClose={() => setCommandPaletteOpen(false)}
        items={commandPaletteItems}
      />

      {toast && (
        <div style={{ position: 'fixed', bottom: '1.25rem', right: '1.25rem', zIndex: 1080 }}>
          <Toast
            open
            onClose={() => dispatch(clearToast())}
            title={toast.title}
            meta="Just now"
            tone={toast.tone}
          >
            {toast.body}
          </Toast>
        </div>
      )}
    </div>
  );
}

import { useMemo, useState } from 'react';
import {
  Award,
  Briefcase,
  CheckCircle2,
  Clock,
  Download,
  FolderKanban,
  Layers,
  PauseCircle,
  PlayCircle,
  Plus,
  Sparkles,
  Trash2,
  Users,
} from 'lucide-react';
import {
  Badge,
  BarChart,
  Button,
  Card,
  Chip,
  EmptyState,
  FilterBar,
  Modal,
  Progress,
  ProjectTimesheetCard,
  ResourceAllocationCard,
  SelectField,
  StatCard,
  Switch,
  Tabs,
  TextField,
  type ThemeTone,
} from '@oceanslate/ui';
import {
  getApiErrorMessage,
  useAssignProjectResourceMutation,
  useCreateProjectMutation,
  useDecideProjectTimesheetMutation,
  useDeleteEmployeeSkillMutation,
  useDownloadReportCsvMutation,
  useGetBenchSkillMatchesQuery,
  useGetEmployeeSkillsQuery,
  useGetProjectTimesheetsQuery,
  useGetProjectUtilizationQuery,
  useGetProjectsQuery,
  useGetResourcePoolQuery,
  useReleaseProjectAllocationMutation,
  useSubmitProjectTimesheetMutation,
  useUpdateProjectStatusMutation,
  useUpsertEmployeeSkillMutation,
  useVerifyEmployeeSkillMutation,
  type DepartmentDto,
  type EmployeeDto,
  type ProjectSummaryDto,
  type ResourcePoolMemberDto,
} from '../../store/hrmsApi';
import { useAppDispatch } from '../../store/hooks';
import { showToast } from '../../store/uiSlice';
import { isoDateOffset } from '../../utils/hrmsHelpers';

interface ProjectsWorkspaceProps {
  canManageProjects: boolean;
  canAssignProjects: boolean;
  currentEmployeeId?: string | null;
  departments: DepartmentDto[];
  employees: EmployeeDto[];
  chartColors: readonly string[];
}

const PRIORITY_OPTIONS = [
  { value: 'Critical', label: 'Critical' },
  { value: 'High', label: 'High' },
  { value: 'Medium', label: 'Medium' },
  { value: 'Low', label: 'Low' },
];

const BILLABLE_OPTIONS = [
  { value: 'Billable', label: 'Billable' },
  { value: 'Internal', label: 'Internal' },
  { value: 'Shadow', label: 'Shadow / Ramp-up' },
];

const POOL_STATUS_OPTIONS = [
  { value: 'all', label: 'All Capacity States' },
  { value: 'Available Bench', label: 'Bench (Available Now)' },
  { value: 'Partially Allocated', label: 'Partially Allocated' },
  { value: 'Fully Allocated', label: 'Fully Allocated (80–100%)' },
];

const TIMESHEET_STATUS_OPTIONS = [
  { value: 'all', label: 'All Timesheet States' },
  { value: 'Submitted', label: 'Pending Approval' },
  { value: 'Approved', label: 'Approved' },
  { value: 'Rejected', label: 'Returned' },
];

const SKILL_CATEGORY_OPTIONS = [
  { value: 'Frontend', label: 'Frontend' },
  { value: 'Backend', label: 'Backend' },
  { value: 'Cloud & DevOps', label: 'Cloud & DevOps' },
  { value: 'Data & AI', label: 'Data & AI' },
  { value: 'Design & Product', label: 'Design & Product' },
  { value: 'Security', label: 'Security' },
  { value: 'Finance & Ops', label: 'Finance & Ops' },
  { value: 'Leadership', label: 'Leadership' },
];

const SKILL_LEVEL_OPTIONS = [
  { value: '1', label: '1 - Beginner' },
  { value: '2', label: '2 - Intermediate' },
  { value: '3', label: '3 - Advanced' },
  { value: '4', label: '4 - Expert' },
];

const PROJECT_STATUS_FILTER_OPTIONS = [
  { value: 'all', label: 'All Project Stages' },
  { value: 'Active', label: 'Active' },
  { value: 'Planned', label: 'Planned' },
  { value: 'OnHold', label: 'On Hold' },
  { value: 'Completed', label: 'Completed' },
];

function getProjectStatusTone(status: string): ThemeTone {
  switch (status) {
    case 'Active':
      return 'success';
    case 'Planned':
      return 'info';
    case 'OnHold':
      return 'warning';
    case 'Completed':
      return 'secondary';
    default:
      return 'primary';
  }
}

function getPriorityTone(priority: string): ThemeTone {
  switch (priority) {
    case 'Critical':
      return 'danger';
    case 'High':
      return 'warning';
    case 'Medium':
      return 'info';
    default:
      return 'secondary';
  }
}

export function ProjectsWorkspace({
  canManageProjects,
  canAssignProjects,
  currentEmployeeId,
  departments,
  employees,
  chartColors,
}: ProjectsWorkspaceProps) {
  const dispatch = useAppDispatch();
  const [activeTab, setActiveTab] = useState<string>('pool');

  const [poolSearch, setPoolSearch] = useState('');
  const [poolDeptFilter, setPoolDeptFilter] = useState('all');
  const [poolStatusFilter, setPoolStatusFilter] = useState('all');

  const [projectSearch, setProjectSearch] = useState('');
  const [projectStatusFilter, setProjectStatusFilter] = useState('all');

  const [timesheetSearch, setTimesheetSearch] = useState('');
  const [timesheetStatusFilter, setTimesheetStatusFilter] = useState('all');

  const [requiredSkillsQuery, setRequiredSkillsQuery] = useState('React 19, TypeScript');
  const [minSkillProficiency, setMinSkillProficiency] = useState(2);
  const [onlyBenchCapacity, setOnlyBenchCapacity] = useState(false);

  const [createProjectOpen, setCreateProjectOpen] = useState(false);
  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [timesheetModalOpen, setTimesheetModalOpen] = useState(false);
  const [skillModalOpen, setSkillModalOpen] = useState(false);

  const [skillForm, setSkillForm] = useState({
    employeeId: currentEmployeeId ?? '',
    skillName: '',
    category: 'Frontend',
    proficiencyLevel: '3',
    yearsExperience: '4',
    certificationName: '',
  });

  const [timesheetForm, setTimesheetForm] = useState({
    projectId: '',
    employeeId: currentEmployeeId ?? '',
    weekStartDate: isoDateOffset(-7),
    billableHours: '32',
    internalHours: '8',
    hourlyRate: '',
    notes: '',
  });

  const [projectForm, setProjectForm] = useState({
    code: '',
    name: '',
    clientName: '',
    departmentId: departments[0]?.id ?? '',
    leadEmployeeId: '',
    priority: 'High',
    startDate: isoDateOffset(0),
    endDate: isoDateOffset(120),
    allocatedBudget: '75000',
    description: '',
  });

  const [assignForm, setAssignForm] = useState({
    projectId: '',
    employeeId: '',
    roleOnProject: '',
    allocationPercent: '50',
    billableType: 'Billable',
    hourlyRate: '',
    startDate: isoDateOffset(0),
    endDate: isoDateOffset(90),
    notes: '',
  });

  const { data: projects = [], isLoading: loadingProjects } = useGetProjectsQuery();
  const { data: poolMembers = [], isLoading: loadingPool } = useGetResourcePoolQuery();
  const { data: timesheets = [], isLoading: loadingTimesheets } = useGetProjectTimesheetsQuery();
  const { data: utilizationRows = [] } = useGetProjectUtilizationQuery();
  const { data: allSkills = [] } = useGetEmployeeSkillsQuery();
  const { data: matchedCandidates = [] } = useGetBenchSkillMatchesQuery({
    requiredSkills: requiredSkillsQuery.trim() || undefined,
    minProficiency: minSkillProficiency,
    onlyWithCapacity: onlyBenchCapacity,
  });

  const [createProject, { isLoading: creatingProject }] = useCreateProjectMutation();
  const [updateProjectStatus, { isLoading: updatingStatus }] = useUpdateProjectStatusMutation();
  const [assignResource, { isLoading: assigningResource }] = useAssignProjectResourceMutation();
  const [releaseAllocation] = useReleaseProjectAllocationMutation();
  const [submitTimesheet, { isLoading: submittingTimesheet }] = useSubmitProjectTimesheetMutation();
  const [decideTimesheet] = useDecideProjectTimesheetMutation();
  const [upsertSkill, { isLoading: savingSkill }] = useUpsertEmployeeSkillMutation();
  const [verifySkill] = useVerifyEmployeeSkillMutation();
  const [deleteSkill] = useDeleteEmployeeSkillMutation();
  const [downloadReportCsv, { isLoading: exportingCsv }] = useDownloadReportCsvMutation();

  const skillsByEmployee = useMemo(() => {
    const map = new Map<
      string,
      Array<{ name: string; proficiency: string; isVerified: boolean }>
    >();
    for (const sk of allSkills) {
      const list = map.get(sk.employeeId) ?? [];
      list.push({
        name: sk.skillName,
        proficiency: sk.proficiencyLabel,
        isVerified: sk.isVerified,
      });
      map.set(sk.employeeId, list);
    }
    return map;
  }, [allSkills]);

  const distinctSkillNames = useMemo(
    () =>
      Array.from(new Set(allSkills.map((s) => s.skillName)))
        .sort((a, b) => a.localeCompare(b))
        .slice(0, 10),
    [allSkills]
  );

  const metrics = useMemo(() => {
    const activeProjects = projects.filter((p) => p.status === 'Active').length;
    const plannedProjects = projects.filter((p) => p.status === 'Planned').length;
    const totalBudget = projects
      .filter((p) => p.status !== 'Completed')
      .reduce((acc, p) => acc + p.allocatedBudget, 0);
    const benchMembers = poolMembers.filter((m) => m.availablePercent > 0).length;
    const fullBenchMembers = poolMembers.filter((m) => m.allocatedPercent === 0).length;
    const avgUtilization =
      poolMembers.length > 0
        ? Math.round(
            poolMembers.reduce((acc, m) => acc + m.allocatedPercent, 0) / poolMembers.length
          )
        : 0;
    return {
      activeProjects,
      plannedProjects,
      totalBudget,
      benchMembers,
      fullBenchMembers,
      avgUtilization,
    };
  }, [projects, poolMembers]);

  const departmentFilterOptions = useMemo(
    () => [
      { value: 'all', label: 'All Departments' },
      ...departments.map((d) => ({ value: d.name, label: d.name })),
    ],
    [departments]
  );

  const filteredPool = useMemo(() => {
    const q = poolSearch.trim().toLowerCase();
    return poolMembers.filter((m) => {
      if (poolDeptFilter !== 'all' && m.departmentName !== poolDeptFilter) return false;
      if (poolStatusFilter !== 'all' && m.poolStatus !== poolStatusFilter) return false;
      if (!q) return true;
      return (
        m.fullName.toLowerCase().includes(q) ||
        m.employeeCode.toLowerCase().includes(q) ||
        m.roleTitle.toLowerCase().includes(q) ||
        m.departmentName.toLowerCase().includes(q) ||
        m.assignments.some(
          (a) =>
            a.projectName.toLowerCase().includes(q) ||
            a.projectCode.toLowerCase().includes(q) ||
            a.roleOnProject.toLowerCase().includes(q)
        )
      );
    });
  }, [poolMembers, poolSearch, poolDeptFilter, poolStatusFilter]);

  const filteredProjects = useMemo(() => {
    const q = projectSearch.trim().toLowerCase();
    return projects.filter((p) => {
      if (projectStatusFilter !== 'all' && p.status !== projectStatusFilter) return false;
      if (!q) return true;
      return (
        p.code.toLowerCase().includes(q) ||
        p.name.toLowerCase().includes(q) ||
        p.clientName.toLowerCase().includes(q) ||
        p.departmentName.toLowerCase().includes(q)
      );
    });
  }, [projects, projectSearch, projectStatusFilter]);

  const assignableProjects = useMemo(
    () => projects.filter((p) => p.status === 'Active' || p.status === 'Planned'),
    [projects]
  );

  const selectedAssignEmployee = useMemo(
    () => poolMembers.find((m) => m.employeeId === assignForm.employeeId),
    [poolMembers, assignForm.employeeId]
  );

  const openAssignForMember = (member?: ResourcePoolMemberDto, project?: ProjectSummaryDto) => {
    const defaultProjId =
      project?.id ?? assignableProjects[0]?.id ?? '';
    const defaultEmp =
      member ?? poolMembers.find((m) => m.availablePercent > 0) ?? poolMembers[0];
    const suggestedPct = defaultEmp ? Math.min(50, Math.max(10, defaultEmp.availablePercent || 25)) : 50;

    setAssignForm({
      projectId: defaultProjId,
      employeeId: defaultEmp?.employeeId ?? '',
      roleOnProject: defaultEmp?.roleTitle ?? '',
      allocationPercent: String(suggestedPct),
      billableType: 'Billable',
      hourlyRate: '',
      startDate: isoDateOffset(0),
      endDate: isoDateOffset(90),
      notes: '',
    });
    setAssignModalOpen(true);
  };

  const openCreateProject = () => {
    setProjectForm({
      code: `PRJ-${100 + projects.length + 1}`,
      name: '',
      clientName: '',
      departmentId: departments[0]?.id ?? '',
      leadEmployeeId: '',
      priority: 'High',
      startDate: isoDateOffset(0),
      endDate: isoDateOffset(120),
      allocatedBudget: '75000',
      description: '',
    });
    setCreateProjectOpen(true);
  };

  const handleCreateProject = async () => {
    const budget = Number(projectForm.allocatedBudget);
    if (!projectForm.code.trim() || !projectForm.name.trim() || !projectForm.departmentId) {
      dispatch(
        showToast({
          title: 'Missing Details',
          body: 'Project code, project name, and owning department are required.',
          tone: 'danger',
        })
      );
      return;
    }
    if (Number.isNaN(budget) || budget < 0) {
      dispatch(
        showToast({
          title: 'Invalid Budget',
          body: 'Allocated budget must be zero or greater.',
          tone: 'danger',
        })
      );
      return;
    }

    try {
      await createProject({
        code: projectForm.code.trim().toUpperCase(),
        name: projectForm.name.trim(),
        clientName: projectForm.clientName.trim() || 'Internal Initiative',
        departmentId: projectForm.departmentId,
        leadEmployeeId: projectForm.leadEmployeeId || null,
        priority: projectForm.priority,
        startDate: projectForm.startDate,
        endDate: projectForm.endDate || null,
        allocatedBudget: budget,
        description: projectForm.description.trim(),
      }).unwrap();
      setCreateProjectOpen(false);
      dispatch(
        showToast({
          title: 'Project Created',
          body: `${projectForm.name.trim()} is ready in the portfolio for staffing.`,
          tone: 'success',
        })
      );
    } catch (err) {
      dispatch(
        showToast({
          title: 'Create Failed',
          body: getApiErrorMessage(err, 'Unable to create project.'),
          tone: 'danger',
        })
      );
    }
  };

  const handleAssignSubmit = async () => {
    const pct = Number(assignForm.allocationPercent);
    const rate = assignForm.hourlyRate.trim() ? Number(assignForm.hourlyRate) : null;
    if (!assignForm.projectId || !assignForm.employeeId || !assignForm.roleOnProject.trim()) {
      dispatch(
        showToast({
          title: 'Missing Assignment Details',
          body: 'Select a project, team member, and project role.',
          tone: 'danger',
        })
      );
      return;
    }
    if (Number.isNaN(pct) || pct <= 0 || pct > 100) {
      dispatch(
        showToast({
          title: 'Invalid Allocation %',
          body: 'Allocation percentage must be between 1% and 100%.',
          tone: 'danger',
        })
      );
      return;
    }

    try {
      await assignResource({
        projectId: assignForm.projectId,
        employeeId: assignForm.employeeId,
        roleOnProject: assignForm.roleOnProject.trim(),
        allocationPercent: Math.round(pct),
        billableType: assignForm.billableType,
        hourlyRate: rate,
        startDate: assignForm.startDate,
        endDate: assignForm.endDate || null,
        notes: assignForm.notes.trim(),
      }).unwrap();
      setAssignModalOpen(false);
      dispatch(
        showToast({
          title: 'Resource Allocated',
          body: `Assigned ${Math.round(pct)}% capacity to the selected project.`,
          tone: 'success',
        })
      );
    } catch (err) {
      dispatch(
        showToast({
          title: 'Allocation Blocked',
          body: getApiErrorMessage(err, 'Unable to assign resource.'),
          tone: 'danger',
        })
      );
    }
  };

  const handleRelease = async (allocationId: string) => {
    try {
      await releaseAllocation(allocationId).unwrap();
      dispatch(
        showToast({
          title: 'Returned to Bench Pool',
          body: 'Project allocation released and remaining capacity restored to the pool.',
          tone: 'success',
        })
      );
    } catch (err) {
      dispatch(
        showToast({
          title: 'Release Failed',
          body: getApiErrorMessage(err, 'Unable to release allocation.'),
          tone: 'danger',
        })
      );
    }
  };

  const handleStatusTransition = async (project: ProjectSummaryDto, nextStatus: string) => {
    try {
      await updateProjectStatus({ id: project.id, status: nextStatus }).unwrap();
      dispatch(
        showToast({
          title: 'Project Stage Updated',
          body: `${project.name} moved to ${nextStatus}.`,
          tone: 'success',
        })
      );
    } catch (err) {
      dispatch(
        showToast({
          title: 'Status Update Failed',
          body: getApiErrorMessage(err, 'Unable to update project stage.'),
          tone: 'danger',
        })
      );
    }
  };

  const activePoolFilters = useMemo(() => {
    const chips = [];
    if (poolDeptFilter !== 'all') {
      chips.push({ key: 'dept', label: 'Department', value: poolDeptFilter });
    }
    if (poolStatusFilter !== 'all') {
      chips.push({ key: 'status', label: 'Capacity', value: poolStatusFilter });
    }
    return chips;
  }, [poolDeptFilter, poolStatusFilter]);

  const poolContent = (
    <div className="d-flex flex-column gap-3">
      <FilterBar
        searchValue={poolSearch}
        onSearchChange={setPoolSearch}
        searchPlaceholder="Search people, roles, or assigned projects..."
        filters={[
          {
            id: 'pool-dept',
            label: 'Department',
            value: poolDeptFilter,
            options: departmentFilterOptions,
            onChange: setPoolDeptFilter,
          },
          {
            id: 'pool-status',
            label: 'Availability',
            value: poolStatusFilter,
            options: POOL_STATUS_OPTIONS,
            onChange: setPoolStatusFilter,
          },
        ]}
        activeFilters={activePoolFilters}
        onRemoveFilter={(key) => {
          if (key === 'dept') setPoolDeptFilter('all');
          if (key === 'status') setPoolStatusFilter('all');
        }}
        onClearAll={() => {
          setPoolSearch('');
          setPoolDeptFilter('all');
          setPoolStatusFilter('all');
        }}
        actions={
          canAssignProjects ? (
            <Button
              size="sm"
              leftIcon={<Plus size={15} strokeWidth={2} />}
              disabled={assignableProjects.length === 0 || poolMembers.length === 0}
              onClick={() => openAssignForMember()}
            >
              Allocate Resource
            </Button>
          ) : undefined
        }
      />

      {filteredPool.length === 0 && !loadingPool ? (
        <Card>
          <EmptyState
            title="No matching team members in pool"
            description="Adjust your department or availability filters to locate available capacity."
            icon={<Users size={22} />}
          />
        </Card>
      ) : (
        <div className="row g-3">
          {filteredPool.map((member) => (
            <div key={member.employeeId} className="col-12 md:col-6 xl:col-4">
              <ResourceAllocationCard
                employeeName={member.fullName}
                employeeCode={member.employeeCode}
                roleTitle={member.roleTitle}
                departmentName={member.departmentName}
                location={member.location}
                avatarUrl={member.avatarUrl}
                allocatedPercent={member.allocatedPercent}
                availablePercent={member.availablePercent}
                skills={skillsByEmployee.get(member.employeeId)}
                assignments={member.assignments.map((a) => ({
                  id: a.id,
                  projectCode: a.projectCode,
                  projectName: a.projectName,
                  roleOnProject: a.roleOnProject,
                  allocationPercent: a.allocationPercent,
                  billableType: a.billableType,
                  endDate: a.endDate,
                }))}
                onAssignProject={
                  canAssignProjects && member.availablePercent > 0 && assignableProjects.length > 0
                    ? () => openAssignForMember(member)
                    : undefined
                }
                onReleaseAssignment={canAssignProjects ? (id) => void handleRelease(id) : undefined}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );

  const portfolioContent = (
    <div className="d-flex flex-column gap-4">
      <FilterBar
        searchValue={projectSearch}
        onSearchChange={setProjectSearch}
        searchPlaceholder="Search project code, initiative, or client..."
        filters={[
          {
            id: 'project-status',
            label: 'Stage',
            value: projectStatusFilter,
            options: PROJECT_STATUS_FILTER_OPTIONS,
            onChange: setProjectStatusFilter,
          },
        ]}
        actions={
          canManageProjects ? (
            <Button
              size="sm"
              leftIcon={<Plus size={15} strokeWidth={2} />}
              onClick={openCreateProject}
            >
              New Project
            </Button>
          ) : undefined
        }
      />

      {projects.length > 0 && (
        <BarChart
          title="Staffing Load by Project"
          subtitle="Total committed capacity (%) and assigned team members per active initiative"
          height={240}
          categories={projects.map((p) => p.code)}
          series={[
            {
              id: 'allocated-pct',
              label: 'Committed FTE %',
              color: chartColors[0],
              data: projects.map((p) => p.totalAllocatedPercent),
            },
          ]}
          valueFormatter={(v) => `${v}%`}
        />
      )}

      {filteredProjects.length === 0 && !loadingProjects ? (
        <Card>
          <EmptyState
            title="No projects match this filter"
            description="Create a new project or clear your stage filter to view the portfolio."
            icon={<FolderKanban size={22} />}
          />
        </Card>
      ) : (
        <div className="row g-3">
          {filteredProjects.map((project) => {
            const pctFill = Math.min(100, Math.round((project.totalAllocatedPercent / 200) * 100));
            const canStaff =
              canAssignProjects && (project.status === 'Active' || project.status === 'Planned');
            return (
              <div key={project.id} className="col-12 md:col-6">
                <Card className="h-100">
                  <div className="d-flex flex-column gap-3 h-100">
                    <div className="d-flex align-items-start justify-content-between gap-2">
                      <div>
                        <div className="d-flex align-items-center gap-2 flex-wrap">
                          <span className="small fw-semibold font-monospace" style={{ color: 'var(--primary-500)' }}>
                            {project.code}
                          </span>
                          <Badge variant="subtle" tone={getPriorityTone(project.priority)} pill>
                            {project.priority}
                          </Badge>
                        </div>
                        <h6 className="mb-0 mt-1 fw-bold">{project.name}</h6>
                        <div className="small" style={{ color: 'var(--fg-2)' }}>
                          {project.clientName} · {project.departmentName}
                        </div>
                      </div>
                      <Badge variant="subtle" tone={getProjectStatusTone(project.status)} pill dot>
                        {project.status}
                      </Badge>
                    </div>

                    {project.description && (
                      <p className="small mb-0" style={{ color: 'var(--fg-2)' }}>
                        {project.description}
                      </p>
                    )}

                    <div>
                      <div className="d-flex justify-content-between small mb-1">
                        <span style={{ color: 'var(--fg-2)' }}>
                          Staffed Capacity ({project.activeMembersCount} members)
                        </span>
                        <span className="fw-semibold">{project.totalAllocatedPercent}% FTE</span>
                      </div>
                      <Progress value={pctFill} tone={getProjectStatusTone(project.status)} height="0.4rem" />
                    </div>

                    <div className="d-flex justify-content-between align-items-center small pt-2 border-top flex-wrap gap-2">
                      <span style={{ color: 'var(--fg-2)' }}>
                        Budget: <strong style={{ color: 'var(--fg-1)' }}>${project.allocatedBudget.toLocaleString()}</strong>
                        {project.leadEmployeeName ? ` · Lead: ${project.leadEmployeeName}` : ''}
                      </span>
                      <span style={{ color: 'var(--fg-2)' }}>
                        {project.startDate}
                        {project.endDate ? ` -> ${project.endDate}` : ''}
                      </span>
                    </div>

                    {(canStaff || canManageProjects) && (
                      <div className="d-flex align-items-center gap-2 flex-wrap mt-auto pt-1">
                        {canStaff && (
                          <Button
                            size="xs"
                            variant="outline"
                            tone="primary"
                            leftIcon={<Plus size={13} />}
                            disabled={poolMembers.every((m) => m.availablePercent <= 0)}
                            onClick={() => openAssignForMember(undefined, project)}
                          >
                            Assign Member
                          </Button>
                        )}
                        {canManageProjects && project.status !== 'Active' && project.status !== 'Completed' && (
                          <Button
                            size="xs"
                            variant="outline"
                            tone="success"
                            loading={updatingStatus}
                            leftIcon={<PlayCircle size={13} />}
                            onClick={() => void handleStatusTransition(project, 'Active')}
                          >
                            Activate
                          </Button>
                        )}
                        {canManageProjects && project.status === 'Active' && (
                          <Button
                            size="xs"
                            variant="outline"
                            tone="warning"
                            loading={updatingStatus}
                            leftIcon={<PauseCircle size={13} />}
                            onClick={() => void handleStatusTransition(project, 'OnHold')}
                          >
                            Hold
                          </Button>
                        )}
                        {canManageProjects && project.status !== 'Completed' && (
                          <Button
                            size="xs"
                            variant="outline"
                            tone="secondary"
                            loading={updatingStatus}
                            leftIcon={<CheckCircle2 size={13} />}
                            onClick={() => void handleStatusTransition(project, 'Completed')}
                          >
                            Complete
                          </Button>
                        )}
                      </div>
                    )}
                  </div>
                </Card>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );

  const filteredTimesheets = timesheets.filter((t) => {
    if (timesheetStatusFilter !== 'all' && t.status !== timesheetStatusFilter) return false;
    const q = timesheetSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      t.employeeName.toLowerCase().includes(q) ||
      t.employeeCode.toLowerCase().includes(q) ||
      t.projectName.toLowerCase().includes(q) ||
      t.projectCode.toLowerCase().includes(q)
    );
  });

  const openLogTimesheet = () => {
    const defaultProjId = assignableProjects[0]?.id ?? '';
    const defaultEmpId =
      currentEmployeeId ?? employees[0]?.id ?? '';
    setTimesheetForm({
      projectId: defaultProjId,
      employeeId: defaultEmpId,
      weekStartDate: isoDateOffset(-((new Date().getDay() + 6) % 7)),
      billableHours: '32',
      internalHours: '8',
      hourlyRate: '',
      notes: '',
    });
    setTimesheetModalOpen(true);
  };

  const handleSubmitTimesheet = async () => {
    const billable = Number(timesheetForm.billableHours);
    const internal = Number(timesheetForm.internalHours);
    const rate = timesheetForm.hourlyRate.trim() ? Number(timesheetForm.hourlyRate) : null;
    if (!timesheetForm.projectId || !timesheetForm.employeeId) {
      dispatch(
        showToast({
          title: 'Missing Details',
          body: 'Select both a project and a team member.',
          tone: 'danger',
        })
      );
      return;
    }
    if (Number.isNaN(billable) || Number.isNaN(internal) || billable + internal <= 0) {
      dispatch(
        showToast({
          title: 'Invalid Hours',
          body: 'Enter positive weekly billable or internal hours.',
          tone: 'danger',
        })
      );
      return;
    }

    try {
      await submitTimesheet({
        projectId: timesheetForm.projectId,
        employeeId: timesheetForm.employeeId,
        weekStartDate: timesheetForm.weekStartDate,
        billableHours: billable,
        internalHours: internal,
        hourlyRate: rate,
        notes: timesheetForm.notes.trim(),
      }).unwrap();
      setTimesheetModalOpen(false);
      dispatch(
        showToast({
          title: 'Timesheet Submitted',
          body: `Logged ${billable + internal}h for manager utilization review.`,
          tone: 'success',
        })
      );
    } catch (err) {
      dispatch(
        showToast({
          title: 'Submission Failed',
          body: getApiErrorMessage(err, 'Unable to log project timesheet.'),
          tone: 'danger',
        })
      );
    }
  };

  const handleTimesheetDecision = async (id: string, status: 'Approved' | 'Rejected') => {
    try {
      await decideTimesheet({
        timeEntryId: id,
        status,
        reviewerEmployeeId: currentEmployeeId ?? null,
        reviewerNotes:
          status === 'Approved' ? 'Approved for client billing' : 'Returned for hours adjustment',
      }).unwrap();
      dispatch(
        showToast({
          title: status === 'Approved' ? 'Timesheet Approved' : 'Timesheet Returned',
          body:
            status === 'Approved'
              ? 'Billable amount added to project utilization ledger.'
              : 'Timesheet marked for revision.',
          tone: 'success',
        })
      );
    } catch (err) {
      dispatch(
        showToast({
          title: 'Update Failed',
          body: getApiErrorMessage(err, 'Unable to update timesheet decision.'),
          tone: 'danger',
        })
      );
    }
  };

  const handleExportBillingCsv = async () => {
    try {
      const res = await downloadReportCsv({
        endpoint: '/api/projects/timesheets/export.csv',
        fileName: `project-utilization-billing-${isoDateOffset(0)}.csv`,
      }).unwrap();
      const link = document.createElement('a');
      link.href = res.blobUrl;
      link.download = res.fileName;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(res.blobUrl);
    } catch (err) {
      dispatch(
        showToast({
          title: 'Export Failed',
          body: getApiErrorMessage(err, 'Unable to export client billing report.'),
          tone: 'danger',
        })
      );
    }
  };

  const timesheetsContent = (
    <div className="d-flex flex-column gap-4">
      <FilterBar
        searchValue={timesheetSearch}
        onSearchChange={setTimesheetSearch}
        searchPlaceholder="Search employee, project code, or client..."
        filters={[
          {
            id: 'timesheet-status',
            label: 'Approval Status',
            value: timesheetStatusFilter,
            options: TIMESHEET_STATUS_OPTIONS,
            onChange: setTimesheetStatusFilter,
          },
        ]}
        actions={
          <div className="d-flex align-items-center gap-2 flex-wrap">
            <Button
              size="sm"
              variant="outline"
              tone="secondary"
              loading={exportingCsv}
              leftIcon={<Download size={14} strokeWidth={1.85} />}
              onClick={() => void handleExportBillingCsv()}
            >
              Billing CSV
            </Button>
            <Button
              size="sm"
              leftIcon={<Clock size={14} strokeWidth={1.85} />}
              disabled={assignableProjects.length === 0 || employees.length === 0}
              onClick={openLogTimesheet}
            >
              Log Weekly Hours
            </Button>
          </div>
        }
      />

      {utilizationRows.length > 0 && (
        <BarChart
          title="Approved Billing & Budget Burn"
          subtitle="Approved vs pending billable revenue against project delivery envelopes"
          height={240}
          categories={utilizationRows.map((u) => u.projectCode)}
          series={[
            {
              id: 'approved-billing',
              label: 'Approved Billing ($)',
              color: chartColors[0],
              data: utilizationRows.map((u) => u.approvedBillingAmount),
            },
            {
              id: 'pending-billing',
              label: 'Pending Approval ($)',
              color: chartColors[1] ?? chartColors[0],
              data: utilizationRows.map((u) => u.pendingBillingAmount),
            },
          ]}
          valueFormatter={(v) => `$${v.toLocaleString()}`}
        />
      )}

      {filteredTimesheets.length === 0 && !loadingTimesheets ? (
        <Card>
          <EmptyState
            title="No project timesheets logged"
            description="Log weekly billable and internal hours against active initiatives to track utilization."
            icon={<Clock size={22} />}
          />
        </Card>
      ) : (
        <div className="row g-3">
          {filteredTimesheets.map((entry) => (
            <div key={entry.id} className="col-12 md:col-6 xl:col-4">
              <ProjectTimesheetCard
                employeeName={entry.employeeName}
                employeeCode={entry.employeeCode}
                projectCode={entry.projectCode}
                projectName={entry.projectName}
                roleOnProject={entry.roleOnProject}
                weekStartDate={entry.weekStartDate.slice(0, 10)}
                billableHours={entry.billableHours}
                internalHours={entry.internalHours}
                hourlyRate={entry.hourlyRate}
                billableAmount={entry.billableAmount}
                status={entry.status}
                notes={entry.notes}
                reviewerNotes={entry.reviewerNotes}
                onApprove={
                  canAssignProjects
                    ? () => void handleTimesheetDecision(entry.id, 'Approved')
                    : undefined
                }
                onReject={
                  canAssignProjects
                    ? () => void handleTimesheetDecision(entry.id, 'Rejected')
                    : undefined
                }
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );

  const openAddSkillModal = (empId?: string) => {
    setSkillForm({
      employeeId: empId ?? currentEmployeeId ?? employees[0]?.id ?? '',
      skillName: '',
      category: 'Frontend',
      proficiencyLevel: '3',
      yearsExperience: '4',
      certificationName: '',
    });
    setSkillModalOpen(true);
  };

  const handleSaveSkill = async () => {
    if (!skillForm.employeeId || !skillForm.skillName.trim()) {
      dispatch(
        showToast({
          title: 'Missing Skill Details',
          body: 'Select an employee and enter a skill name.',
          tone: 'danger',
        })
      );
      return;
    }
    try {
      await upsertSkill({
        employeeId: skillForm.employeeId,
        skillName: skillForm.skillName.trim(),
        category: skillForm.category,
        proficiencyLevel: Number(skillForm.proficiencyLevel),
        yearsExperience: Number(skillForm.yearsExperience) || 0,
        certificationName: skillForm.certificationName.trim(),
      }).unwrap();
      setSkillModalOpen(false);
      dispatch(
        showToast({
          title: 'Skill Recorded',
          body: `Updated ${skillForm.skillName.trim()} competency in team matrix.`,
          tone: 'success',
        })
      );
    } catch (err) {
      dispatch(
        showToast({
          title: 'Save Failed',
          body: getApiErrorMessage(err, 'Unable to update skill matrix.'),
          tone: 'danger',
        })
      );
    }
  };

  const toggleSkillTagInQuery = (skill: string) => {
    const tokens = requiredSkillsQuery
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const exists = tokens.some((t) => t.toLowerCase() === skill.toLowerCase());
    const next = exists
      ? tokens.filter((t) => t.toLowerCase() !== skill.toLowerCase())
      : [...tokens, skill];
    setRequiredSkillsQuery(next.join(', '));
  };

  const skillsContent = (
    <div className="d-flex flex-column gap-4">
      <Card>
        <div className="d-flex flex-column sm:flex-row justify-content-between align-items-start sm:align-items-center gap-2 mb-3">
          <div>
            <h6 className="mb-0 fw-bold">Smart Bench Matcher</h6>
            <div className="small" style={{ color: 'var(--fg-2)' }}>
              Rank team members by verified skill match and real-time available project capacity
            </div>
          </div>
          <Button
            size="sm"
            leftIcon={<Plus size={14} strokeWidth={2} />}
            disabled={employees.length === 0}
            onClick={() => openAddSkillModal()}
          >
            Add Skill Profile
          </Button>
        </div>
        <div className="row g-3 align-items-end">
          <div className="col-12 md:col-5">
            <TextField
              label="Required Skills (comma separated)"
              value={requiredSkillsQuery}
              onChange={(e) => setRequiredSkillsQuery(e.target.value)}
              placeholder="React 19, TypeScript, C# / .NET"
            />
          </div>
          <div className="col-12 sm:col-6 md:col-3">
            <SelectField
              label="Minimum Proficiency"
              value={String(minSkillProficiency)}
              onChange={(e) => setMinSkillProficiency(Number(e.target.value))}
              options={SKILL_LEVEL_OPTIONS}
            />
          </div>
          <div className="col-12 sm:col-6 md:col-4 pb-1">
            <Switch
              label="Only Available Bench Capacity"
              checked={onlyBenchCapacity}
              onChange={(e) => setOnlyBenchCapacity(e.target.checked)}
            />
          </div>
        </div>

        {distinctSkillNames.length > 0 && (
          <div className="d-flex align-items-center gap-2 flex-wrap mt-3">
            <span className="small fw-semibold" style={{ color: 'var(--fg-2)' }}>
              Quick skills:
            </span>
            {distinctSkillNames.map((sk) => {
              const active = requiredSkillsQuery
                .toLowerCase()
                .split(',')
                .map((p) => p.trim())
                .includes(sk.toLowerCase());
              return (
                <Chip
                  key={sk}
                  active={active}
                  onClick={() => toggleSkillTagInQuery(sk)}
                >
                  {sk}
                </Chip>
              );
            })}
          </div>
        )}
      </Card>

      {matchedCandidates.length === 0 ? (
        <Card>
          <EmptyState
            title="No matching skill profiles found"
            description="Broaden your required skills query or lower the minimum proficiency filter."
            icon={<Sparkles size={22} />}
          />
        </Card>
      ) : (
        <div className="row g-3">
          {matchedCandidates.map((cand) => {
            const poolMatch = poolMembers.find((m) => m.employeeId === cand.employeeId);
            return (
              <div key={cand.employeeId} className="col-12 md:col-6 xl:col-4">
                <ResourceAllocationCard
                  employeeName={cand.fullName}
                  employeeCode={cand.employeeCode}
                  roleTitle={cand.roleTitle}
                  departmentName={cand.departmentName}
                  location={cand.location}
                  avatarUrl={poolMatch?.avatarUrl}
                  allocatedPercent={cand.allocatedPercent}
                  availablePercent={cand.availablePercent}
                  matchPercent={cand.matchPercent}
                  skills={cand.skills.map((s) => ({
                    name: s.skillName,
                    proficiency: s.proficiencyLabel,
                    isVerified: s.isVerified,
                  }))}
                  assignments={(poolMatch?.assignments ?? []).map((a) => ({
                    id: a.id,
                    projectCode: a.projectCode,
                    projectName: a.projectName,
                    roleOnProject: a.roleOnProject,
                    allocationPercent: a.allocationPercent,
                    billableType: a.billableType,
                    endDate: a.endDate,
                  }))}
                  onAssignProject={
                    canAssignProjects &&
                    cand.availablePercent > 0 &&
                    assignableProjects.length > 0 &&
                    poolMatch
                      ? () => openAssignForMember(poolMatch)
                      : undefined
                  }
                />
              </div>
            );
          })}
        </div>
      )}

      <Card
        title="Verified Workforce Skills Catalog"
        subtitle="Audit employee certifications, years of experience, and manager skill endorsements"
      >
        {allSkills.length === 0 ? (
          <EmptyState
            title="No skills recorded yet"
            description="Add technical, domain, and leadership skills to power project staffing recommendations."
            icon={<Award size={22} />}
          />
        ) : (
          <div className="row g-2">
            {allSkills.map((sk) => (
              <div key={sk.id} className="col-12 md:col-6">
                <div
                  className="p-2 px-3 rounded-3 border d-flex align-items-center justify-content-between gap-2"
                  style={{
                    backgroundColor: 'var(--bg-1)',
                    borderColor: 'var(--border-color)',
                  }}
                >
                  <div className="min-w-0">
                    <div className="d-flex align-items-center gap-2 flex-wrap">
                      <span className="fw-semibold">{sk.skillName}</span>
                      <Badge variant="subtle" tone="primary" pill>
                        {sk.proficiencyLabel}
                      </Badge>
                      {sk.isVerified && (
                        <Badge variant="subtle" tone="success" pill>
                          Verified
                        </Badge>
                      )}
                    </div>
                    <div className="small text-truncate" style={{ color: 'var(--fg-2)' }}>
                      {sk.employeeName} · {sk.category} · {sk.yearsExperience} yrs
                      {sk.certificationName ? ` · ${sk.certificationName}` : ''}
                    </div>
                  </div>

                  {canAssignProjects && (
                    <div className="d-flex align-items-center gap-1 flex-shrink-0">
                      <Button
                        size="xs"
                        variant="outline"
                        tone={sk.isVerified ? 'secondary' : 'success'}
                        onClick={() =>
                          void verifySkill({
                            id: sk.id,
                            isVerified: !sk.isVerified,
                            verifiedBy: 'Delivery Lead',
                          })
                        }
                      >
                        {sk.isVerified ? 'Unverify' : 'Verify'}
                      </Button>
                      <Button
                        size="xs"
                        variant="subtle"
                        tone="danger"
                        aria-label={`Remove ${sk.skillName}`}
                        onClick={() => void deleteSkill(sk.id)}
                      >
                        <Trash2 size={12} />
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );

  return (
    <div className="d-flex flex-column gap-4">
      <div className="d-flex flex-column sm:flex-row justify-content-between align-items-start sm:align-items-center gap-3">
        <div className="d-flex align-items-center gap-2">
          <FolderKanban size={18} strokeWidth={1.75} style={{ color: 'var(--primary-500)' }} />
          <span className="fw-semibold">Delivery Initiatives & Resource Capacity Pool</span>
        </div>
        <div className="d-flex align-items-center gap-2 flex-wrap">
          {canAssignProjects && (
            <Button
              size="sm"
              variant="outline"
              tone="primary"
              leftIcon={<Users size={15} strokeWidth={1.85} />}
              disabled={assignableProjects.length === 0 || poolMembers.length === 0}
              onClick={() => openAssignForMember()}
            >
              Allocate Resource
            </Button>
          )}
          {canManageProjects && (
            <Button
              size="sm"
              leftIcon={<Plus size={15} strokeWidth={2} />}
              onClick={openCreateProject}
            >
              New Project
            </Button>
          )}
        </div>
      </div>

      <div className="row g-3">
        <div className="col-12 sm:col-6 xl:col-3">
          <StatCard
            label="Active Projects"
            value={metrics.activeProjects}
            delta={`${metrics.plannedProjects} planned`}
            deltaDirection="neutral"
            icon={<Briefcase size={18} />}
            tone="primary"
          />
        </div>
        <div className="col-12 sm:col-6 xl:col-3">
          <StatCard
            label="Available Bench Pool"
            value={metrics.benchMembers}
            delta={`${metrics.fullBenchMembers} unallocated`}
            deltaDirection="up"
            icon={<Users size={18} />}
            tone="success"
          />
        </div>
        <div className="col-12 sm:col-6 xl:col-3">
          <StatCard
            label="Avg Workforce Allocation"
            value={`${metrics.avgUtilization}%`}
            helperText="Committed across active projects"
            icon={<Layers size={18} />}
            tone="info"
          />
        </div>
        <div className="col-12 sm:col-6 xl:col-3">
          <StatCard
            label="Active Portfolio Budget"
            value={`$${metrics.totalBudget.toLocaleString()}`}
            helperText="Approved delivery envelopes"
            icon={<FolderKanban size={18} />}
            tone="secondary"
          />
        </div>
      </div>

      <Tabs
        variant="underline"
        activeId={activeTab}
        onTabChange={setActiveTab}
        items={[
          {
            id: 'pool',
            label: `Resource Bench Pool (${poolMembers.length})`,
            content: poolContent,
          },
          {
            id: 'portfolio',
            label: `Project Portfolio (${projects.length})`,
            content: portfolioContent,
          },
          {
            id: 'timesheets',
            label: `Timesheets & Billing (${timesheets.length})`,
            content: timesheetsContent,
          },
          {
            id: 'skills',
            label: `Skills & Bench Match (${allSkills.length})`,
            content: skillsContent,
          },
        ]}
      />

      <Modal
        open={createProjectOpen}
        onClose={() => setCreateProjectOpen(false)}
        title="Create Project Initiative"
        subtitle="Define project code, department ownership, delivery timeline, and approved budget"
        footer={
          <>
            <Button variant="outline" tone="secondary" onClick={() => setCreateProjectOpen(false)}>
              Cancel
            </Button>
            <Button loading={creatingProject} onClick={() => void handleCreateProject()}>
              Create Project
            </Button>
          </>
        }
      >
        <div className="row g-3">
          <div className="col-12 sm:col-4">
            <TextField
              label="Project Code"
              value={projectForm.code}
              onChange={(e) => setProjectForm((p) => ({ ...p, code: e.target.value }))}
              placeholder="PRJ-104"
            />
          </div>
          <div className="col-12 sm:col-8">
            <TextField
              label="Project Name"
              value={projectForm.name}
              onChange={(e) => setProjectForm((p) => ({ ...p, name: e.target.value }))}
              placeholder="Enterprise SSO Modernization"
            />
          </div>
          <div className="col-12 sm:col-6">
            <TextField
              label="Client / Business Sponsor"
              value={projectForm.clientName}
              onChange={(e) => setProjectForm((p) => ({ ...p, clientName: e.target.value }))}
              placeholder="Northwind Retail"
            />
          </div>
          <div className="col-12 sm:col-6">
            <SelectField
              label="Owning Department"
              value={projectForm.departmentId}
              onChange={(e) => setProjectForm((p) => ({ ...p, departmentId: e.target.value }))}
              options={departments.map((d) => ({ value: d.id, label: d.name }))}
            />
          </div>
          <div className="col-12 sm:col-6">
            <SelectField
              label="Project Lead (Optional)"
              value={projectForm.leadEmployeeId}
              onChange={(e) => setProjectForm((p) => ({ ...p, leadEmployeeId: e.target.value }))}
              options={[
                { value: '', label: 'Unassigned' },
                ...employees.map((e) => ({ value: e.id, label: `${e.fullName} (${e.role})` })),
              ]}
            />
          </div>
          <div className="col-12 sm:col-6">
            <SelectField
              label="Priority"
              value={projectForm.priority}
              onChange={(e) => setProjectForm((p) => ({ ...p, priority: e.target.value }))}
              options={PRIORITY_OPTIONS}
            />
          </div>
          <div className="col-12 sm:col-4">
            <TextField
              label="Start Date"
              type="date"
              value={projectForm.startDate}
              onChange={(e) => setProjectForm((p) => ({ ...p, startDate: e.target.value }))}
            />
          </div>
          <div className="col-12 sm:col-4">
            <TextField
              label="Target End Date"
              type="date"
              value={projectForm.endDate}
              onChange={(e) => setProjectForm((p) => ({ ...p, endDate: e.target.value }))}
            />
          </div>
          <div className="col-12 sm:col-4">
            <TextField
              label="Budget (USD)"
              type="number"
              min={0}
              step={5000}
              value={projectForm.allocatedBudget}
              onChange={(e) => setProjectForm((p) => ({ ...p, allocatedBudget: e.target.value }))}
            />
          </div>
          <div className="col-12">
            <TextField
              label="Scope Summary"
              value={projectForm.description}
              onChange={(e) => setProjectForm((p) => ({ ...p, description: e.target.value }))}
              placeholder="Key deliverables and staffing skill focus"
            />
          </div>
        </div>
      </Modal>

      <Modal
        open={assignModalOpen}
        onClose={() => setAssignModalOpen(false)}
        title="Allocate Team Member to Project"
        subtitle="Commit available workforce capacity without exceeding 100% total allocation"
        footer={
          <>
            <Button variant="outline" tone="secondary" onClick={() => setAssignModalOpen(false)}>
              Cancel
            </Button>
            <Button loading={assigningResource} onClick={() => void handleAssignSubmit()}>
              Confirm Allocation
            </Button>
          </>
        }
      >
        <div className="row g-3">
          <div className="col-12">
            <SelectField
              label="Project"
              value={assignForm.projectId}
              onChange={(e) => setAssignForm((p) => ({ ...p, projectId: e.target.value }))}
              options={assignableProjects.map((p) => ({
                value: p.id,
                label: `${p.code} — ${p.name} (${p.status})`,
              }))}
            />
          </div>
          <div className="col-12">
            <SelectField
              label="Team Member"
              value={assignForm.employeeId}
              onChange={(e) => {
                const nextEmp = poolMembers.find((m) => m.employeeId === e.target.value);
                setAssignForm((p) => ({
                  ...p,
                  employeeId: e.target.value,
                  roleOnProject: p.roleOnProject || nextEmp?.roleTitle || '',
                }));
              }}
              options={poolMembers.map((m) => ({
                value: m.employeeId,
                label: `${m.fullName} — ${m.allocatedPercent}% allocated (${m.availablePercent}% free)`,
              }))}
            />
            {selectedAssignEmployee && (
              <div className="small mt-1" style={{ color: 'var(--fg-2)' }}>
                Remaining capacity: <strong>{selectedAssignEmployee.availablePercent}%</strong> ({selectedAssignEmployee.departmentName})
              </div>
            )}
          </div>
          <div className="col-12 sm:col-6">
            <TextField
              label="Role on Project"
              value={assignForm.roleOnProject}
              onChange={(e) => setAssignForm((p) => ({ ...p, roleOnProject: e.target.value }))}
              placeholder="Tech Lead / QA Engineer"
            />
          </div>
          <div className="col-12 sm:col-6">
            <TextField
              label="Allocation (%)"
              type="number"
              min={1}
              max={100}
              step={5}
              value={assignForm.allocationPercent}
              onChange={(e) => setAssignForm((p) => ({ ...p, allocationPercent: e.target.value }))}
            />
          </div>
          <div className="col-12 sm:col-6">
            <SelectField
              label="Billing Category"
              value={assignForm.billableType}
              onChange={(e) => setAssignForm((p) => ({ ...p, billableType: e.target.value }))}
              options={BILLABLE_OPTIONS}
            />
          </div>
          <div className="col-12 sm:col-6">
            <TextField
              label="Hourly Bill Rate (Optional USD)"
              type="number"
              min={0}
              value={assignForm.hourlyRate}
              onChange={(e) => setAssignForm((p) => ({ ...p, hourlyRate: e.target.value }))}
              placeholder="125"
            />
          </div>
          <div className="col-12 sm:col-6">
            <TextField
              label="Start Date"
              type="date"
              value={assignForm.startDate}
              onChange={(e) => setAssignForm((p) => ({ ...p, startDate: e.target.value }))}
            />
          </div>
          <div className="col-12 sm:col-6">
            <TextField
              label="Target Release Date"
              type="date"
              value={assignForm.endDate}
              onChange={(e) => setAssignForm((p) => ({ ...p, endDate: e.target.value }))}
            />
          </div>
          <div className="col-12">
            <TextField
              label="Allocation Notes (Optional)"
              value={assignForm.notes}
              onChange={(e) => setAssignForm((p) => ({ ...p, notes: e.target.value }))}
              placeholder="Sprint capacity or handoff notes"
            />
          </div>
        </div>
      </Modal>

      <Modal
        open={timesheetModalOpen}
        onClose={() => setTimesheetModalOpen(false)}
        title="Log Weekly Project Hours"
        subtitle="Record billable client hours and internal engineering time for approval"
        footer={
          <>
            <Button variant="outline" tone="secondary" onClick={() => setTimesheetModalOpen(false)}>
              Cancel
            </Button>
            <Button loading={submittingTimesheet} onClick={() => void handleSubmitTimesheet()}>
              Submit Timesheet
            </Button>
          </>
        }
      >
        <div className="row g-3">
          <div className="col-12">
            <SelectField
              label="Project"
              value={timesheetForm.projectId}
              onChange={(e) => setTimesheetForm((p) => ({ ...p, projectId: e.target.value }))}
              options={assignableProjects.map((p) => ({
                value: p.id,
                label: `${p.code} — ${p.name}`,
              }))}
            />
          </div>
          <div className="col-12 sm:col-6">
            <SelectField
              label="Team Member"
              value={timesheetForm.employeeId}
              onChange={(e) => setTimesheetForm((p) => ({ ...p, employeeId: e.target.value }))}
              disabled={!canAssignProjects && Boolean(currentEmployeeId)}
              options={employees.map((e) => ({
                value: e.id,
                label: `${e.fullName} (${e.employeeCode})`,
              }))}
            />
          </div>
          <div className="col-12 sm:col-6">
            <TextField
              label="Week Starting"
              type="date"
              value={timesheetForm.weekStartDate}
              onChange={(e) => setTimesheetForm((p) => ({ ...p, weekStartDate: e.target.value }))}
            />
          </div>
          <div className="col-12 sm:col-4">
            <TextField
              label="Billable Hours"
              type="number"
              min={0}
              max={84}
              step={0.5}
              value={timesheetForm.billableHours}
              onChange={(e) => setTimesheetForm((p) => ({ ...p, billableHours: e.target.value }))}
            />
          </div>
          <div className="col-12 sm:col-4">
            <TextField
              label="Internal / Non-Billable"
              type="number"
              min={0}
              max={84}
              step={0.5}
              value={timesheetForm.internalHours}
              onChange={(e) => setTimesheetForm((p) => ({ ...p, internalHours: e.target.value }))}
            />
          </div>
          <div className="col-12 sm:col-4">
            <TextField
              label="Rate Override ($/hr)"
              type="number"
              min={0}
              value={timesheetForm.hourlyRate}
              onChange={(e) => setTimesheetForm((p) => ({ ...p, hourlyRate: e.target.value }))}
              placeholder="From assignment"
            />
          </div>
          <div className="col-12">
            <TextField
              label="Work Summary"
              value={timesheetForm.notes}
              onChange={(e) => setTimesheetForm((p) => ({ ...p, notes: e.target.value }))}
              placeholder="Deliverables, sprint milestones, or client review notes"
            />
          </div>
        </div>
      </Modal>

      <Modal
        open={skillModalOpen}
        onClose={() => setSkillModalOpen(false)}
        title="Add or Update Employee Skill"
        subtitle="Maintain validated competency levels and certifications for bench matching"
        footer={
          <>
            <Button variant="outline" tone="secondary" onClick={() => setSkillModalOpen(false)}>
              Cancel
            </Button>
            <Button loading={savingSkill} onClick={() => void handleSaveSkill()}>
              Save Skill
            </Button>
          </>
        }
      >
        <div className="row g-3">
          <div className="col-12">
            <SelectField
              label="Team Member"
              value={skillForm.employeeId}
              onChange={(e) => setSkillForm((p) => ({ ...p, employeeId: e.target.value }))}
              disabled={!canAssignProjects && Boolean(currentEmployeeId)}
              options={employees.map((e) => ({
                value: e.id,
                label: `${e.fullName} (${e.role})`,
              }))}
            />
          </div>
          <div className="col-12 sm:col-6">
            <TextField
              label="Skill Name"
              value={skillForm.skillName}
              onChange={(e) => setSkillForm((p) => ({ ...p, skillName: e.target.value }))}
              placeholder="e.g. Kubernetes, React 19, Payroll Tax"
            />
          </div>
          <div className="col-12 sm:col-6">
            <SelectField
              label="Category"
              value={skillForm.category}
              onChange={(e) => setSkillForm((p) => ({ ...p, category: e.target.value }))}
              options={SKILL_CATEGORY_OPTIONS}
            />
          </div>
          <div className="col-12 sm:col-6">
            <SelectField
              label="Proficiency Level"
              value={skillForm.proficiencyLevel}
              onChange={(e) => setSkillForm((p) => ({ ...p, proficiencyLevel: e.target.value }))}
              options={SKILL_LEVEL_OPTIONS}
            />
          </div>
          <div className="col-12 sm:col-6">
            <TextField
              label="Years of Experience"
              type="number"
              min={0}
              max={60}
              step={0.5}
              value={skillForm.yearsExperience}
              onChange={(e) => setSkillForm((p) => ({ ...p, yearsExperience: e.target.value }))}
            />
          </div>
          <div className="col-12">
            <TextField
              label="Certification (Optional)"
              value={skillForm.certificationName}
              onChange={(e) => setSkillForm((p) => ({ ...p, certificationName: e.target.value }))}
              placeholder="AWS Solutions Architect, PMP, SHRM-SCP..."
            />
          </div>
        </div>
      </Modal>
    </div>
  );
}

import { useMemo, useState } from 'react';
import {
  Badge,
  Button,
  Card,
  Checkbox,
  EmptyState,
  FilterBar,
  Modal,
  Progress,
  SelectField,
  StatCard,
  TextField,
} from '@oceanslate/ui';
import {
  getApiErrorMessage,
  useCreateLifecycleTaskMutation,
  useGenerateOffboardingChecklistMutation,
  useGetLifecycleTasksQuery,
  useToggleOnboardingTaskMutation,
  type EmployeeDto,
} from '../../store/hrmsApi';
import { useAppDispatch } from '../../store/hooks';
import { showToast } from '../../store/uiSlice';

interface LifecycleWorkspaceProps {
  employees: EmployeeDto[];
  canManageLifecycle: boolean;
}

export function LifecycleWorkspace({
  employees,
  canManageLifecycle,
}: LifecycleWorkspaceProps) {
  const dispatch = useAppDispatch();
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [offboardModalOpen, setOffboardModalOpen] = useState(false);
  const [selectedEmpId, setSelectedEmpId] = useState(employees[0]?.id ?? '');
  const [taskTitle, setTaskTitle] = useState('');
  const [taskCategory, setTaskCategory] = useState('Onboarding');

  const { data: tasks = [], isLoading } = useGetLifecycleTasksQuery();
  const [createTask, { isLoading: creatingTask }] = useCreateLifecycleTaskMutation();
  const [toggleTask] = useToggleOnboardingTaskMutation();
  const [generateOffboarding, { isLoading: generatingOffboard }] =
    useGenerateOffboardingChecklistMutation();

  const filteredTasks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tasks.filter((t) => {
      if (categoryFilter !== 'All' && t.category !== categoryFilter) return false;
      if (statusFilter === 'Pending' && t.isCompleted) return false;
      if (statusFilter === 'Completed' && !t.isCompleted) return false;
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) ||
        t.employeeName.toLowerCase().includes(q) ||
        t.employeeCode.toLowerCase().includes(q) ||
        t.departmentName.toLowerCase().includes(q)
      );
    });
  }, [tasks, categoryFilter, statusFilter, search]);

  const groupedByEmployee = useMemo(() => {
    const map = new Map<
      string,
      {
        employeeId: string;
        employeeName: string;
        employeeCode: string;
        departmentName: string;
        items: typeof filteredTasks;
      }
    >();
    for (const t of filteredTasks) {
      const existing = map.get(t.employeeId);
      if (existing) {
        existing.items.push(t);
      } else {
        map.set(t.employeeId, {
          employeeId: t.employeeId,
          employeeName: t.employeeName,
          employeeCode: t.employeeCode,
          departmentName: t.departmentName,
          items: [t],
        });
      }
    }
    return Array.from(map.values());
  }, [filteredTasks]);

  const completedCount = tasks.filter((t) => t.isCompleted).length;
  const pendingCount = tasks.length - completedCount;
  const completionRate = tasks.length > 0 ? Math.round((completedCount / tasks.length) * 100) : 100;
  const offboardingPending = tasks.filter((t) => t.category === 'Offboarding' && !t.isCompleted).length;

  const handleToggle = async (employeeId: string, taskId: string) => {
    try {
      await toggleTask({ employeeId, taskId }).unwrap();
    } catch (err) {
      dispatch(
        showToast({
          title: 'Checklist Update Failed',
          body: getApiErrorMessage(err, 'Unable to update task status.'),
          tone: 'danger',
        })
      );
    }
  };

  const handleCreateTask = async () => {
    const targetEmp = selectedEmpId || employees[0]?.id;
    if (!targetEmp || !taskTitle.trim()) return;
    try {
      await createTask({
        employeeId: targetEmp,
        title: taskTitle.trim(),
        category: taskCategory,
      }).unwrap();
      setTaskTitle('');
      setAddModalOpen(false);
      dispatch(
        showToast({
          title: 'Checklist Task Added',
          body: 'Task added to the employee lifecycle checklist.',
          tone: 'success',
        })
      );
    } catch (err) {
      dispatch(
        showToast({
          title: 'Unable to Add Task',
          body: getApiErrorMessage(err, 'Please verify checklist fields.'),
          tone: 'danger',
        })
      );
    }
  };

  const handleGenerateOffboarding = async () => {
    const targetEmp = selectedEmpId || employees[0]?.id;
    if (!targetEmp) return;
    try {
      const res = await generateOffboarding(targetEmp).unwrap();
      setOffboardModalOpen(false);
      dispatch(
        showToast({
          title: 'Offboarding Checklist Ready',
          body:
            res.added > 0
              ? `Created ${res.added} exit clearance tasks.`
              : 'All standard exit clearance tasks are already present.',
          tone: 'success',
        })
      );
    } catch (err) {
      dispatch(
        showToast({
          title: 'Checklist Generation Failed',
          body: getApiErrorMessage(err, 'Unable to generate offboarding checklist.'),
          tone: 'danger',
        })
      );
    }
  };

  return (
    <div className="d-flex flex-column gap-4">
      <div className="row g-3">
        <div className="col-12 md:col-6 lg:col-3">
          <StatCard
            label="Completion Rate"
            value={`${completionRate}%`}
            delta={`${completedCount} / ${tasks.length}`}
            deltaDirection="up"
            helperText="Across all active checklists"
            tone="primary"
          />
        </div>
        <div className="col-12 md:col-6 lg:col-3">
          <StatCard
            label="Pending Tasks"
            value={pendingCount}
            delta={pendingCount > 0 ? 'Action needed' : 'All clear'}
            deltaDirection={pendingCount > 0 ? 'down' : 'up'}
            helperText="Open onboarding or exit steps"
            tone="secondary"
          />
        </div>
        <div className="col-12 md:col-6 lg:col-3">
          <StatCard
            label="Tracked Staff"
            value={groupedByEmployee.length}
            helperText="Employees with active checklists"
            tone="primary"
          />
        </div>
        <div className="col-12 md:col-6 lg:col-3">
          <StatCard
            label="Exit Clearance Open"
            value={offboardingPending}
            helperText="Pending offboarding verifications"
            tone={offboardingPending > 0 ? 'warning' : 'success'}
          />
        </div>
      </div>

      <FilterBar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Filter by employee, department, or checklist item..."
        filters={[
          {
            id: 'lifecycle-category',
            label: 'Category',
            value: categoryFilter,
            onChange: setCategoryFilter,
            options: [
              { value: 'All', label: 'All Categories' },
              { value: 'Onboarding', label: 'Onboarding' },
              { value: 'IT', label: 'IT Setup' },
              { value: 'Security', label: 'Security' },
              { value: 'HR', label: 'HR Orientation' },
              { value: 'Offboarding', label: 'Offboarding Exit' },
            ],
          },
          {
            id: 'lifecycle-status',
            label: 'Status',
            value: statusFilter,
            onChange: setStatusFilter,
            options: [
              { value: 'All', label: 'All Statuses' },
              { value: 'Pending', label: 'Pending Only' },
              { value: 'Completed', label: 'Completed Only' },
            ],
          },
        ]}
        actions={
          canManageLifecycle ? (
            <div className="d-flex flex-wrap gap-2">
              <Button size="sm" variant="outline" tone="secondary" onClick={() => setOffboardModalOpen(true)}>
                Generate Exit Checklist
              </Button>
              <Button size="sm" variant="solid" tone="primary" onClick={() => setAddModalOpen(true)}>
                + Add Task
              </Button>
            </div>
          ) : undefined
        }
      />

      {!isLoading && groupedByEmployee.length === 0 ? (
        <EmptyState
          title="No lifecycle checklist items found"
          description="Adjust filters or create an onboarding or offboarding task."
        />
      ) : (
        <div className="row g-3">
          {groupedByEmployee.map((group) => {
            const done = group.items.filter((i) => i.isCompleted).length;
            const pct = Math.round((done / group.items.length) * 100);

            return (
              <div key={group.employeeId} className="col-12 lg:col-6">
                <Card
                  header={
                    <div className="d-flex align-items-center justify-content-between gap-2">
                      <div>
                        <div className="fw-semibold">
                          {group.employeeName} · {group.employeeCode}
                        </div>
                        <div className="small" style={{ color: 'var(--fg-3)' }}>
                          {group.departmentName} · {done}/{group.items.length} completed
                        </div>
                      </div>
                      <Badge variant="subtle" tone={pct === 100 ? 'success' : 'primary'} pill>
                        {pct}%
                      </Badge>
                    </div>
                  }
                >
                  <div className="mb-3">
                    <Progress value={pct} tone={pct === 100 ? 'success' : 'primary'} />
                  </div>
                  <div className="d-flex flex-column gap-2">
                    {group.items.map((item) => (
                      <div
                        key={item.id}
                        className="d-flex align-items-center justify-content-between gap-2 rounded-2 px-2 py-2"
                        style={{
                          backgroundColor: 'var(--bg-1)',
                          border: '1px solid var(--border-color)',
                        }}
                      >
                        <Checkbox
                          label={item.title}
                          checked={item.isCompleted}
                          onChange={() => void handleToggle(item.employeeId, item.id)}
                        />
                        <Badge
                          variant="subtle"
                          tone={item.category === 'Offboarding' ? 'warning' : 'info'}
                          pill
                        >
                          {item.category}
                        </Badge>
                      </div>
                    ))}
                  </div>
                </Card>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        open={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        size="md"
        headerTone="primary"
        title="Add Lifecycle Checklist Task"
        footer={
          <>
            <Button size="sm" variant="subtle" tone="secondary" onClick={() => setAddModalOpen(false)}>
              Cancel
            </Button>
            <Button size="sm" loading={creatingTask} onClick={() => void handleCreateTask()}>
              Add Task
            </Button>
          </>
        }
      >
        <div className="d-flex flex-column gap-3">
          <SelectField
            controlSize="sm"
            label="Employee"
            value={selectedEmpId || employees[0]?.id || ''}
            onChange={(e) => setSelectedEmpId(e.target.value)}
            options={employees.map((e) => ({ value: e.id, label: `${e.fullName} (${e.employeeCode})` }))}
          />
          <SelectField
            controlSize="sm"
            label="Category"
            value={taskCategory}
            onChange={(e) => setTaskCategory(e.target.value)}
            options={[
              { value: 'Onboarding', label: 'Onboarding' },
              { value: 'IT', label: 'IT Setup' },
              { value: 'Security', label: 'Security' },
              { value: 'HR', label: 'HR Orientation' },
              { value: 'Offboarding', label: 'Offboarding Exit' },
            ]}
          />
          <TextField
            controlSize="sm"
            label="Checklist Item Title"
            placeholder="e.g. Provision cloud staging credentials"
            value={taskTitle}
            onChange={(e) => setTaskTitle(e.target.value)}
          />
        </div>
      </Modal>

      <Modal
        open={offboardModalOpen}
        onClose={() => setOffboardModalOpen(false)}
        size="md"
        headerTone="primary"
        title="Generate Exit Clearance Checklist"
        subtitle="Creates standard equipment return, access revocation, handover, and final settlement tasks"
        footer={
          <>
            <Button size="sm" variant="subtle" tone="secondary" onClick={() => setOffboardModalOpen(false)}>
              Cancel
            </Button>
            <Button size="sm" loading={generatingOffboard} onClick={() => void handleGenerateOffboarding()}>
              Generate Checklist
            </Button>
          </>
        }
      >
        <SelectField
          controlSize="sm"
          label="Departing Employee"
          value={selectedEmpId || employees[0]?.id || ''}
          onChange={(e) => setSelectedEmpId(e.target.value)}
          options={employees.map((e) => ({ value: e.id, label: `${e.fullName} (${e.employeeCode})` }))}
        />
      </Modal>
    </div>
  );
}

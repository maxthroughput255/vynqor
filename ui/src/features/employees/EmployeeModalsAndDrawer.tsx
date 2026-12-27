import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AttendanceStatusBadge,
  Avatar,
  Badge,
  Button,
  Card,
  DetailList,
  Drawer,
  EmptyState,
  FileDropzone,
  LeaveBalanceCard,
  Modal,
  SelectField,
  Stepper,
  Switch,
  Tabs,
  TextField,
  Timeline,
  useModal,
  type ThemeTone,
} from '@oceanslate/ui';
import {
  getApiErrorMessage,
  useCreateEmployeeMutation,
  useCreateUserMutation,
  useDeleteEmployeeAvatarMutation,
  useDeleteEmployeeDocumentMutation,
  useGetCompensationHistoryQuery,
  useGetEmployeeDocumentsQuery,
  useGetEmployeeOnboardingQuery,
  useGetEmployeeTimelineQuery,
  useToggleOnboardingTaskMutation,
  useUpdateEmployeeMutation,
  useUploadEmployeeAvatarMutation,
  useUploadEmployeeDocumentMutation,
  type AuthUserDto,
  type DashboardSummaryDto,
  type DepartmentDto,
  type EmployeeDocumentDto,
  type EmployeeDto,
  type RoleDto,
  type UserAccountDto,
  type WorkspaceContextDto,
} from '../../store/hrmsApi';
import { useAppDispatch } from '../../store/hooks';
import { showToast } from '../../store/uiSlice';
import { isoDateOffset, toHrmsStatus } from '../../utils/hrmsHelpers';

interface EmployeeModalsAndDrawerProps {
  inspectedEmployee: EmployeeDto | null;
  inspectedEmployeeUser: UserAccountDto | null;
  allEmployees: EmployeeDto[];
  employees: EmployeeDto[];
  departments: DepartmentDto[];
  roles: RoleDto[];
  dashboard?: DashboardSummaryDto;
  workspace?: WorkspaceContextDto;
  currentUser: AuthUserDto | null;
  canManageEmployees: boolean;
  canViewEmployees: boolean;
  canManageUsers: boolean;
  canViewOrgPayroll: boolean;
  addTrigger?: number;
  onCloseDrawer: () => void;
  onPrintVerificationLetter: (employeeId: string) => void;
  onRequestLeaveForEmployee: (employeeId: string) => void;
  onRequestUserAccessModal: (payload: {
    editUser?: UserAccountDto | null;
    linkEmployee?: EmployeeDto | null;
  }) => void;
  onPreviewDocument: (doc: EmployeeDocumentDto, employeeName?: string) => void;
  onDownloadDocument: (employeeId: string, documentId: string, fileName: string) => void;
}

function getDocStatusMeta(status: string): { label: string; tone: ThemeTone } {
  if (status === 'Verified') return { label: 'Verified', tone: 'success' };
  if (status === 'Rejected') return { label: 'Needs Re-upload', tone: 'danger' };
  return { label: 'Pending Review', tone: 'info' };
}

function getDocExpiryMeta(expiresOn?: string | null): { label: string; tone: ThemeTone } | null {
  if (!expiresOn) return null;
  const expDate = expiresOn.slice(0, 10);
  if (expDate < isoDateOffset(0)) {
    return { label: `Expired (${expDate})`, tone: 'danger' };
  }
  if (expDate <= isoDateOffset(30)) {
    return { label: `Expires ${expDate}`, tone: 'info' };
  }
  return { label: expDate, tone: 'secondary' };
}

export function EmployeeModalsAndDrawer({
  inspectedEmployee,
  inspectedEmployeeUser,
  allEmployees,
  employees,
  departments,
  roles,
  dashboard,
  workspace,
  currentUser,
  canManageEmployees,
  canViewEmployees,
  canManageUsers,
  canViewOrgPayroll,
  addTrigger = 0,
  onCloseDrawer,
  onPrintVerificationLetter,
  onRequestLeaveForEmployee,
  onRequestUserAccessModal,
  onPreviewDocument,
  onDownloadDocument,
}: EmployeeModalsAndDrawerProps) {
  const dispatch = useAppDispatch();
  const addEmpModal = useModal(false);
  const editEmpModal = useModal(false);

  const inspectedId = inspectedEmployee?.id ?? '';
  const { data: onboardingTasks = [] } = useGetEmployeeOnboardingQuery(inspectedId, {
    skip:
      !inspectedEmployee ||
      (!canManageEmployees && inspectedId !== currentUser?.employeeId),
  });
  const { data: employeeTimeline = [] } = useGetEmployeeTimelineQuery(inspectedId, {
    skip:
      !inspectedEmployee ||
      (!canViewEmployees && inspectedId !== currentUser?.employeeId),
  });
  const { data: employeeDocuments = [] } = useGetEmployeeDocumentsQuery(inspectedId, {
    skip:
      !inspectedEmployee ||
      (!canManageEmployees && inspectedId !== currentUser?.employeeId),
  });
  const { data: compensationHistory = [] } = useGetCompensationHistoryQuery(inspectedId, {
    skip:
      !inspectedEmployee ||
      (!canManageEmployees && !canViewOrgPayroll && inspectedId !== currentUser?.employeeId),
  });

  const [createEmployee, { isLoading: creatingEmployee }] = useCreateEmployeeMutation();
  const [updateEmployee] = useUpdateEmployeeMutation();
  const [uploadAvatar, { isLoading: uploadingAvatar }] = useUploadEmployeeAvatarMutation();
  const [deleteAvatar, { isLoading: deletingAvatar }] = useDeleteEmployeeAvatarMutation();
  const [uploadDocument, { isLoading: uploadingDocument }] = useUploadEmployeeDocumentMutation();
  const [deleteDocument] = useDeleteEmployeeDocumentMutation();
  const [toggleOnboardingTask] = useToggleOnboardingTaskMutation();
  const [createUser] = useCreateUserMutation();

  const [empForm, setEmpForm] = useState({
    employeeCode: '',
    firstName: '',
    middleName: '',
    lastName: '',
    email: '',
    role: '',
    location: 'Remote',
    baseSalary: '115000',
    hireDate: isoDateOffset(0),
    departmentId: '',
    managerId: '',
    attendanceStatus: 'Onboarding',
    grantLoginAccess: true,
    loginRoleId: '',
    initialPassword: '',
  });
  const [empSubmitted, setEmpSubmitted] = useState(false);
  const [empAvatarFile, setEmpAvatarFile] = useState<File | null>(null);
  const [empAvatarPreviewUrl, setEmpAvatarPreviewUrl] = useState<string | null>(null);
  const addAvatarInputRef = useRef<HTMLInputElement>(null);
  const editAvatarInputRef = useRef<HTMLInputElement>(null);

  const [editForm, setEditForm] = useState({
    firstName: '',
    middleName: '',
    lastName: '',
    role: '',
    location: '',
    baseSalary: '',
    departmentId: '',
    managerId: '',
    attendanceStatus: 'Present',
  });

  const [docForm, setDocForm] = useState({
    title: '',
    category: 'Offer Letter',
    expiresOn: '',
    notes: '',
  });
  const [docDrawerFile, setDocDrawerFile] = useState<File | null>(null);

  const suggestedEmployeeCode = useMemo(() => {
    const maxNum = allEmployees.reduce((max, emp) => {
      const m = emp.employeeCode.match(/(\d+)$/);
      const n = m ? Number(m[1]) : 1000;
      return n > max ? n : max;
    }, 1000);
    return `EMP-${maxNum + 1}`;
  }, [allEmployees]);

  const clearNewEmpAvatar = () => {
    if (empAvatarPreviewUrl) {
      URL.revokeObjectURL(empAvatarPreviewUrl);
    }
    setEmpAvatarFile(null);
    setEmpAvatarPreviewUrl(null);
    if (addAvatarInputRef.current) {
      addAvatarInputRef.current.value = '';
    }
  };

  const openAddEmployeeModal = () => {
    setEmpSubmitted(false);
    clearNewEmpAvatar();
    const defaultRole =
      roles.find((r) => r.code === 'EMPLOYEE')?.id ?? roles[roles.length - 1]?.id ?? '';
    setEmpForm({
      employeeCode: suggestedEmployeeCode,
      firstName: '',
      middleName: '',
      lastName: '',
      email: '',
      role: '',
      location: 'Remote',
      baseSalary: '115000',
      hireDate: isoDateOffset(0),
      departmentId: departments[0]?.id ?? '',
      managerId: '',
      attendanceStatus: 'Onboarding',
      grantLoginAccess: true,
      loginRoleId: defaultRole,
      initialPassword: '',
    });
    addEmpModal.openModal();
  };

  const lastAddTriggerRef = useRef(addTrigger);
  useEffect(() => {
    if (addTrigger > 0 && addTrigger !== lastAddTriggerRef.current) {
      lastAddTriggerRef.current = addTrigger;
      openAddEmployeeModal();
    }
  }, [addTrigger]);

  const openEditDrawerEmployee = () => {
    if (!inspectedEmployee) return;
    const dept = departments.find((d) => d.name === inspectedEmployee.departmentName);
    setEditForm({
      firstName: inspectedEmployee.firstName,
      middleName: inspectedEmployee.middleName ?? '',
      lastName: inspectedEmployee.lastName,
      role: inspectedEmployee.role,
      location: inspectedEmployee.location,
      baseSalary: String(inspectedEmployee.baseSalary),
      departmentId: dept?.id ?? departments[0]?.id ?? '',
      managerId: inspectedEmployee.managerId ?? '',
      attendanceStatus: inspectedEmployee.attendanceStatus,
    });
    editEmpModal.openModal();
  };

  const handleSelectNewEmpAvatar = (file: File | null) => {
    clearNewEmpAvatar();
    if (!file) return;
    setEmpAvatarFile(file);
    setEmpAvatarPreviewUrl(URL.createObjectURL(file));
  };

  const handleUploadExistingAvatar = async (employeeId: string, file: File | null) => {
    if (!file) return;
    try {
      await uploadAvatar({ employeeId, file }).unwrap();
      dispatch(
        showToast({
          title: 'Profile Photo Updated',
          body: 'Employee profile picture saved successfully.',
          tone: 'success',
        })
      );
    } catch (err) {
      dispatch(
        showToast({
          title: 'Photo Upload Failed',
          body: getApiErrorMessage(err, 'Unable to upload profile photo.'),
          tone: 'danger',
        })
      );
    } finally {
      if (editAvatarInputRef.current) {
        editAvatarInputRef.current.value = '';
      }
    }
  };

  const handleDeleteExistingAvatar = async (employeeId: string) => {
    try {
      await deleteAvatar(employeeId).unwrap();
      dispatch(
        showToast({
          title: 'Profile Photo Removed',
          body: 'Default initials avatar restored.',
          tone: 'primary',
        })
      );
    } catch (err) {
      dispatch(showToast({ title: 'Photo Removal Failed', body: getApiErrorMessage(err), tone: 'danger' }));
    }
  };

  const empPreviewFullName = useMemo(
    () =>
      [empForm.firstName.trim(), empForm.middleName.trim(), empForm.lastName.trim()]
        .filter(Boolean)
        .join(' '),
    [empForm.firstName, empForm.middleName, empForm.lastName]
  );

  const empValidation = useMemo(() => {
    const code = empForm.employeeCode.trim().toUpperCase();
    const email = empForm.email.trim().toLowerCase();
    const salary = Number(empForm.baseSalary);
    return {
      employeeCode: !code
        ? 'Employee code is required.'
        : employees.some((e) => e.employeeCode.toUpperCase() === code)
          ? 'This employee code is already assigned.'
          : undefined,
      firstName: !empForm.firstName.trim() ? 'First name is required.' : undefined,
      lastName: !empForm.lastName.trim() ? 'Last name is required.' : undefined,
      email: !email
        ? 'Work email is required.'
        : !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
          ? 'Enter a valid work email address.'
          : employees.some((e) => e.email.toLowerCase() === email)
            ? 'An employee with this email already exists.'
            : undefined,
      role: !empForm.role.trim() ? 'Role title is required.' : undefined,
      location: !empForm.location.trim() ? 'Work location is required.' : undefined,
      baseSalary: !Number.isFinite(salary) || salary <= 0 ? 'Enter an annual salary above 0.' : undefined,
      hireDate: !empForm.hireDate ? 'Start date is required.' : undefined,
      initialPassword:
        empForm.grantLoginAccess &&
        empForm.initialPassword.trim().length > 0 &&
        empForm.initialPassword.trim().length < 8
          ? 'Initial password must be at least 8 characters.'
          : undefined,
    };
  }, [empForm, employees]);

  const empPreviewComp = useMemo(() => {
    const annual = Math.max(0, Number(empForm.baseSalary) || 0);
    const monthlyGross = annual / 12;
    const taxPct = (workspace?.incomeTaxRatePercent ?? 18) / 100;
    const benefitPct = (workspace?.benefitRatePercent ?? 6) / 100;
    const monthlyNet = monthlyGross * (1 - taxPct - benefitPct);
    return {
      monthlyGross: Math.round(monthlyGross),
      monthlyNet: Math.round(monthlyNet),
    };
  }, [empForm.baseSalary, workspace?.incomeTaxRatePercent, workspace?.benefitRatePercent]);

  const handleCreateEmployee = async () => {
    setEmpSubmitted(true);
    if (Object.values(empValidation).some(Boolean)) {
      return;
    }

    try {
      const created = await createEmployee({
        employeeCode: empForm.employeeCode.trim().toUpperCase(),
        firstName: empForm.firstName.trim(),
        middleName: empForm.middleName.trim() || null,
        lastName: empForm.lastName.trim(),
        email: empForm.email.trim(),
        role: empForm.role.trim(),
        location: empForm.location.trim(),
        baseSalary: Number(empForm.baseSalary),
        hireDate: empForm.hireDate,
        departmentId: empForm.departmentId || departments[0]?.id,
        managerId: empForm.managerId || null,
        attendanceStatus: empForm.attendanceStatus,
      }).unwrap();

      let photoWarning: string | null = null;
      if (empAvatarFile && created?.id) {
        try {
          await uploadAvatar({ employeeId: created.id, file: empAvatarFile }).unwrap();
        } catch (uploadErr) {
          photoWarning = getApiErrorMessage(uploadErr, 'Photo could not be uploaded.');
        }
      }

      if (empForm.grantLoginAccess && created?.id) {
        const assignedRoleId = empForm.loginRoleId || roles[0]?.id;
        if (assignedRoleId) {
          try {
            const autoUsername = [empForm.firstName, empForm.lastName]
              .map((s) => s.trim().toLowerCase().replace(/[^a-z0-9]+/g, ''))
              .filter(Boolean)
              .join('.');
            await createUser({
              username: autoUsername || empForm.employeeCode.trim().toLowerCase(),
              email: empForm.email.trim(),
              displayName: empPreviewFullName,
              password: empForm.initialPassword.trim() || 'OceanHR!2026',
              roleId: assignedRoleId,
              employeeId: created.id,
              isActive: true,
            }).unwrap();
          } catch {
            // Non-blocking if username/email already existed
          }
        }
      }

      clearNewEmpAvatar();
      addEmpModal.closeModal();
      setEmpSubmitted(false);
      dispatch(
        showToast(
          photoWarning
            ? {
                title: 'Employee Created (Photo Pending)',
                body: `${empPreviewFullName} was saved, but photo upload failed: ${photoWarning}`,
                tone: 'primary',
              }
            : {
                title: 'Employee Created',
                body: `${empPreviewFullName} has been added with onboarding milestones.`,
                tone: 'success',
              }
        )
      );
    } catch (err) {
      dispatch(
        showToast({
          title: 'Create Failed',
          body: getApiErrorMessage(err, 'Error creating employee'),
          tone: 'danger',
        })
      );
    }
  };

  const handleSaveEmployeeEdit = async () => {
    if (!inspectedEmployee) return;
    try {
      const updatedFullName = [
        editForm.firstName.trim(),
        editForm.middleName.trim(),
        editForm.lastName.trim(),
      ]
        .filter(Boolean)
        .join(' ');
      await updateEmployee({
        id: inspectedEmployee.id,
        firstName: editForm.firstName.trim(),
        middleName: editForm.middleName.trim() || null,
        lastName: editForm.lastName.trim(),
        role: editForm.role,
        location: editForm.location,
        baseSalary: Number(editForm.baseSalary) || inspectedEmployee.baseSalary,
        departmentId: editForm.departmentId,
        managerId: editForm.managerId || null,
        attendanceStatus: editForm.attendanceStatus,
      }).unwrap();
      editEmpModal.closeModal();
      dispatch(
        showToast({
          title: 'Employee Updated',
          body: `${updatedFullName || inspectedEmployee.fullName}'s profile has been updated.`,
          tone: 'success',
        })
      );
    } catch (err) {
      dispatch(showToast({ title: 'Update Failed', body: getApiErrorMessage(err), tone: 'danger' }));
    }
  };

  const handleToggleOnboarding = async (taskId: string) => {
    if (!inspectedEmployee) return;
    try {
      await toggleOnboardingTask({
        employeeId: inspectedEmployee.id,
        taskId,
      }).unwrap();
    } catch (err) {
      dispatch(showToast({ title: 'Milestone Update Failed', body: getApiErrorMessage(err), tone: 'danger' }));
    }
  };

  const handleUploadDocumentFile = async (employeeId: string, file: File | null) => {
    if (!file) return;
    try {
      await uploadDocument({
        employeeId,
        title: docForm.title.trim() || file.name.replace(/\.[^.]+$/, ''),
        category: docForm.category,
        expiresOn: docForm.expiresOn || undefined,
        notes: docForm.notes.trim() || undefined,
        file,
      }).unwrap();
      setDocForm((p) => ({ ...p, title: '', expiresOn: '', notes: '' }));
      setDocDrawerFile(null);
      dispatch(showToast({ title: 'Document Uploaded', body: `'${file.name}' saved to employee vault.`, tone: 'success' }));
    } catch (err) {
      dispatch(showToast({ title: 'Upload Failed', body: getApiErrorMessage(err), tone: 'danger' }));
    }
  };

  return (
    <>
      <Drawer
        open={Boolean(inspectedEmployee)}
        onClose={onCloseDrawer}
        title={inspectedEmployee?.fullName ?? ''}
        subtitle={
          inspectedEmployee ? `${inspectedEmployee.employeeCode} · ${inspectedEmployee.role}` : ''
        }
        width="480px"
        footer={
          <>
            <Button variant="subtle" tone="secondary" onClick={onCloseDrawer}>
              Close
            </Button>
            {inspectedEmployee &&
              (canManageEmployees || currentUser?.employeeId === inspectedEmployee.id) && (
                <Button
                  variant="outline"
                  tone="primary"
                  onClick={() => onPrintVerificationLetter(inspectedEmployee.id)}
                >
                  Verification Letter
                </Button>
              )}
            {canManageEmployees && <Button onClick={openEditDrawerEmployee}>Edit Profile</Button>}
          </>
        }
      >
        {inspectedEmployee && (
          <Tabs
            variant="underline"
            items={[
              {
                id: 'profile',
                label: 'Profile & Quotas',
                content: (
                  <div className="d-flex flex-column gap-3 pt-2">
                    <Card variant="subtle">
                      <div className="d-flex flex-wrap align-items-center justify-content-between gap-3">
                        <div className="d-flex align-items-center gap-3">
                          <Avatar
                            size="lg"
                            src={inspectedEmployee.avatarUrl ?? undefined}
                            alt={inspectedEmployee.fullName}
                            initials={
                              [inspectedEmployee.firstName, inspectedEmployee.lastName]
                                .filter(Boolean)
                                .map((p) => p[0])
                                .slice(0, 2)
                                .join('')
                                .toUpperCase() || 'EM'
                            }
                            tone="primary"
                          />
                          <div>
                            <div className="fw-bold">{inspectedEmployee.fullName}</div>
                            <div className="small" style={{ color: 'var(--fg-3)' }}>
                              JPG, PNG, WebP or GIF up to 5 MB
                            </div>
                          </div>
                        </div>

                        {(canManageEmployees || currentUser?.employeeId === inspectedEmployee.id) && (
                          <div className="d-flex align-items-center gap-2">
                            <input
                              ref={editAvatarInputRef}
                              type="file"
                              accept="image/jpeg,image/png,image/webp,image/gif"
                              className="d-none"
                              onChange={(e) =>
                                void handleUploadExistingAvatar(
                                  inspectedEmployee.id,
                                  e.target.files?.[0] ?? null
                                )
                              }
                            />
                            <Button
                              size="xs"
                              variant="outline"
                              tone="primary"
                              loading={uploadingAvatar}
                              onClick={() => editAvatarInputRef.current?.click()}
                            >
                              {inspectedEmployee.avatarUrl ? 'Change Photo' : 'Upload Photo'}
                            </Button>
                            {inspectedEmployee.avatarUrl && (
                              <Button
                                size="xs"
                                variant="subtle"
                                tone="danger"
                                loading={deletingAvatar}
                                onClick={() => void handleDeleteExistingAvatar(inspectedEmployee.id)}
                              >
                                Remove
                              </Button>
                            )}
                          </div>
                        )}
                      </div>
                    </Card>

                    <DetailList
                      title="Profile & Compensation"
                      columns={2}
                      items={[
                        { label: 'First Name', value: inspectedEmployee.firstName || '—' },
                        { label: 'Middle Name', value: inspectedEmployee.middleName || '—' },
                        { label: 'Last Name', value: inspectedEmployee.lastName || '—' },
                        { label: 'Department', value: inspectedEmployee.departmentName },
                        {
                          label: 'Status',
                          value: (
                            <AttendanceStatusBadge
                              status={toHrmsStatus(inspectedEmployee.attendanceStatus)}
                            />
                          ),
                        },
                        { label: 'Location', value: inspectedEmployee.location },
                        { label: 'Base Salary', value: `$${inspectedEmployee.baseSalary.toLocaleString()}` },
                        { label: 'Reports To', value: inspectedEmployee.managerName ?? '—' },
                        { label: 'Hire Date', value: inspectedEmployee.hireDate.slice(0, 10) },
                        { label: 'Email', value: inspectedEmployee.email, fullWidth: true },
                      ]}
                    />

                    {canManageUsers && (
                      <Card variant="subtle">
                        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
                          <div>
                            <div className="small fw-bold text-uppercase" style={{ color: 'var(--fg-3)' }}>
                              Workspace Access & Role
                            </div>
                            {inspectedEmployeeUser ? (
                              <div className="d-flex flex-wrap align-items-center gap-2 mt-1">
                                <span className="fw-semibold">@{inspectedEmployeeUser.username}</span>
                                <Badge variant="subtle" tone="primary" pill>
                                  {inspectedEmployeeUser.roleName}
                                </Badge>
                                <Badge
                                  variant="subtle"
                                  tone={inspectedEmployeeUser.isActive ? 'success' : 'danger'}
                                  pill
                                >
                                  {inspectedEmployeeUser.isActive ? 'Active' : 'Suspended'}
                                </Badge>
                              </div>
                            ) : (
                              <div className="small mt-1" style={{ color: 'var(--fg-3)' }}>
                                No login account linked yet
                              </div>
                            )}
                          </div>
                          <Button
                            size="xs"
                            variant="outline"
                            tone="primary"
                            onClick={() =>
                              onRequestUserAccessModal({
                                editUser: inspectedEmployeeUser,
                                linkEmployee: inspectedEmployeeUser ? null : inspectedEmployee,
                              })
                            }
                          >
                            {inspectedEmployeeUser ? 'Manage Access' : 'Grant Access'}
                          </Button>
                        </div>
                      </Card>
                    )}

                    <LeaveBalanceCard
                      title="Leave Quota"
                      period={workspace?.fiscalYearLabel ?? 'Current Year'}
                      quotas={[
                        {
                          id: 'annual',
                          type: 'Annual Leave',
                          used: Math.max(
                            0,
                            (workspace?.annualLeaveQuota ?? 20) - inspectedEmployee.annualLeaveBalance
                          ),
                          total: workspace?.annualLeaveQuota ?? 20,
                          tone: 'primary',
                        },
                        {
                          id: 'sick',
                          type: 'Sick Leave',
                          used: Math.max(
                            0,
                            (workspace?.sickLeaveQuota ?? 10) - inspectedEmployee.sickLeaveBalance
                          ),
                          total: workspace?.sickLeaveQuota ?? 10,
                          tone: 'secondary',
                        },
                      ]}
                      onRequestLeave={() => onRequestLeaveForEmployee(inspectedEmployee.id)}
                    />
                  </div>
                ),
              },
              {
                id: 'onboarding',
                label: `Onboarding (${onboardingTasks.filter((t) => t.isCompleted).length}/${onboardingTasks.length})`,
                content: (
                  <div className="d-flex flex-column gap-3 pt-2">
                    <div className="small" style={{ color: 'var(--fg-3)' }}>
                      Click any milestone to mark it complete or pending.
                    </div>
                    {onboardingTasks.length === 0 ? (
                      <EmptyState
                        title="No onboarding milestones"
                        description="Onboarding tasks are created automatically for new team members."
                      />
                    ) : (
                      <Stepper
                        orientation="vertical"
                        tone="primary"
                        steps={onboardingTasks.map((t, idx) => {
                          const firstPendingIdx = onboardingTasks.findIndex((x) => !x.isCompleted);
                          return {
                            id: t.id,
                            title: t.title,
                            subtitle: t.isCompleted
                              ? `${t.category} · Completed`
                              : `${t.category} · Pending`,
                            completed: t.isCompleted,
                            current: idx === firstPendingIdx,
                          };
                        })}
                        onStepClick={(step) => void handleToggleOnboarding(step.id)}
                      />
                    )}
                  </div>
                ),
              },
              {
                id: 'documents',
                label: `Documents (${employeeDocuments.length})`,
                content: (
                  <div className="d-flex flex-column gap-3 pt-2">
                    {(canManageEmployees || currentUser?.employeeId === inspectedEmployee.id) && (
                      <Card variant="subtle">
                        <div className="row g-2 align-items-end">
                          <div className="col-12 sm:col-6">
                            <TextField
                              controlSize="sm"
                              label="Document Title"
                              placeholder="Signed Offer Letter"
                              value={docForm.title}
                              onChange={(e) => setDocForm((p) => ({ ...p, title: e.target.value }))}
                            />
                          </div>
                          <div className="col-12 sm:col-6">
                            <SelectField
                              controlSize="sm"
                              label="Category"
                              value={docForm.category}
                              onChange={(e) => setDocForm((p) => ({ ...p, category: e.target.value }))}
                              options={[
                                { value: 'Offer Letter', label: 'Offer Letter' },
                                { value: 'Identity & Compliance', label: 'Identity & Compliance' },
                                { value: 'Tax & Payroll', label: 'Tax & Payroll' },
                                { value: 'Policy Agreement', label: 'Policy Agreement' },
                                { value: 'Certifications', label: 'Certifications' },
                                { value: 'General', label: 'General' },
                              ]}
                            />
                          </div>
                          <div className="col-12 sm:col-6">
                            <TextField
                              controlSize="sm"
                              label="Expiration Date (Optional)"
                              type="date"
                              value={docForm.expiresOn}
                              onChange={(e) => setDocForm((p) => ({ ...p, expiresOn: e.target.value }))}
                            />
                          </div>
                          <div className="col-12 sm:col-6">
                            <TextField
                              controlSize="sm"
                              label="Notes (Optional)"
                              placeholder="e.g. Visa renewal cycle"
                              value={docForm.notes}
                              onChange={(e) => setDocForm((p) => ({ ...p, notes: e.target.value }))}
                            />
                          </div>
                          <div className="col-12 pt-1">
                            <FileDropzone
                              compact
                              accept=".pdf,.doc,.docx,.png,.jpg,.jpeg,.webp,.txt,.csv"
                              file={docDrawerFile}
                              onFileChange={setDocDrawerFile}
                              loading={uploadingDocument}
                            />
                          </div>
                          <div className="col-12 d-flex justify-content-end">
                            <Button
                              size="xs"
                              loading={uploadingDocument}
                              disabled={!docDrawerFile}
                              onClick={() =>
                                void handleUploadDocumentFile(inspectedEmployee.id, docDrawerFile)
                              }
                            >
                              Upload to Vault
                            </Button>
                          </div>
                        </div>
                      </Card>
                    )}

                    {employeeDocuments.length === 0 ? (
                      <EmptyState
                        title="No documents uploaded"
                        description="Store offer letters, tax forms, and compliance files in this employee vault."
                      />
                    ) : (
                      <div className="d-flex flex-column gap-2">
                        {employeeDocuments.map((doc) => {
                          const statusMeta = getDocStatusMeta(doc.status);
                          const expMeta = getDocExpiryMeta(doc.expiresOn);
                          return (
                            <div
                              key={doc.id}
                              className="p-2 rounded-2 d-flex flex-wrap align-items-center justify-content-between gap-2"
                              style={{
                                backgroundColor: 'var(--bg-1)',
                                border: '1px solid var(--border-color)',
                              }}
                            >
                              <div className="min-w-0 d-flex flex-column gap-1">
                                <div className="d-flex align-items-center gap-2 flex-wrap">
                                  <span className="fw-semibold small text-truncate">{doc.title}</span>
                                  <Badge variant="subtle" tone={statusMeta.tone} pill dot>
                                    {statusMeta.label}
                                  </Badge>
                                  {expMeta && (
                                    <Badge variant="subtle" tone={expMeta.tone} pill>
                                      {expMeta.label}
                                    </Badge>
                                  )}
                                </div>
                                <div className="small text-truncate" style={{ color: 'var(--fg-3)' }}>
                                  {doc.category} · {doc.fileName} (
                                  {Math.max(1, Math.round(doc.sizeBytes / 1024))} KB)
                                </div>
                              </div>
                              <div className="d-flex align-items-center gap-1">
                                <Button
                                  size="xs"
                                  variant="outline"
                                  tone="primary"
                                  onClick={() => onPreviewDocument(doc, inspectedEmployee.fullName)}
                                >
                                  Preview
                                </Button>
                                <Button
                                  size="xs"
                                  variant="subtle"
                                  tone="secondary"
                                  onClick={() =>
                                    onDownloadDocument(inspectedEmployee.id, doc.id, doc.fileName)
                                  }
                                >
                                  Download
                                </Button>
                                {(canManageEmployees ||
                                  currentUser?.employeeId === inspectedEmployee.id) && (
                                  <Button
                                    size="xs"
                                    variant="subtle"
                                    tone="danger"
                                    onClick={() =>
                                      void deleteDocument({
                                        employeeId: inspectedEmployee.id,
                                        documentId: doc.id,
                                      })
                                    }
                                  >
                                    Delete
                                  </Button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                ),
              },
              {
                id: 'compensation',
                label: 'Compensation',
                content: (
                  <div className="pt-2">
                    {compensationHistory.length === 0 ? (
                      <EmptyState
                        title="No salary revisions recorded"
                        description="Compensation adjustments appear here automatically when base salary changes."
                      />
                    ) : (
                      <Timeline
                        events={compensationHistory.map((rev) => ({
                          id: rev.id,
                          title:
                            rev.previousSalary > 0
                              ? `$${rev.previousSalary.toLocaleString()} → $${rev.newSalary.toLocaleString()}`
                              : `Baseline: $${rev.newSalary.toLocaleString()}`,
                          description: `${rev.reason} · Updated by ${rev.changedBy}`,
                          timestamp: rev.effectiveDate.slice(0, 10),
                          tone:
                            rev.previousSalary > 0 && rev.newSalary > rev.previousSalary
                              ? 'success'
                              : 'primary',
                        }))}
                      />
                    )}
                  </div>
                ),
              },
              {
                id: 'timeline',
                label: 'Activity',
                content: (
                  <div className="pt-2">
                    {employeeTimeline.length === 0 ? (
                      <EmptyState
                        title="No activity yet"
                        description="Milestones, leave requests, and payslips appear here automatically."
                      />
                    ) : (
                      <Timeline
                        events={employeeTimeline.map((e) => ({
                          id: e.id,
                          title: e.title,
                          description: e.description,
                          timestamp: e.timestamp,
                          tone: e.tone,
                        }))}
                      />
                    )}
                  </div>
                ),
              },
            ]}
          />
        )}
      </Drawer>

      <Modal
        open={editEmpModal.isOpen}
        onClose={editEmpModal.closeModal}
        title={`Edit ${inspectedEmployee?.fullName ?? 'Employee'}`}
        subtitle="Update role, compensation, department, manager, and attendance status"
        footer={
          <>
            <Button variant="subtle" tone="secondary" onClick={editEmpModal.closeModal}>
              Cancel
            </Button>
            <Button onClick={() => void handleSaveEmployeeEdit()}>Save Changes</Button>
          </>
        }
      >
        <div className="d-flex flex-column gap-3">
          <div className="row g-2">
            <div className="col-12 sm:col-4">
              <TextField
                label="First Name"
                value={editForm.firstName}
                onChange={(e) => setEditForm((p) => ({ ...p, firstName: e.target.value }))}
              />
            </div>
            <div className="col-12 sm:col-4">
              <TextField
                label="Middle Name"
                placeholder="Optional"
                value={editForm.middleName}
                onChange={(e) => setEditForm((p) => ({ ...p, middleName: e.target.value }))}
              />
            </div>
            <div className="col-12 sm:col-4">
              <TextField
                label="Last Name"
                value={editForm.lastName}
                onChange={(e) => setEditForm((p) => ({ ...p, lastName: e.target.value }))}
              />
            </div>
          </div>
          <SelectField
            label="Department"
            value={editForm.departmentId}
            onChange={(e) => setEditForm((p) => ({ ...p, departmentId: e.target.value }))}
            options={departments.map((d) => ({ value: d.id, label: d.name }))}
          />
          <SelectField
            label="Reports To (Manager)"
            value={editForm.managerId}
            onChange={(e) => setEditForm((p) => ({ ...p, managerId: e.target.value }))}
            options={[
              { value: '', label: 'None (Top-Level)' },
              ...employees
                .filter((e) => e.id !== inspectedEmployee?.id)
                .map((e) => ({ value: e.id, label: `${e.fullName} (${e.role})` })),
            ]}
          />
          <TextField
            label="Role"
            value={editForm.role}
            onChange={(e) => setEditForm((p) => ({ ...p, role: e.target.value }))}
          />
          <TextField
            label="Location"
            value={editForm.location}
            onChange={(e) => setEditForm((p) => ({ ...p, location: e.target.value }))}
          />
          <TextField
            label="Base Salary (USD)"
            type="number"
            value={editForm.baseSalary}
            onChange={(e) => setEditForm((p) => ({ ...p, baseSalary: e.target.value }))}
          />
          <SelectField
            label="Attendance Status"
            value={editForm.attendanceStatus}
            onChange={(e) => setEditForm((p) => ({ ...p, attendanceStatus: e.target.value }))}
            options={[
              { value: 'Present', label: 'Present' },
              { value: 'Remote', label: 'Remote' },
              { value: 'OnLeave', label: 'On Leave' },
              { value: 'HalfDay', label: 'Half Day' },
              { value: 'Onboarding', label: 'Onboarding' },
            ]}
          />
        </div>
      </Modal>

      <Modal
        open={addEmpModal.isOpen}
        onClose={addEmpModal.closeModal}
        size="lg"
        scrollable
        headerTone="primary"
        title="Onboard New Employee"
        subtitle="Set up profile details, reporting line, and monthly compensation"
        footer={
          <>
            <Button
              variant="subtle"
              tone="secondary"
              disabled={creatingEmployee}
              onClick={addEmpModal.closeModal}
            >
              Cancel
            </Button>
            <Button loading={creatingEmployee} onClick={() => void handleCreateEmployee()}>
              Create Employee
            </Button>
          </>
        }
      >
        <div className="d-flex flex-column gap-4">
          <Card variant="subtle" tone="primary">
            <div className="d-flex flex-wrap align-items-center justify-content-between gap-3">
              <div className="d-flex align-items-center gap-3 min-w-0">
                <Avatar
                  size="md"
                  tone="primary"
                  src={empAvatarPreviewUrl ?? undefined}
                  alt={empPreviewFullName || 'New Team Member'}
                  initials={
                    [empForm.firstName.trim(), empForm.lastName.trim() || empForm.middleName.trim()]
                      .filter(Boolean)
                      .map((p) => p[0])
                      .slice(0, 2)
                      .join('')
                      .toUpperCase() || 'NE'
                  }
                />
                <div className="min-w-0">
                  <div className="d-flex flex-wrap align-items-center gap-2">
                    <span className="fw-bold">{empPreviewFullName || 'New Team Member'}</span>
                    <Badge variant="subtle" tone="primary" pill>
                      {empForm.employeeCode.trim().toUpperCase() || 'EMP-NEW'}
                    </Badge>
                    <AttendanceStatusBadge status={toHrmsStatus(empForm.attendanceStatus)} />
                  </div>
                  <div className="small text-truncate" style={{ color: 'var(--fg-3)' }}>
                    {empForm.role.trim() || 'Role Title'} ·{' '}
                    {departments.find((d) => d.id === empForm.departmentId)?.name ?? 'Department'} ·{' '}
                    {empForm.location.trim() || 'Location'}
                  </div>
                  <div className="d-flex align-items-center gap-2 mt-1">
                    <input
                      ref={addAvatarInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      className="d-none"
                      onChange={(e) => handleSelectNewEmpAvatar(e.target.files?.[0] ?? null)}
                    />
                    <Button
                      size="xs"
                      variant="outline"
                      tone="primary"
                      onClick={() => addAvatarInputRef.current?.click()}
                    >
                      {empAvatarFile ? 'Change Photo' : 'Add Photo'}
                    </Button>
                    {empAvatarFile && (
                      <Button size="xs" variant="subtle" tone="danger" onClick={clearNewEmpAvatar}>
                        Remove
                      </Button>
                    )}
                  </div>
                </div>
              </div>

              <div className="text-start md:text-end">
                <div className="small fw-semibold" style={{ color: 'var(--fg-3)' }}>
                  Est. Monthly Pay
                </div>
                <div className="fw-bold">
                  ${empPreviewComp.monthlyGross.toLocaleString()}{' '}
                  <span className="small fw-normal" style={{ color: 'var(--fg-3)' }}>
                    gross (~${empPreviewComp.monthlyNet.toLocaleString()} net)
                  </span>
                </div>
              </div>
            </div>
          </Card>

          <div>
            <div
              className="fw-bold text-uppercase mb-2"
              style={{ fontSize: '0.75rem', letterSpacing: '0.07em', color: 'var(--fg-3)' }}
            >
              Identity & Start Date
            </div>
            <div className="row g-3">
              <div className="col-12 md:col-4">
                <TextField
                  label="First Name"
                  placeholder="Ananya"
                  value={empForm.firstName}
                  validationState={empSubmitted && empValidation.firstName ? 'invalid' : undefined}
                  feedback={empSubmitted ? empValidation.firstName : undefined}
                  onChange={(e) => setEmpForm((p) => ({ ...p, firstName: e.target.value }))}
                />
              </div>
              <div className="col-12 md:col-4">
                <TextField
                  label="Middle Name"
                  placeholder="Optional"
                  value={empForm.middleName}
                  onChange={(e) => setEmpForm((p) => ({ ...p, middleName: e.target.value }))}
                />
              </div>
              <div className="col-12 md:col-4">
                <TextField
                  label="Last Name"
                  placeholder="Rao"
                  value={empForm.lastName}
                  validationState={empSubmitted && empValidation.lastName ? 'invalid' : undefined}
                  feedback={empSubmitted ? empValidation.lastName : undefined}
                  onChange={(e) => setEmpForm((p) => ({ ...p, lastName: e.target.value }))}
                />
              </div>
              <div className="col-12 md:col-4">
                <TextField
                  label="Employee Code"
                  placeholder="EMP-1020"
                  value={empForm.employeeCode}
                  validationState={
                    empSubmitted && empValidation.employeeCode ? 'invalid' : undefined
                  }
                  feedback={empSubmitted ? empValidation.employeeCode : undefined}
                  helperText="Auto-suggested ID"
                  onChange={(e) =>
                    setEmpForm((p) => ({ ...p, employeeCode: e.target.value.toUpperCase() }))
                  }
                />
              </div>
              <div className="col-12 md:col-4">
                <TextField
                  label="Work Email"
                  type="email"
                  placeholder="ananya@oceanslate.io"
                  value={empForm.email}
                  validationState={empSubmitted && empValidation.email ? 'invalid' : undefined}
                  feedback={empSubmitted ? empValidation.email : undefined}
                  onChange={(e) => setEmpForm((p) => ({ ...p, email: e.target.value }))}
                />
              </div>
              <div className="col-12 md:col-4">
                <TextField
                  label="Start Date"
                  type="date"
                  value={empForm.hireDate}
                  validationState={empSubmitted && empValidation.hireDate ? 'invalid' : undefined}
                  feedback={empSubmitted ? empValidation.hireDate : undefined}
                  onChange={(e) => setEmpForm((p) => ({ ...p, hireDate: e.target.value }))}
                />
              </div>
            </div>
          </div>

          <div className="pt-2" style={{ borderTop: '1px solid var(--border-color)' }}>
            <div
              className="fw-bold text-uppercase mb-2"
              style={{ fontSize: '0.75rem', letterSpacing: '0.07em', color: 'var(--fg-3)' }}
            >
              Role, Reporting & Compensation
            </div>
            <div className="row g-3">
              <div className="col-12 md:col-6">
                <SelectField
                  label="Department"
                  value={empForm.departmentId}
                  onChange={(e) => setEmpForm((p) => ({ ...p, departmentId: e.target.value }))}
                  options={departments.map((d) => ({ value: d.id, label: d.name }))}
                />
              </div>
              <div className="col-12 md:col-6">
                <TextField
                  label="Role / Title"
                  placeholder="Senior Engineer"
                  value={empForm.role}
                  validationState={empSubmitted && empValidation.role ? 'invalid' : undefined}
                  feedback={empSubmitted ? empValidation.role : undefined}
                  onChange={(e) => setEmpForm((p) => ({ ...p, role: e.target.value }))}
                />
              </div>
              <div className="col-12 md:col-6">
                <SelectField
                  label="Reports To (Manager)"
                  value={empForm.managerId}
                  onChange={(e) => setEmpForm((p) => ({ ...p, managerId: e.target.value }))}
                  options={[
                    { value: '', label: 'None (Top-Level)' },
                    ...employees.map((e) => ({ value: e.id, label: `${e.fullName} (${e.role})` })),
                  ]}
                />
              </div>
              <div className="col-12 md:col-6">
                <SelectField
                  label="Initial Status"
                  value={empForm.attendanceStatus}
                  onChange={(e) =>
                    setEmpForm((p) => ({ ...p, attendanceStatus: e.target.value }))
                  }
                  options={[
                    { value: 'Onboarding', label: 'Onboarding' },
                    { value: 'Present', label: 'Present' },
                    { value: 'Remote', label: 'Remote' },
                  ]}
                />
              </div>
              <div className="col-12 md:col-6">
                <TextField
                  label="Work Location"
                  placeholder="Remote or office city"
                  value={empForm.location}
                  validationState={empSubmitted && empValidation.location ? 'invalid' : undefined}
                  feedback={empSubmitted ? empValidation.location : undefined}
                  onChange={(e) => setEmpForm((p) => ({ ...p, location: e.target.value }))}
                />
                <div className="d-flex flex-wrap gap-1 mt-1">
                  {Array.from(
                    new Set(['Remote', ...(dashboard?.byLocation ?? []).map((l) => l.location)])
                  )
                    .slice(0, 5)
                    .map((loc) => (
                      <Button
                        key={loc}
                        size="xs"
                        variant={empForm.location === loc ? 'solid' : 'subtle'}
                        tone="secondary"
                        onClick={() => setEmpForm((p) => ({ ...p, location: loc }))}
                      >
                        {loc}
                      </Button>
                    ))}
                </div>
              </div>
              <div className="col-12 md:col-6">
                <TextField
                  label="Annual Base Salary (USD)"
                  type="number"
                  min={0}
                  step={1000}
                  value={empForm.baseSalary}
                  validationState={
                    empSubmitted && empValidation.baseSalary ? 'invalid' : undefined
                  }
                  feedback={empSubmitted ? empValidation.baseSalary : undefined}
                  helperText={`Leave policy: ${workspace?.annualLeaveQuota ?? 20}d annual / ${workspace?.sickLeaveQuota ?? 10}d sick`}
                  onChange={(e) => setEmpForm((p) => ({ ...p, baseSalary: e.target.value }))}
                />
              </div>
            </div>
          </div>

          <div className="pt-2" style={{ borderTop: '1px solid var(--border-color)' }}>
            <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2">
              <div
                className="fw-bold text-uppercase"
                style={{ fontSize: '0.75rem', letterSpacing: '0.07em', color: 'var(--fg-3)' }}
              >
                Workspace Login & Role
              </div>
              <Switch
                controlSize="sm"
                label="Provision User Account"
                checked={empForm.grantLoginAccess}
                onChange={(e) =>
                  setEmpForm((p) => ({ ...p, grantLoginAccess: e.target.checked }))
                }
              />
            </div>
            {empForm.grantLoginAccess && (
              <div className="row g-3">
                <div className="col-12 md:col-6">
                  <SelectField
                    label="Assigned Role"
                    value={empForm.loginRoleId}
                    onChange={(e) => setEmpForm((p) => ({ ...p, loginRoleId: e.target.value }))}
                    options={roles.map((r) => ({ value: r.id, label: `${r.name} (${r.code})` }))}
                  />
                </div>
                <div className="col-12 md:col-6">
                  <TextField
                    label="Temporary Password"
                    type="password"
                    placeholder="Defaults to standard temporary password"
                    value={empForm.initialPassword}
                    validationState={
                      empSubmitted && empValidation.initialPassword ? 'invalid' : undefined
                    }
                    feedback={empSubmitted ? empValidation.initialPassword : undefined}
                    onChange={(e) =>
                      setEmpForm((p) => ({ ...p, initialPassword: e.target.value }))
                    }
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      </Modal>
    </>
  );
}

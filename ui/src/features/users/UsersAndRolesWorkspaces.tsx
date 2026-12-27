import { useEffect, useMemo, useRef, useState } from 'react';
import type { ColDef, ICellRendererParams } from 'ag-grid-community';
import {
  Avatar,
  Badge,
  Button,
  Card,
  Checkbox,
  DataGrid,
  Modal,
  SelectField,
  StatCard,
  Switch,
  TextField,
  useModal,
} from '@oceanslate/ui';
import {
  getApiErrorMessage,
  useCreateRoleMutation,
  useCreateUserMutation,
  useDeleteRoleMutation,
  useDeleteUserMutation,
  useToggleUserStatusMutation,
  useUpdateRoleMutation,
  useUpdateUserMutation,
  type EmployeeDto,
  type PermissionDefinitionDto,
  type RoleDto,
  type UserAccountDto,
} from '../../store/hrmsApi';
import { useAppDispatch } from '../../store/hooks';
import { showToast } from '../../store/uiSlice';

interface UsersWorkspaceProps {
  users: UserAccountDto[];
  roles: RoleDto[];
  allEmployees: EmployeeDto[];
  permissionCatalog: PermissionDefinitionDto[];
  createTrigger?: number;
  requestedModal?: {
    key: number;
    editUser?: UserAccountDto | null;
    linkEmployee?: EmployeeDto | null;
  } | null;
}

export function UsersWorkspace({
  users,
  roles,
  allEmployees,
  permissionCatalog,
  createTrigger = 0,
  requestedModal = null,
}: UsersWorkspaceProps) {
  const dispatch = useAppDispatch();
  const userModal = useModal(false);
  const [editingUser, setEditingUser] = useState<UserAccountDto | null>(null);
  const [userForm, setUserForm] = useState({
    username: '',
    email: '',
    displayName: '',
    password: '',
    roleId: '',
    employeeId: '',
    isActive: true,
  });

  const [createUser, { isLoading: creatingUser }] = useCreateUserMutation();
  const [updateUser, { isLoading: updatingUser }] = useUpdateUserMutation();
  const [toggleUserStatus] = useToggleUserStatusMutation();
  const [deleteUser] = useDeleteUserMutation();

  const openCreateUserModal = () => {
    setEditingUser(null);
    setUserForm({
      username: '',
      email: '',
      displayName: '',
      password: '',
      roleId: roles[0]?.id ?? '',
      employeeId: '',
      isActive: true,
    });
    userModal.openModal();
  };

  const openEditUserModal = (user: UserAccountDto) => {
    setEditingUser(user);
    setUserForm({
      username: user.username,
      email: user.email,
      displayName: user.displayName,
      password: '',
      roleId: user.roleId,
      employeeId: user.employeeId ?? '',
      isActive: user.isActive,
    });
    userModal.openModal();
  };

  const lastTriggerRef = useRef(createTrigger);
  useEffect(() => {
    if (createTrigger > 0 && createTrigger !== lastTriggerRef.current) {
      lastTriggerRef.current = createTrigger;
      openCreateUserModal();
    }
  }, [createTrigger]);

  const lastRequestKeyRef = useRef<number | null>(null);
  useEffect(() => {
    if (!requestedModal || requestedModal.key === lastRequestKeyRef.current) return;
    lastRequestKeyRef.current = requestedModal.key;
    if (requestedModal.editUser) {
      openEditUserModal(requestedModal.editUser);
    } else if (requestedModal.linkEmployee) {
      const emp = requestedModal.linkEmployee;
      setEditingUser(null);
      setUserForm({
        username: emp.fullName.toLowerCase().replace(/[^a-z0-9]+/g, '.'),
        email: emp.email,
        displayName: emp.fullName,
        password: '',
        roleId: roles.find((r) => r.code === 'EMPLOYEE')?.id ?? roles[0]?.id ?? '',
        employeeId: emp.id,
        isActive: true,
      });
      userModal.openModal();
    }
  }, [requestedModal, roles]);

  const handleSaveUser = async () => {
    try {
      if (editingUser) {
        await updateUser({
          id: editingUser.id,
          email: userForm.email.trim(),
          displayName: userForm.displayName.trim(),
          roleId: userForm.roleId,
          employeeId: userForm.employeeId || null,
          isActive: userForm.isActive,
          newPassword: userForm.password.trim() ? userForm.password : null,
        }).unwrap();
      } else {
        await createUser({
          username: userForm.username.trim(),
          email: userForm.email.trim(),
          displayName: userForm.displayName.trim(),
          password: userForm.password,
          roleId: userForm.roleId || roles[0]?.id,
          employeeId: userForm.employeeId || null,
          isActive: userForm.isActive,
        }).unwrap();
      }
      userModal.closeModal();
      dispatch(
        showToast({
          title: editingUser ? 'User Updated' : 'User Created',
          body: `${userForm.displayName.trim() || userForm.username} account saved.`,
          tone: 'success',
        })
      );
    } catch (err) {
      dispatch(
        showToast({
          title: 'User Save Failed',
          body: getApiErrorMessage(err),
          tone: 'danger',
        })
      );
    }
  };

  const handleToggleUserStatus = async (user: UserAccountDto) => {
    try {
      const res = await toggleUserStatus(user.id).unwrap();
      dispatch(
        showToast({
          title: res.isActive ? 'Account Activated' : 'Account Suspended',
          body: `${user.displayName} can ${res.isActive ? 'now' : 'no longer'} sign in.`,
          tone: res.isActive ? 'success' : 'primary',
        })
      );
    } catch (err) {
      dispatch(
        showToast({
          title: 'Status Update Failed',
          body: getApiErrorMessage(err),
          tone: 'danger',
        })
      );
    }
  };

  const handleDeleteUser = async (user: UserAccountDto) => {
    try {
      await deleteUser(user.id).unwrap();
      dispatch(
        showToast({
          title: 'User Removed',
          body: `${user.displayName} has been removed.`,
          tone: 'primary',
        })
      );
    } catch (err) {
      dispatch(
        showToast({
          title: 'Remove Failed',
          body: getApiErrorMessage(err),
          tone: 'danger',
        })
      );
    }
  };

  const userColumns = useMemo<ColDef<UserAccountDto>[]>(
    () => [
      {
        field: 'displayName',
        headerName: 'User',
        minWidth: 210,
        cellRenderer: (p: ICellRendererParams<UserAccountDto>) => {
          if (!p.data) return null;
          const initials = p.data.displayName
            .split(' ')
            .map((s) => s[0])
            .slice(0, 2)
            .join('')
            .toUpperCase();
          return (
            <div className="d-flex align-items-center gap-2 h-100">
              <Avatar
                size="xs"
                src={p.data.avatarUrl ?? undefined}
                alt={p.data.displayName}
                initials={initials || 'U'}
                tone="primary"
              />
              <span className="fw-semibold">{p.data.displayName}</span>
            </div>
          );
        },
      },
      { field: 'username', headerName: 'Username', minWidth: 140 },
      { field: 'email', headerName: 'Email', minWidth: 200 },
      {
        field: 'roleName',
        headerName: 'Role',
        minWidth: 160,
        cellRenderer: (p: ICellRendererParams<UserAccountDto>) =>
          p.value ? (
            <Badge variant="subtle" tone="primary" pill>
              {p.value}
            </Badge>
          ) : null,
      },
      {
        field: 'employeeFullName',
        headerName: 'Linked Staff',
        minWidth: 170,
        valueFormatter: (p) =>
          p.data?.employeeCode ? `${p.data.employeeCode} · ${p.data.employeeFullName}` : 'Unlinked',
      },
      {
        field: 'isActive',
        headerName: 'Status',
        width: 120,
        flex: 0,
        cellRenderer: (p: ICellRendererParams<UserAccountDto, boolean>) => (
          <Badge variant="subtle" tone={p.value ? 'success' : 'danger'} pill dot>
            {p.value ? 'Active' : 'Suspended'}
          </Badge>
        ),
      },
      {
        headerName: 'Access',
        width: 125,
        flex: 0,
        sortable: false,
        filter: false,
        cellRenderer: (p: ICellRendererParams<UserAccountDto>) => {
          if (!p.data) return null;
          const account = p.data;
          return (
            <div className="d-flex align-items-center h-100">
              <Button
                size="xs"
                variant="outline"
                tone={account.isActive ? 'danger' : 'success'}
                onClick={(e) => {
                  e.stopPropagation();
                  void handleToggleUserStatus(account);
                }}
              >
                {account.isActive ? 'Suspend' : 'Activate'}
              </Button>
            </div>
          );
        },
      },
    ],
    []
  );

  const linkedEmp = allEmployees.find((e) => e.id === userForm.employeeId) ?? null;
  const selectedRole = roles.find((r) => r.id === userForm.roleId) ?? null;
  const previewName = userForm.displayName.trim() || linkedEmp?.fullName || 'Workspace User';
  const previewInitials =
    previewName
      .split(/\s+/)
      .map((p) => p[0])
      .slice(0, 2)
      .join('')
      .toUpperCase() || 'WU';

  return (
    <div className="d-flex flex-column gap-4">
      <div className="row g-3">
        <div className="col-12 sm:col-6 xl:col-3">
          <StatCard label="Total Users" value={users.length} tone="primary" />
        </div>
        <div className="col-12 sm:col-6 xl:col-3">
          <StatCard
            label="Active Accounts"
            value={users.filter((u) => u.isActive).length}
            tone="info"
          />
        </div>
        <div className="col-12 sm:col-6 xl:col-3">
          <StatCard
            label="Linked Staff"
            value={users.filter((u) => Boolean(u.employeeId)).length}
            tone="secondary"
          />
        </div>
        <div className="col-12 sm:col-6 xl:col-3">
          <StatCard label="Defined Roles" value={roles.length} tone="primary" />
        </div>
      </div>

      <DataGrid<UserAccountDto>
        title="Workspace User Accounts"
        subtitle="Click any user row to edit role assignment or link an employee record"
        rowData={users}
        columnDefs={userColumns}
        onRowClick={(u) => openEditUserModal(u)}
        pagination
        paginationPageSize={10}
      />

      <Modal
        open={userModal.isOpen}
        onClose={userModal.closeModal}
        size="lg"
        scrollable
        headerTone="primary"
        title={editingUser ? `Edit User · ${editingUser.displayName}` : 'Create User Account'}
        subtitle="Manage login access, linked staff profile, role assignment, and security settings"
        footer={
          <>
            <Button variant="subtle" tone="secondary" onClick={userModal.closeModal}>
              Cancel
            </Button>
            <Button
              loading={creatingUser || updatingUser}
              onClick={() => void handleSaveUser()}
            >
              {editingUser ? 'Save Changes' : 'Create User'}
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
                  src={linkedEmp?.avatarUrl ?? editingUser?.avatarUrl ?? undefined}
                  alt={previewName}
                  initials={previewInitials}
                  tone="primary"
                />
                <div className="min-w-0">
                  <div className="d-flex flex-wrap align-items-center gap-2">
                    <span className="fw-bold">{previewName}</span>
                    {userForm.username && (
                      <span className="small" style={{ color: 'var(--fg-3)' }}>
                        @{userForm.username}
                      </span>
                    )}
                    <Badge
                      variant="subtle"
                      tone={userForm.isActive ? 'success' : 'danger'}
                      pill
                      dot
                    >
                      {userForm.isActive ? 'Active' : 'Suspended'}
                    </Badge>
                  </div>
                  <div className="small text-truncate" style={{ color: 'var(--fg-3)' }}>
                    {linkedEmp
                      ? `${linkedEmp.employeeCode} · ${linkedEmp.role} · ${linkedEmp.departmentName}`
                      : 'Standalone workspace account (not linked to staff directory)'}
                  </div>
                </div>
              </div>
              {selectedRole && (
                <Badge variant="subtle" tone="primary" pill>
                  {selectedRole.name}
                </Badge>
              )}
            </div>
          </Card>

          <div>
            <div
              className="fw-bold text-uppercase mb-2"
              style={{ fontSize: '0.75rem', letterSpacing: '0.07em', color: 'var(--fg-3)' }}
            >
              Staff Directory Link & Identity
            </div>
            <div className="row g-3">
              <div className="col-12 md:col-6">
                <SelectField
                  label="Linked Employee Profile"
                  value={userForm.employeeId}
                  helperText={
                    linkedEmp
                      ? `Synced with ${linkedEmp.employeeCode} (${linkedEmp.isActive ? 'Active' : 'Inactive'})`
                      : 'Select an employee to link this login'
                  }
                  onChange={(e) => {
                    const empId = e.target.value;
                    const matched = allEmployees.find((emp) => emp.id === empId);
                    setUserForm((p) => ({
                      ...p,
                      employeeId: empId,
                      displayName: matched ? matched.fullName : p.displayName,
                      email: matched ? matched.email : p.email,
                      username:
                        !editingUser && matched && !p.username
                          ? matched.fullName.toLowerCase().replace(/[^a-z0-9]+/g, '.')
                          : p.username,
                    }));
                  }}
                  options={[
                    { value: '', label: 'Unlinked / Standalone Account' },
                    ...allEmployees.map((e) => ({
                      value: e.id,
                      label: `${e.employeeCode} · ${e.fullName}${e.isActive ? '' : ' (Inactive)'}`,
                    })),
                  ]}
                />
              </div>
              <div className="col-12 md:col-6">
                <TextField
                  label="Username"
                  placeholder="aarav.mehta"
                  disabled={Boolean(editingUser)}
                  helperText={editingUser ? 'Username is immutable once created' : undefined}
                  value={userForm.username}
                  onChange={(e) =>
                    setUserForm((p) => ({ ...p, username: e.target.value.toLowerCase() }))
                  }
                />
              </div>
              <div className="col-12 md:col-6">
                <TextField
                  label="Display Name"
                  placeholder="Aarav Mehta"
                  value={userForm.displayName}
                  onChange={(e) => setUserForm((p) => ({ ...p, displayName: e.target.value }))}
                />
              </div>
              <div className="col-12 md:col-6">
                <TextField
                  label="Email Address"
                  type="email"
                  placeholder="aarav@oceanslate.io"
                  value={userForm.email}
                  onChange={(e) => setUserForm((p) => ({ ...p, email: e.target.value }))}
                />
              </div>
            </div>
          </div>

          <div className="pt-2" style={{ borderTop: '1px solid var(--border-color)' }}>
            <div
              className="fw-bold text-uppercase mb-2"
              style={{ fontSize: '0.75rem', letterSpacing: '0.07em', color: 'var(--fg-3)' }}
            >
              Role, Permissions & Security
            </div>
            <div className="row g-3 align-items-start">
              <div className="col-12 md:col-6">
                <SelectField
                  label="Assigned Role"
                  value={userForm.roleId}
                  onChange={(e) => setUserForm((p) => ({ ...p, roleId: e.target.value }))}
                  options={roles.map((r) => ({ value: r.id, label: `${r.name} (${r.code})` }))}
                />
              </div>
              <div className="col-12 md:col-6">
                <TextField
                  label={editingUser ? 'Reset Password (Optional)' : 'Initial Password'}
                  type="password"
                  placeholder={
                    editingUser ? 'Leave blank to keep current password' : 'Minimum 8 characters'
                  }
                  value={userForm.password}
                  onChange={(e) => setUserForm((p) => ({ ...p, password: e.target.value }))}
                />
              </div>

              {selectedRole && (
                <div className="col-12">
                  <Card variant="subtle">
                    <div className="small fw-semibold mb-2">
                      Effective Permissions ({selectedRole.permissions.length})
                    </div>
                    <div className="d-flex flex-wrap gap-1">
                      {selectedRole.permissions.map((perm) => {
                        const meta = permissionCatalog.find((p) => p.code === perm);
                        return (
                          <Badge key={perm} variant="subtle" tone="secondary" pill>
                            {meta?.label ?? perm}
                          </Badge>
                        );
                      })}
                    </div>
                  </Card>
                </div>
              )}

              <div className="col-12 d-flex flex-wrap align-items-center justify-content-between gap-3 pt-1">
                <Switch
                  label="Account Active"
                  description="Suspended users cannot access workspace modules"
                  checked={userForm.isActive}
                  onChange={(e) => setUserForm((p) => ({ ...p, isActive: e.target.checked }))}
                />
                {editingUser && (
                  <Button
                    size="sm"
                    variant="outline"
                    tone="danger"
                    onClick={() => {
                      void handleDeleteUser(editingUser);
                      userModal.closeModal();
                    }}
                  >
                    Remove Account
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
}

interface RolesWorkspaceProps {
  roles: RoleDto[];
  permissionCatalog: PermissionDefinitionDto[];
  createTrigger?: number;
}

export function RolesWorkspace({
  roles,
  permissionCatalog,
  createTrigger = 0,
}: RolesWorkspaceProps) {
  const dispatch = useAppDispatch();
  const roleModal = useModal(false);
  const [editingRole, setEditingRole] = useState<RoleDto | null>(null);
  const [roleForm, setRoleForm] = useState({
    name: '',
    code: '',
    description: '',
    permissions: [] as string[],
  });

  const [createRole, { isLoading: creatingRole }] = useCreateRoleMutation();
  const [updateRole, { isLoading: updatingRole }] = useUpdateRoleMutation();
  const [deleteRole] = useDeleteRoleMutation();

  const openCreateRoleModal = () => {
    setEditingRole(null);
    setRoleForm({
      name: '',
      code: '',
      description: '',
      permissions: ['employees.view'],
    });
    roleModal.openModal();
  };

  const openEditRoleModal = (role: RoleDto) => {
    setEditingRole(role);
    setRoleForm({
      name: role.name,
      code: role.code,
      description: role.description ?? '',
      permissions: role.permissions,
    });
    roleModal.openModal();
  };

  const lastTriggerRef = useRef(createTrigger);
  useEffect(() => {
    if (createTrigger > 0 && createTrigger !== lastTriggerRef.current) {
      lastTriggerRef.current = createTrigger;
      openCreateRoleModal();
    }
  }, [createTrigger]);

  const toggleRolePermission = (permCode: string) => {
    setRoleForm((prev) => ({
      ...prev,
      permissions: prev.permissions.includes(permCode)
        ? prev.permissions.filter((p) => p !== permCode)
        : [...prev.permissions, permCode],
    }));
  };

  const handleSaveRole = async () => {
    try {
      if (editingRole) {
        await updateRole({
          id: editingRole.id,
          name: roleForm.name.trim(),
          description: roleForm.description.trim() || null,
          permissions: roleForm.permissions,
        }).unwrap();
      } else {
        await createRole({
          name: roleForm.name.trim(),
          code: roleForm.code.trim(),
          description: roleForm.description.trim() || null,
          permissions: roleForm.permissions,
        }).unwrap();
      }
      roleModal.closeModal();
      dispatch(
        showToast({
          title: editingRole ? 'Role Updated' : 'Role Created',
          body: `${roleForm.name.trim()} permissions saved.`,
          tone: 'success',
        })
      );
    } catch (err) {
      dispatch(
        showToast({
          title: 'Role Save Failed',
          body: getApiErrorMessage(err),
          tone: 'danger',
        })
      );
    }
  };

  const handleDeleteRole = async (role: RoleDto) => {
    try {
      await deleteRole(role.id).unwrap();
      dispatch(
        showToast({
          title: 'Role Deleted',
          body: `${role.name} has been deleted.`,
          tone: 'primary',
        })
      );
    } catch (err) {
      dispatch(
        showToast({
          title: 'Delete Role Failed',
          body: getApiErrorMessage(err),
          tone: 'danger',
        })
      );
    }
  };

  const permissionsByModule = useMemo(() => {
    const groups = new Map<string, typeof permissionCatalog>();
    for (const p of permissionCatalog) {
      const list = groups.get(p.module) ?? [];
      list.push(p);
      groups.set(p.module, list);
    }
    return Array.from(groups.entries());
  }, [permissionCatalog]);

  return (
    <>
      <div className="row g-3">
        {roles.map((role) => (
          <div key={role.id} className="col-12 lg:col-6">
            <Card className="h-100">
              <div className="d-flex flex-column gap-3 h-100">
                <div className="d-flex flex-wrap align-items-start justify-content-between gap-2">
                  <div>
                    <div className="d-flex flex-wrap align-items-center gap-2">
                      <h5 className="fw-bold mb-0">{role.name}</h5>
                      <Badge variant="subtle" tone="secondary" pill>
                        {role.code}
                      </Badge>
                      {role.isSystem && (
                        <Badge variant="subtle" tone="info" pill>
                          System Role
                        </Badge>
                      )}
                    </div>
                    <div className="small mt-1" style={{ color: 'var(--fg-3)' }}>
                      {role.description || 'Custom permission profile'}
                    </div>
                  </div>
                  <Badge variant="subtle" tone="primary" pill>
                    {role.assignedUsers} user{role.assignedUsers === 1 ? '' : 's'}
                  </Badge>
                </div>

                <div className="d-flex flex-wrap gap-1 flex-grow-1 align-content-start">
                  {role.permissions.length === 0 ? (
                    <span className="small" style={{ color: 'var(--fg-3)' }}>
                      No permissions assigned
                    </span>
                  ) : (
                    role.permissions.map((perm) => {
                      const meta = permissionCatalog.find((p) => p.code === perm);
                      return (
                        <Badge key={perm} variant="subtle" tone="secondary" pill>
                          {meta?.label ?? perm}
                        </Badge>
                      );
                    })
                  )}
                </div>

                <div
                  className="d-flex align-items-center justify-content-end gap-2 pt-2"
                  style={{ borderTop: '1px solid var(--border-color)' }}
                >
                  {!role.isSystem && (
                    <Button
                      size="xs"
                      variant="subtle"
                      tone="danger"
                      onClick={() => void handleDeleteRole(role)}
                    >
                      Delete
                    </Button>
                  )}
                  <Button
                    size="xs"
                    variant="outline"
                    tone="primary"
                    onClick={() => openEditRoleModal(role)}
                  >
                    Edit Permissions
                  </Button>
                </div>
              </div>
            </Card>
          </div>
        ))}
      </div>

      <Modal
        open={roleModal.isOpen}
        onClose={roleModal.closeModal}
        size="lg"
        scrollable
        headerTone="primary"
        title={editingRole ? `Edit Role · ${editingRole.name}` : 'Create Custom Role'}
        subtitle="Configure role metadata and select module permissions"
        footer={
          <>
            <Button variant="subtle" tone="secondary" onClick={roleModal.closeModal}>
              Cancel
            </Button>
            <Button
              loading={creatingRole || updatingRole}
              onClick={() => void handleSaveRole()}
            >
              {editingRole ? 'Save Role' : 'Create Role'}
            </Button>
          </>
        }
      >
        <div className="d-flex flex-column gap-4">
          <div className="row g-3">
            <div className="col-12 md:col-6">
              <TextField
                label="Role Name"
                placeholder="Talent Partner"
                value={roleForm.name}
                onChange={(e) => setRoleForm((p) => ({ ...p, name: e.target.value }))}
              />
            </div>
            <div className="col-12 md:col-6">
              <TextField
                label="Role Code"
                placeholder="TALENT_PARTNER"
                disabled={Boolean(editingRole)}
                value={roleForm.code}
                onChange={(e) =>
                  setRoleForm((p) => ({
                    ...p,
                    code: e.target.value.toUpperCase().replace(/\s+/g, '_'),
                  }))
                }
              />
            </div>
            <div className="col-12">
              <TextField
                label="Description"
                placeholder="Manage onboarding, employee records, and leave requests"
                value={roleForm.description}
                onChange={(e) => setRoleForm((p) => ({ ...p, description: e.target.value }))}
              />
            </div>
          </div>

          <div className="d-flex flex-column gap-3">
            <div className="d-flex align-items-center justify-content-between">
              <span className="fw-bold small text-uppercase" style={{ color: 'var(--fg-3)' }}>
                Permissions Matrix
              </span>
              <Badge variant="subtle" tone="primary" pill>
                {roleForm.permissions.length} selected
              </Badge>
            </div>

            {permissionsByModule.map(([moduleName, perms]) => (
              <Card key={moduleName} variant="subtle" title={moduleName}>
                <div className="row g-3">
                  {perms.map((perm) => (
                    <div key={perm.code} className="col-12 md:col-6">
                      <Checkbox
                        label={perm.label}
                        description={perm.description}
                        checked={roleForm.permissions.includes(perm.code)}
                        onChange={() => toggleRolePermission(perm.code)}
                      />
                    </div>
                  ))}
                </div>
              </Card>
            ))}
          </div>
        </div>
      </Modal>
    </>
  );
}

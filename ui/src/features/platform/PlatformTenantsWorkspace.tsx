import { useState } from 'react';
import {
  Button,
  Card,
  Checkbox,
  EmptyState,
  Modal,
  SelectField,
  Spinner,
  StatCard,
  TenantCard,
  TextField,
} from '@oceanslate/ui';
import {
  getApiErrorMessage,
  hrmsApi,
  useGetPlatformTenantsQuery,
  useImpersonateTenantMutation,
  useProvisionTenantMutation,
  useUpdateTenantMutation,
  type PlatformTenantDto,
} from '../../store/hrmsApi';
import { enterImpersonatedSession } from '../../store/authSlice';
import { useAppDispatch } from '../../store/hooks';
import { setInspectedEmployeeId, setSection, showToast } from '../../store/uiSlice';

const AVAILABLE_MODULES = [
  'Core HR',
  'Payroll',
  'Recruitment',
  'Performance',
  'Projects',
  'Attrition Radar',
  'Attendance',
  'Leaves',
];

export function PlatformTenantsWorkspace() {
  const dispatch = useAppDispatch();
  const { data: tenants = [], isLoading } = useGetPlatformTenantsQuery();
  const [provisionTenant, { isLoading: provisioning }] = useProvisionTenantMutation();
  const [updateTenant, { isLoading: updatingPlan }] = useUpdateTenantMutation();
  const [impersonateTenant] = useImpersonateTenantMutation();

  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState({
    name: '',
    slug: '',
    primaryDomain: '',
    planTier: 'Enterprise',
    maxEmployees: '100',
    enabledModules: [...AVAILABLE_MODULES],
    adminFullName: '',
    adminUsername: '',
    adminEmail: '',
    adminPassword: '',
  });

  const [editTarget, setEditTarget] = useState<PlatformTenantDto | null>(null);
  const [editForm, setEditForm] = useState({
    planTier: 'Enterprise',
    maxEmployees: '100',
    enabledModules: [...AVAILABLE_MODULES],
  });

  const activeCount = tenants.filter((t) => t.status === 'Active').length;
  const totalSeats = tenants.reduce((sum, t) => sum + t.maxEmployees, 0);
  const totalEmployees = tenants.reduce((sum, t) => sum + t.activeEmployees, 0);
  const totalUsers = tenants.reduce((sum, t) => sum + t.userCount, 0);

  const handleCreateTenant = async () => {
    try {
      await provisionTenant({
        name: createForm.name,
        slug: createForm.slug,
        primaryDomain: createForm.primaryDomain || null,
        planTier: createForm.planTier,
        maxEmployees: Number(createForm.maxEmployees) || 100,
        enabledModules: createForm.enabledModules,
        adminFullName: createForm.adminFullName,
        adminUsername: createForm.adminUsername,
        adminEmail: createForm.adminEmail,
        adminPassword: createForm.adminPassword,
      }).unwrap();
      setCreateOpen(false);
      setCreateForm({
        name: '',
        slug: '',
        primaryDomain: '',
        planTier: 'Enterprise',
        maxEmployees: '100',
        enabledModules: [...AVAILABLE_MODULES],
        adminFullName: '',
        adminUsername: '',
        adminEmail: '',
        adminPassword: '',
      });
      dispatch(
        showToast({
          title: 'Tenant Provisioned',
          body: 'Initialized isolated company workspace, roles, policies, and Tenant Super Admin.',
          tone: 'success',
        })
      );
    } catch (err) {
      dispatch(
        showToast({
          title: 'Provisioning Failed',
          body: getApiErrorMessage(err),
          tone: 'danger',
        })
      );
    }
  };

  const handleEnterWorkspace = async (tenant: PlatformTenantDto) => {
    try {
      const res = await impersonateTenant(tenant.id).unwrap();
      if (!res.user || !res.accessToken) return;
      dispatch(enterImpersonatedSession({ accessToken: res.accessToken, user: res.user }));
      dispatch(hrmsApi.util.resetApiState());
      dispatch(setInspectedEmployeeId(null));
      dispatch(setSection('overview'));
      dispatch(
        showToast({
          title: `Entered ${tenant.name}`,
          body: `Signed in as ${res.user.displayName} (${res.user.roleName}).`,
          tone: 'primary',
        })
      );
    } catch (err) {
      dispatch(
        showToast({
          title: 'Unable to Enter Workspace',
          body: getApiErrorMessage(err),
          tone: 'danger',
        })
      );
    }
  };

  const handleSavePlan = async () => {
    if (!editTarget) return;
    try {
      await updateTenant({
        id: editTarget.id,
        planTier: editForm.planTier,
        maxEmployees: Number(editForm.maxEmployees) || 100,
        enabledModules: editForm.enabledModules,
      }).unwrap();
      setEditTarget(null);
      dispatch(
        showToast({
          title: 'Subscription Updated',
          body: `Saved plan and module entitlements for ${editTarget.name}.`,
          tone: 'success',
        })
      );
    } catch (err) {
      dispatch(showToast({ title: 'Update Failed', body: getApiErrorMessage(err), tone: 'danger' }));
    }
  };

  return (
    <div className="d-flex flex-column gap-4">
      <div className="row g-3">
        <div className="col-12 sm:col-6 xl:col-3">
          <StatCard label="Registered Tenants" value={tenants.length} helperText={`${activeCount} active companies`} tone="primary" />
        </div>
        <div className="col-12 sm:col-6 xl:col-3">
          <StatCard label="Active Staff Across Tenants" value={totalEmployees} helperText={`${totalSeats} licensed seats`} tone="success" />
        </div>
        <div className="col-12 sm:col-6 xl:col-3">
          <StatCard label="Tenant User Accounts" value={totalUsers} helperText="Scoped organizational logins" tone="info" />
        </div>
        <div className="col-12 sm:col-6 xl:col-3">
          <StatCard
            label="Suspended Tenants"
            value={tenants.filter((t) => t.status !== 'Active').length}
            helperText="Paused access workspaces"
            tone={tenants.some((t) => t.status !== 'Active') ? 'danger' : 'secondary'}
          />
        </div>
      </div>

      <Card
        title="Customer Workspaces & Subscriptions"
        subtitle="Provision isolated company tenants, manage seat plans, or enter a tenant workspace as vendor support."
        header={
          <div className="d-flex justify-content-end">
            <Button size="sm" tone="primary" onClick={() => setCreateOpen(true)}>
              + Provision New Tenant
            </Button>
          </div>
        }
      >
        {isLoading ? (
          <div className="d-flex justify-content-center py-5">
            <Spinner tone="primary" />
          </div>
        ) : tenants.length === 0 ? (
          <EmptyState title="No tenants registered" description="Provision your first customer company to start onboarding." />
        ) : (
          <div className="row g-3">
            {tenants.map((t) => (
              <div key={t.id} className="col-12 lg:col-6">
                <TenantCard
                  name={t.name}
                  slug={t.slug}
                  primaryDomain={t.primaryDomain}
                  planTier={t.planTier}
                  status={t.status}
                  activeEmployees={t.activeEmployees}
                  maxEmployees={t.maxEmployees}
                  userCount={t.userCount}
                  superAdminEmail={t.superAdminEmail}
                  enabledModules={t.enabledModules}
                  onEnterWorkspace={() => void handleEnterWorkspace(t)}
                  onManagePlan={() => {
                    setEditTarget(t);
                    setEditForm({
                      planTier: t.planTier,
                      maxEmployees: String(t.maxEmployees),
                      enabledModules: t.enabledModules,
                    });
                  }}
                  onToggleStatus={() => {
                    const nextStatus = t.status === 'Active' ? 'Suspended' : 'Active';
                    void updateTenant({ id: t.id, status: nextStatus })
                      .unwrap()
                      .then(() =>
                        dispatch(
                          showToast({
                            title: `Tenant ${nextStatus}`,
                            body: `${t.name} is now ${nextStatus}.`,
                            tone: nextStatus === 'Active' ? 'success' : 'danger',
                          })
                        )
                      );
                  }}
                />
              </div>
            ))}
          </div>
        )}
      </Card>

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        size="lg"
        headerTone="primary"
        title="Provision Customer Tenant"
        subtitle="Creates isolated workspace data, default HR policies, roles, and Tenant Super Admin."
        footer={
          <>
            <Button size="sm" variant="subtle" tone="secondary" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button size="sm" tone="primary" loading={provisioning} onClick={() => void handleCreateTenant()}>
              Create Tenant Workspace
            </Button>
          </>
        }
      >
        <div className="row g-3">
          <div className="col-12 md:col-6">
            <TextField
              controlSize="sm"
              label="Company Name"
              placeholder="e.g. Acme Robotics Ltd"
              value={createForm.name}
              onChange={(e) => setCreateForm((p) => ({ ...p, name: e.target.value }))}
            />
          </div>
          <div className="col-12 md:col-3">
            <TextField
              controlSize="sm"
              label="Workspace Slug"
              placeholder="e.g. acme"
              value={createForm.slug}
              onChange={(e) => setCreateForm((p) => ({ ...p, slug: e.target.value }))}
            />
          </div>
          <div className="col-12 md:col-3">
            <TextField
              controlSize="sm"
              label="Email Domain"
              placeholder="e.g. acme.io"
              value={createForm.primaryDomain}
              onChange={(e) => setCreateForm((p) => ({ ...p, primaryDomain: e.target.value }))}
            />
          </div>
          <div className="col-6 md:col-6">
            <SelectField
              controlSize="sm"
              label="Subscription Tier"
              value={createForm.planTier}
              onChange={(e) => setCreateForm((p) => ({ ...p, planTier: e.target.value }))}
              options={[
                { value: 'Starter', label: 'Starter' },
                { value: 'Growth', label: 'Growth' },
                { value: 'Enterprise', label: 'Enterprise' },
              ]}
            />
          </div>
          <div className="col-6 md:col-6">
            <TextField
              controlSize="sm"
              label="Max Licensed Seats"
              type="number"
              value={createForm.maxEmployees}
              onChange={(e) => setCreateForm((p) => ({ ...p, maxEmployees: e.target.value }))}
            />
          </div>

          <div className="col-12 md:col-6">
            <TextField
              controlSize="sm"
              label="Tenant Super Admin Name"
              placeholder="e.g. Sarah Connor"
              value={createForm.adminFullName}
              onChange={(e) => setCreateForm((p) => ({ ...p, adminFullName: e.target.value }))}
            />
          </div>
          <div className="col-12 md:col-6">
            <TextField
              controlSize="sm"
              label="Admin Username"
              placeholder="e.g. sarah.connor"
              value={createForm.adminUsername}
              onChange={(e) => setCreateForm((p) => ({ ...p, adminUsername: e.target.value }))}
            />
          </div>
          <div className="col-12 md:col-6">
            <TextField
              controlSize="sm"
              label="Admin Work Email"
              placeholder="e.g. sarah@acme.io"
              value={createForm.adminEmail}
              onChange={(e) => setCreateForm((p) => ({ ...p, adminEmail: e.target.value }))}
            />
          </div>
          <div className="col-12 md:col-6">
            <TextField
              controlSize="sm"
              label="Initial Password"
              type="password"
              value={createForm.adminPassword}
              onChange={(e) => setCreateForm((p) => ({ ...p, adminPassword: e.target.value }))}
            />
          </div>

          <div className="col-12">
            <div className="small fw-semibold mb-2">Enabled HRMS Modules</div>
            <div className="d-flex flex-wrap gap-3">
              {AVAILABLE_MODULES.map((mod) => (
                <Checkbox
                  key={mod}
                  label={mod}
                  checked={createForm.enabledModules.includes(mod)}
                  onChange={(e) =>
                    setCreateForm((p) => ({
                      ...p,
                      enabledModules: e.target.checked
                        ? [...p.enabledModules, mod]
                        : p.enabledModules.filter((m) => m !== mod),
                    }))
                  }
                />
              ))}
            </div>
          </div>
        </div>
      </Modal>

      <Modal
        open={Boolean(editTarget)}
        onClose={() => setEditTarget(null)}
        size="md"
        headerTone="primary"
        title="Edit Tenant Subscription"
        subtitle={editTarget ? `${editTarget.name} (${editTarget.slug})` : ''}
        footer={
          <>
            <Button size="sm" variant="subtle" tone="secondary" onClick={() => setEditTarget(null)}>
              Cancel
            </Button>
            <Button size="sm" tone="primary" loading={updatingPlan} onClick={() => void handleSavePlan()}>
              Save Changes
            </Button>
          </>
        }
      >
        <div className="row g-3">
          <div className="col-6">
            <SelectField
              controlSize="sm"
              label="Subscription Tier"
              value={editForm.planTier}
              onChange={(e) => setEditForm((p) => ({ ...p, planTier: e.target.value }))}
              options={[
                { value: 'Starter', label: 'Starter' },
                { value: 'Growth', label: 'Growth' },
                { value: 'Enterprise', label: 'Enterprise' },
              ]}
            />
          </div>
          <div className="col-6">
            <TextField
              controlSize="sm"
              label="Max Licensed Seats"
              type="number"
              value={editForm.maxEmployees}
              onChange={(e) => setEditForm((p) => ({ ...p, maxEmployees: e.target.value }))}
            />
          </div>
          <div className="col-12">
            <div className="small fw-semibold mb-2">Enabled HRMS Modules</div>
            <div className="d-flex flex-wrap gap-3">
              {AVAILABLE_MODULES.map((mod) => (
                <Checkbox
                  key={mod}
                  label={mod}
                  checked={editForm.enabledModules.includes(mod)}
                  onChange={(e) =>
                    setEditForm((p) => ({
                      ...p,
                      enabledModules: e.target.checked
                        ? [...p.enabledModules, mod]
                        : p.enabledModules.filter((m) => m !== mod),
                    }))
                  }
                />
              ))}
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
}

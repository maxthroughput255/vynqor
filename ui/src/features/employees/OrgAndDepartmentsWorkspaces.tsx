import { useState } from 'react';
import {
  Avatar,
  Badge,
  Button,
  Card,
  EmptyState,
  EntityAndContractorCard,
  ListView,
  Modal,
  OrgChart,
  SelectField,
  Tabs,
  TextField,
  type OrgNodeData,
} from '@oceanslate/ui';
import {
  getApiErrorMessage,
  useCreateContingentContractorMutation,
  useCreateLegalEntityMutation,
  useGetContingentContractorsQuery,
  useGetLegalEntitiesQuery,
  useUpdateContractorStatusMutation,
  type DepartmentDto,
} from '../../store/hrmsApi';
import { useAppDispatch } from '../../store/hooks';
import { showToast } from '../../store/uiSlice';
import { isoDateOffset } from '../../utils/hrmsHelpers';

interface OrgWorkspaceProps {
  orgTree: OrgNodeData[];
  selectedEmployeeId?: string | null;
  onSelectEmployee: (id: string) => void;
}

export function OrgWorkspace({
  orgTree,
  selectedEmployeeId,
  onSelectEmployee,
}: OrgWorkspaceProps) {
  return (
    <OrgChart
      title="Reporting Tree"
      subtitle="Click any employee node to open Employee 360° Quick View"
      data={orgTree}
      defaultView="chart"
      defaultExpandDepth={3}
      selectedId={selectedEmployeeId ?? undefined}
      onSelectNode={(node) => onSelectEmployee(node.id)}
    />
  );
}

interface DepartmentsWorkspaceProps {
  departments: DepartmentDto[];
  canManageDepartments: boolean;
  onEditDepartment: (dept: DepartmentDto) => void;
}

export function DepartmentsWorkspace({
  departments,
  canManageDepartments,
  onEditDepartment,
}: DepartmentsWorkspaceProps) {
  const dispatch = useAppDispatch();
  const { data: legalEntities = [] } = useGetLegalEntitiesQuery();
  const { data: contractors = [] } = useGetContingentContractorsQuery();
  const [createLegalEntity, { isLoading: creatingEntity }] = useCreateLegalEntityMutation();
  const [createContractor, { isLoading: creatingContractor }] =
    useCreateContingentContractorMutation();
  const [updateContractorStatus] = useUpdateContractorStatusMutation();

  const [entityModalOpen, setEntityModalOpen] = useState(false);
  const [entityForm, setEntityForm] = useState({
    code: '',
    name: '',
    country: 'United States',
    currency: 'USD',
    costCenterCode: 'CC-500',
    taxRegistrationId: '',
  });
  const [contractorModalOpen, setContractorModalOpen] = useState(false);
  const [contractorForm, setContractorForm] = useState({
    contractorCode: '',
    fullName: '',
    agencyName: '',
    email: '',
    specialtyRole: '',
    departmentId: '',
    hourlyOrDailyRate: '135',
    rateUnit: 'Hourly',
    startDate: isoDateOffset(0),
    contractEndDate: isoDateOffset(180),
  });

  const handleSaveEntity = async () => {
    if (!entityForm.code.trim() || !entityForm.name.trim()) return;
    try {
      await createLegalEntity(entityForm).unwrap();
      setEntityModalOpen(false);
      setEntityForm({
        code: '',
        name: '',
        country: 'United States',
        currency: 'USD',
        costCenterCode: 'CC-500',
        taxRegistrationId: '',
      });
      dispatch(
        showToast({
          title: 'Legal Entity Added',
          body: 'Registered subsidiary and cost center structure.',
          tone: 'success',
        })
      );
    } catch (err) {
      dispatch(showToast({ title: 'Save Failed', body: getApiErrorMessage(err), tone: 'danger' }));
    }
  };

  const handleSaveContractor = async () => {
    if (!contractorForm.contractorCode.trim() || !contractorForm.fullName.trim()) return;
    try {
      await createContractor({
        ...contractorForm,
        departmentId: contractorForm.departmentId || departments[0]?.id,
        hourlyOrDailyRate: Number(contractorForm.hourlyOrDailyRate) || 120,
      }).unwrap();
      setContractorModalOpen(false);
      setContractorForm({
        contractorCode: '',
        fullName: '',
        agencyName: '',
        email: '',
        specialtyRole: '',
        departmentId: '',
        hourlyOrDailyRate: '135',
        rateUnit: 'Hourly',
        startDate: isoDateOffset(0),
        contractEndDate: isoDateOffset(180),
      });
      dispatch(
        showToast({
          title: 'Contractor Onboarded',
          body: 'Added contingent engagement to vendor roster.',
          tone: 'success',
        })
      );
    } catch (err) {
      dispatch(showToast({ title: 'Onboarding Failed', body: getApiErrorMessage(err), tone: 'danger' }));
    }
  };

  return (
    <Card>
      <Tabs
        variant="underline"
        items={[
          {
            id: 'departments',
            label: `Departments (${departments.length})`,
            content: (
              <div className="pt-3">
                <ListView
                  title="Organization Departments"
                  searchable
                  searchPlaceholder="Search departments..."
                  items={departments.map((dept) => ({
                    id: dept.id,
                    title: (
                      <span className="d-inline-flex align-items-center gap-2">
                        <span>{dept.name}</span>
                        <Badge variant="subtle" tone="primary" pill>
                          {dept.code}
                        </Badge>
                      </span>
                    ),
                    subtitle: dept.description || 'No description provided',
                    searchText: `${dept.name} ${dept.code} ${dept.description ?? ''}`,
                    leading: <Avatar size="sm" initials={dept.code.slice(0, 2)} tone="secondary" />,
                    trailing: (
                      <div className="d-flex align-items-center gap-2">
                        <Badge variant="subtle" tone="info" pill>
                          {dept.activeEmployees} active
                        </Badge>
                        {canManageDepartments && (
                          <Button
                            size="xs"
                            variant="outline"
                            tone="secondary"
                            onClick={() => onEditDepartment(dept)}
                          >
                            Edit
                          </Button>
                        )}
                      </div>
                    ),
                  }))}
                />
              </div>
            ),
          },
          {
            id: 'legal-entities',
            label: `Legal Entities & Cost Centers (${legalEntities.length})`,
            content: (
              <div className="d-flex flex-column gap-3 pt-3">
                <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
                  <div className="small" style={{ color: 'var(--fg-2)' }}>
                    Manage regional employing legal entities, payroll currencies, and cost center mappings.
                  </div>
                  {canManageDepartments && (
                    <Button size="sm" tone="primary" onClick={() => setEntityModalOpen(true)}>
                      + Add Legal Entity
                    </Button>
                  )}
                </div>
                {legalEntities.length === 0 ? (
                  <EmptyState title="No legal entities configured" description="Register subsidiaries and regional cost centers." />
                ) : (
                  <div className="row g-3">
                    {legalEntities.map((ent) => (
                      <div key={ent.id} className="col-12 md:col-6 xl:col-4">
                        <EntityAndContractorCard
                          kind="LegalEntity"
                          title={ent.name}
                          code={ent.code}
                          subtitle={`${ent.country} · ${ent.currency}`}
                          status={ent.isActive ? 'Active' : 'Inactive'}
                          badgeLabel="Legal Entity"
                          effectiveDateOrTerm={`Tax ID: ${ent.taxRegistrationId || 'Not specified'}`}
                          metricLabel={ent.costCenterCode}
                          details={`Default currency ${ent.currency} mapped to finance cost center ${ent.costCenterCode}.`}
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ),
          },
          {
            id: 'contractors',
            label: `Contingent Contractors (${contractors.length})`,
            content: (
              <div className="d-flex flex-column gap-3 pt-3">
                <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
                  <div className="small" style={{ color: 'var(--fg-2)' }}>
                    Monitor external specialists, vendor agencies, billing rates, and upcoming contract renewals.
                  </div>
                  {canManageDepartments && (
                    <Button
                      size="sm"
                      tone="primary"
                      onClick={() => {
                        setContractorForm((p) => ({ ...p, departmentId: p.departmentId || departments[0]?.id || '' }));
                        setContractorModalOpen(true);
                      }}
                    >
                      + Onboard Contractor
                    </Button>
                  )}
                </div>
                {contractors.length === 0 ? (
                  <EmptyState title="No active contractors" description="Track agency specialists and contract expiry checkpoints here." />
                ) : (
                  <div className="row g-3">
                    {contractors.map((c) => (
                      <div key={c.id} className="col-12 md:col-6 xl:col-4">
                        <EntityAndContractorCard
                          kind="Contractor"
                          title={c.fullName}
                          code={c.contractorCode}
                          subtitle={`${c.specialtyRole} · ${c.agencyName}`}
                          status={c.status}
                          badgeLabel="Contractor"
                          effectiveDateOrTerm={`${c.startDate} -> ${c.contractEndDate}`}
                          metricLabel={`$${c.hourlyOrDailyRate.toLocaleString()} / ${c.rateUnit}`}
                          details={`${c.departmentName} · Contact: ${c.email}`}
                          primaryActionLabel={canManageDepartments && c.status !== 'Completed' ? 'Extend 90 Days' : undefined}
                          onPrimaryAction={
                            canManageDepartments && c.status !== 'Completed'
                              ? () => {
                                  void updateContractorStatus({ id: c.id, extendDays: 90 })
                                    .unwrap()
                                    .then(() =>
                                      dispatch(
                                        showToast({
                                          title: 'Contract Extended',
                                          body: `Extended ${c.fullName} by 90 days.`,
                                          tone: 'success',
                                        })
                                      )
                                    );
                                }
                              : undefined
                          }
                          secondaryActionLabel={canManageDepartments && c.status !== 'Completed' ? 'End Contract' : undefined}
                          onSecondaryAction={
                            canManageDepartments && c.status !== 'Completed'
                              ? () => void updateContractorStatus({ id: c.id, status: 'Completed' }).unwrap()
                              : undefined
                          }
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ),
          },
        ]}
      />

      <Modal
        open={entityModalOpen}
        onClose={() => setEntityModalOpen(false)}
        size="md"
        headerTone="primary"
        title="Register Legal Entity & Cost Center"
        footer={
          <>
            <Button size="sm" variant="subtle" tone="secondary" onClick={() => setEntityModalOpen(false)}>
              Cancel
            </Button>
            <Button size="sm" tone="primary" loading={creatingEntity} onClick={() => void handleSaveEntity()}>
              Save Entity
            </Button>
          </>
        }
      >
        <div className="row g-3">
          <div className="col-12 md:col-4">
            <TextField
              controlSize="sm"
              label="Entity Code"
              placeholder="e.g. ENT-DE"
              value={entityForm.code}
              onChange={(e) => setEntityForm((p) => ({ ...p, code: e.target.value }))}
            />
          </div>
          <div className="col-12 md:col-8">
            <TextField
              controlSize="sm"
              label="Legal Registered Name"
              placeholder="e.g. OceanSlate GmbH"
              value={entityForm.name}
              onChange={(e) => setEntityForm((p) => ({ ...p, name: e.target.value }))}
            />
          </div>
          <div className="col-12 md:col-4">
            <TextField
              controlSize="sm"
              label="Country"
              value={entityForm.country}
              onChange={(e) => setEntityForm((p) => ({ ...p, country: e.target.value }))}
            />
          </div>
          <div className="col-6 md:col-4">
            <TextField
              controlSize="sm"
              label="Currency"
              value={entityForm.currency}
              onChange={(e) => setEntityForm((p) => ({ ...p, currency: e.target.value }))}
            />
          </div>
          <div className="col-6 md:col-4">
            <TextField
              controlSize="sm"
              label="Cost Center"
              value={entityForm.costCenterCode}
              onChange={(e) => setEntityForm((p) => ({ ...p, costCenterCode: e.target.value }))}
            />
          </div>
          <div className="col-12">
            <TextField
              controlSize="sm"
              label="Tax / Employer Registration ID"
              value={entityForm.taxRegistrationId}
              onChange={(e) => setEntityForm((p) => ({ ...p, taxRegistrationId: e.target.value }))}
            />
          </div>
        </div>
      </Modal>

      <Modal
        open={contractorModalOpen}
        onClose={() => setContractorModalOpen(false)}
        size="md"
        headerTone="primary"
        title="Onboard Contingent Contractor"
        footer={
          <>
            <Button size="sm" variant="subtle" tone="secondary" onClick={() => setContractorModalOpen(false)}>
              Cancel
            </Button>
            <Button size="sm" tone="primary" loading={creatingContractor} onClick={() => void handleSaveContractor()}>
              Save Contractor
            </Button>
          </>
        }
      >
        <div className="row g-3">
          <div className="col-12 md:col-4">
            <TextField
              controlSize="sm"
              label="Contractor ID"
              placeholder="e.g. CTR-305"
              value={contractorForm.contractorCode}
              onChange={(e) => setContractorForm((p) => ({ ...p, contractorCode: e.target.value }))}
            />
          </div>
          <div className="col-12 md:col-8">
            <TextField
              controlSize="sm"
              label="Full Name"
              value={contractorForm.fullName}
              onChange={(e) => setContractorForm((p) => ({ ...p, fullName: e.target.value }))}
            />
          </div>
          <div className="col-12 md:col-6">
            <TextField
              controlSize="sm"
              label="Vendor / Agency"
              value={contractorForm.agencyName}
              onChange={(e) => setContractorForm((p) => ({ ...p, agencyName: e.target.value }))}
            />
          </div>
          <div className="col-12 md:col-6">
            <TextField
              controlSize="sm"
              label="Email"
              value={contractorForm.email}
              onChange={(e) => setContractorForm((p) => ({ ...p, email: e.target.value }))}
            />
          </div>
          <div className="col-12 md:col-6">
            <TextField
              controlSize="sm"
              label="Specialty Role"
              value={contractorForm.specialtyRole}
              onChange={(e) => setContractorForm((p) => ({ ...p, specialtyRole: e.target.value }))}
            />
          </div>
          <div className="col-12 md:col-6">
            <SelectField
              controlSize="sm"
              label="Department"
              value={contractorForm.departmentId}
              onChange={(e) => setContractorForm((p) => ({ ...p, departmentId: e.target.value }))}
              options={departments.map((d) => ({ value: d.id, label: d.name }))}
            />
          </div>
          <div className="col-6 md:col-3">
            <TextField
              controlSize="sm"
              label="Rate (USD)"
              type="number"
              value={contractorForm.hourlyOrDailyRate}
              onChange={(e) => setContractorForm((p) => ({ ...p, hourlyOrDailyRate: e.target.value }))}
            />
          </div>
          <div className="col-6 md:col-3">
            <SelectField
              controlSize="sm"
              label="Billing Unit"
              value={contractorForm.rateUnit}
              onChange={(e) => setContractorForm((p) => ({ ...p, rateUnit: e.target.value }))}
              options={[
                { value: 'Hourly', label: 'Hourly' },
                { value: 'Daily', label: 'Daily' },
                { value: 'Monthly', label: 'Monthly' },
              ]}
            />
          </div>
          <div className="col-6 md:col-3">
            <TextField
              controlSize="sm"
              label="Start Date"
              type="date"
              value={contractorForm.startDate}
              onChange={(e) => setContractorForm((p) => ({ ...p, startDate: e.target.value }))}
            />
          </div>
          <div className="col-6 md:col-3">
            <TextField
              controlSize="sm"
              label="End Date"
              type="date"
              value={contractorForm.contractEndDate}
              onChange={(e) => setContractorForm((p) => ({ ...p, contractEndDate: e.target.value }))}
            />
          </div>
        </div>
      </Modal>
    </Card>
  );
}

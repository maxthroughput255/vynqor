import { useMemo, useState } from 'react';
import {
  AssetCard,
  Button,
  EmptyState,
  FilterBar,
  Modal,
  SelectField,
  StatCard,
  TextField,
} from '@oceanslate/ui';
import {
  getApiErrorMessage,
  useAssignAssetMutation,
  useCreateAssetMutation,
  useGetAssetsQuery,
  useReturnAssetMutation,
  useUpdateAssetStatusMutation,
  type EmployeeDto,
} from '../../store/hrmsApi';
import { useAppDispatch } from '../../store/hooks';
import { showToast } from '../../store/uiSlice';

interface AssetsWorkspaceProps {
  employees: EmployeeDto[];
  canManageAssets: boolean;
}

export function AssetsWorkspace({
  employees,
  canManageAssets,
}: AssetsWorkspaceProps) {
  const dispatch = useAppDispatch();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All');

  const [createOpen, setCreateOpen] = useState(false);
  const [assignAssetId, setAssignAssetId] = useState<string | null>(null);
  const [assignEmpId, setAssignEmpId] = useState(employees[0]?.id ?? '');
  const [assetForm, setAssetForm] = useState({
    assetTag: '',
    name: '',
    category: 'Laptop',
    serialNumber: '',
    purchaseDate: new Date().toISOString().slice(0, 10),
    warrantyExpiryDate: '',
    notes: '',
  });

  const { data: assets = [], isLoading } = useGetAssetsQuery();
  const [createAsset, { isLoading: creating }] = useCreateAssetMutation();
  const [assignAsset, { isLoading: assigning }] = useAssignAssetMutation();
  const [returnAsset] = useReturnAssetMutation();
  const [updateStatus] = useUpdateAssetStatusMutation();

  const filteredAssets = useMemo(() => {
    const q = search.trim().toLowerCase();
    return assets.filter((a) => {
      if (statusFilter !== 'All' && a.status !== statusFilter) return false;
      if (categoryFilter !== 'All' && a.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        a.assetTag.toLowerCase().includes(q) ||
        a.name.toLowerCase().includes(q) ||
        a.serialNumber.toLowerCase().includes(q) ||
        (a.assignedToName ?? '').toLowerCase().includes(q)
      );
    });
  }, [assets, statusFilter, categoryFilter, search]);

  const availableCount = assets.filter((a) => a.status === 'Available').length;
  const assignedCount = assets.filter((a) => a.status === 'Assigned').length;
  const maintenanceCount = assets.filter((a) => a.status === 'Maintenance').length;

  const handleCreateAsset = async () => {
    try {
      await createAsset({
        assetTag: assetForm.assetTag,
        name: assetForm.name,
        category: assetForm.category,
        serialNumber: assetForm.serialNumber,
        purchaseDate: assetForm.purchaseDate,
        warrantyExpiryDate: assetForm.warrantyExpiryDate || undefined,
        notes: assetForm.notes || undefined,
      }).unwrap();
      setCreateOpen(false);
      setAssetForm({
        assetTag: '',
        name: '',
        category: 'Laptop',
        serialNumber: '',
        purchaseDate: new Date().toISOString().slice(0, 10),
        warrantyExpiryDate: '',
        notes: '',
      });
      dispatch(
        showToast({
          title: 'Equipment Registered',
          body: 'New company asset added to inventory.',
          tone: 'success',
        })
      );
    } catch (err) {
      dispatch(
        showToast({
          title: 'Registration Failed',
          body: getApiErrorMessage(err, 'Unable to register equipment.'),
          tone: 'danger',
        })
      );
    }
  };

  const handleAssign = async () => {
    const targetEmp = assignEmpId || employees[0]?.id;
    if (!assignAssetId || !targetEmp) return;
    try {
      await assignAsset({ id: assignAssetId, employeeId: targetEmp }).unwrap();
      setAssignAssetId(null);
      dispatch(
        showToast({
          title: 'Asset Assigned',
          body: 'Equipment custody updated.',
          tone: 'success',
        })
      );
    } catch (err) {
      dispatch(
        showToast({
          title: 'Assignment Failed',
          body: getApiErrorMessage(err, 'Unable to assign equipment.'),
          tone: 'danger',
        })
      );
    }
  };

  return (
    <div className="d-flex flex-column gap-4">
      <div className="row g-3">
        <div className="col-12 md:col-6 lg:col-3">
          <StatCard label="Total Devices" value={assets.length} helperText="Tracked hardware" tone="primary" />
        </div>
        <div className="col-12 md:col-6 lg:col-3">
          <StatCard label="Assigned" value={assignedCount} helperText="In staff custody" tone="secondary" />
        </div>
        <div className="col-12 md:col-6 lg:col-3">
          <StatCard label="Available Stock" value={availableCount} helperText="Ready to issue" tone="success" />
        </div>
        <div className="col-12 md:col-6 lg:col-3">
          <StatCard
            label="In Maintenance"
            value={maintenanceCount}
            helperText="Repair or inspection"
            tone={maintenanceCount > 0 ? 'warning' : 'success'}
          />
        </div>
      </div>

      <FilterBar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search asset tag, hardware model, serial, or custodian..."
        filters={[
          {
            id: 'asset-status',
            label: 'Status',
            value: statusFilter,
            onChange: setStatusFilter,
            options: [
              { value: 'All', label: 'All Statuses' },
              { value: 'Available', label: 'Available' },
              { value: 'Assigned', label: 'Assigned' },
              { value: 'Maintenance', label: 'Maintenance' },
              { value: 'Retired', label: 'Retired' },
            ],
          },
          {
            id: 'asset-category',
            label: 'Category',
            value: categoryFilter,
            onChange: setCategoryFilter,
            options: [
              { value: 'All', label: 'All Categories' },
              { value: 'Laptop', label: 'Laptop' },
              { value: 'Monitor', label: 'Monitor' },
              { value: 'AccessBadge', label: 'Access Badge' },
              { value: 'Phone', label: 'Phone' },
              { value: 'License', label: 'Software License' },
            ],
          },
        ]}
        actions={
          canManageAssets ? (
            <Button size="sm" variant="solid" tone="primary" onClick={() => setCreateOpen(true)}>
              + Register Asset
            </Button>
          ) : undefined
        }
      />

      {!isLoading && filteredAssets.length === 0 ? (
        <EmptyState
          title="No equipment matches this view"
          description="Adjust your filters or register a new hardware asset."
        />
      ) : (
        <div className="row g-3">
          {filteredAssets.map((asset) => (
            <div key={asset.id} className="col-12 md:col-6 lg:col-4">
              <AssetCard
                assetTag={asset.assetTag}
                name={asset.name}
                category={asset.category}
                serialNumber={asset.serialNumber}
                status={asset.status}
                assignedToName={asset.assignedToName}
                assignedToCode={asset.assignedToCode}
                warrantyExpiryDate={asset.warrantyExpiryDate?.slice(0, 10)}
                notes={asset.notes}
                onAssign={
                  canManageAssets
                    ? () => {
                        setAssignAssetId(asset.id);
                        setAssignEmpId(employees[0]?.id ?? '');
                      }
                    : undefined
                }
                onReturn={
                  canManageAssets
                    ? () => void returnAsset({ id: asset.id, needsMaintenance: false })
                    : undefined
                }
                onMarkMaintenance={
                  canManageAssets
                    ? () => void updateStatus({ id: asset.id, status: 'Maintenance' })
                    : undefined
                }
                onReactivate={
                  canManageAssets
                    ? () => void updateStatus({ id: asset.id, status: 'Available' })
                    : undefined
                }
              />
            </div>
          ))}
        </div>
      )}

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        size="md"
        headerTone="primary"
        title="Register Hardware Asset"
        footer={
          <>
            <Button size="sm" variant="subtle" tone="secondary" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button size="sm" loading={creating} onClick={() => void handleCreateAsset()}>
              Save Asset
            </Button>
          </>
        }
      >
        <div className="d-flex flex-column gap-3">
          <div className="row g-2">
            <div className="col-12 sm:col-6">
              <TextField
                controlSize="sm"
                label="Asset Tag"
                placeholder="e.g. AST-1005"
                value={assetForm.assetTag}
                onChange={(e) => setAssetForm((p) => ({ ...p, assetTag: e.target.value }))}
              />
            </div>
            <div className="col-12 sm:col-6">
              <SelectField
                controlSize="sm"
                label="Category"
                value={assetForm.category}
                onChange={(e) => setAssetForm((p) => ({ ...p, category: e.target.value }))}
                options={[
                  { value: 'Laptop', label: 'Laptop' },
                  { value: 'Monitor', label: 'Monitor' },
                  { value: 'AccessBadge', label: 'Access Badge' },
                  { value: 'Phone', label: 'Phone' },
                  { value: 'License', label: 'Software License' },
                ]}
              />
            </div>
          </div>
          <TextField
            controlSize="sm"
            label="Equipment Model / Name"
            placeholder="e.g. MacBook Pro 14 M3"
            value={assetForm.name}
            onChange={(e) => setAssetForm((p) => ({ ...p, name: e.target.value }))}
          />
          <TextField
            controlSize="sm"
            label="Serial Number"
            value={assetForm.serialNumber}
            onChange={(e) => setAssetForm((p) => ({ ...p, serialNumber: e.target.value }))}
          />
          <div className="row g-2">
            <div className="col-12 sm:col-6">
              <TextField
                controlSize="sm"
                type="date"
                label="Purchase Date"
                value={assetForm.purchaseDate}
                onChange={(e) => setAssetForm((p) => ({ ...p, purchaseDate: e.target.value }))}
              />
            </div>
            <div className="col-12 sm:col-6">
              <TextField
                controlSize="sm"
                type="date"
                label="Warranty Expiry (Optional)"
                value={assetForm.warrantyExpiryDate}
                onChange={(e) => setAssetForm((p) => ({ ...p, warrantyExpiryDate: e.target.value }))}
              />
            </div>
          </div>
          <TextField
            controlSize="sm"
            label="Notes (Optional)"
            value={assetForm.notes}
            onChange={(e) => setAssetForm((p) => ({ ...p, notes: e.target.value }))}
          />
        </div>
      </Modal>

      <Modal
        open={Boolean(assignAssetId)}
        onClose={() => setAssignAssetId(null)}
        size="sm"
        headerTone="primary"
        title="Assign Equipment to Employee"
        footer={
          <>
            <Button size="sm" variant="subtle" tone="secondary" onClick={() => setAssignAssetId(null)}>
              Cancel
            </Button>
            <Button size="sm" loading={assigning} onClick={() => void handleAssign()}>
              Confirm Assignment
            </Button>
          </>
        }
      >
        <SelectField
          controlSize="sm"
          label="Recipient Employee"
          value={assignEmpId || employees[0]?.id || ''}
          onChange={(e) => setAssignEmpId(e.target.value)}
          options={employees.map((e) => ({ value: e.id, label: `${e.fullName} (${e.employeeCode})` }))}
        />
      </Modal>
    </div>
  );
}

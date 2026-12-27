import { useEffect, useMemo, useRef, useState } from 'react';
import type { ColDef, ICellRendererParams } from 'ag-grid-community';
import {
  Badge,
  Button,
  Card,
  DataGrid,
  EmptyState,
  FileDropzone,
  FilterBar,
  Modal,
  SelectField,
  SocialAndWikiCard,
  Spinner,
  StatCard,
  Tabs,
  TextField,
  type FilterChipItem,
  type ThemeTone,
} from '@oceanslate/ui';
import {
  getApiErrorMessage,
  useCreateDocumentESignPacketMutation,
  useGetDocumentESignPacketsQuery,
  useSignDocumentPacketMutation,
  useUploadVaultDocumentMutation,
  type EmployeeDocumentDto,
  type EmployeeDocumentVaultItemDto,
  type EmployeeDto,
} from '../../store/hrmsApi';
import { useAppDispatch } from '../../store/hooks';
import { showToast } from '../../store/uiSlice';
import { isoDateOffset } from '../../utils/hrmsHelpers';

interface DocumentsWorkspaceProps {
  documentVaultItems: EmployeeDocumentVaultItemDto[];
  loadingVault: boolean;
  employees: EmployeeDto[];
  allEmployees: EmployeeDto[];
  currentEmployeeId?: string | null;
  canManageEmployees: boolean;
  canManageTeam: boolean;
  teamEmployeeSet: Set<string>;
  onPreviewDocument: (doc: EmployeeDocumentDto, employeeName?: string) => void;
  onDownloadDocument: (employeeId: string, documentId: string, fileName: string) => void;
  onVerifyDocument: (doc: EmployeeDocumentDto) => void;
  onDeleteDocument: (doc: EmployeeDocumentDto) => void;
  uploadTrigger?: number;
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

export function DocumentsWorkspace({
  documentVaultItems,
  loadingVault,
  employees,
  allEmployees,
  currentEmployeeId,
  canManageEmployees,
  canManageTeam,
  teamEmployeeSet,
  onPreviewDocument,
  onDownloadDocument,
  onVerifyDocument,
  onDeleteDocument,
  uploadTrigger = 0,
}: DocumentsWorkspaceProps) {
  const dispatch = useAppDispatch();
  const [vaultUploadOpen, setVaultUploadOpen] = useState(false);
  const [vaultUploadForm, setVaultUploadForm] = useState({
    employeeId: '',
    title: '',
    category: 'Offer Letter',
    expiresOn: '',
    notes: '',
  });
  const [vaultUploadFile, setVaultUploadFile] = useState<File | null>(null);

  const [vaultSearch, setVaultSearch] = useState('');
  const [vaultCategoryFilter, setVaultCategoryFilter] = useState('All');
  const [vaultStatusFilter, setVaultStatusFilter] = useState('All');
  const [vaultExpiryFilter, setVaultExpiryFilter] = useState('All');
  const [vaultEmployeeFilter, setVaultEmployeeFilter] = useState('All');

  const [uploadVaultDocument, { isLoading: uploadingVaultDoc }] = useUploadVaultDocumentMutation();
  const { data: eSignPackets = [] } = useGetDocumentESignPacketsQuery();
  const [createESignPacket, { isLoading: creatingPacket }] = useCreateDocumentESignPacketMutation();
  const [signDocumentPacket] = useSignDocumentPacketMutation();

  const [eSignModalOpen, setESignModalOpen] = useState(false);
  const [eSignForm, setESignForm] = useState({
    employeeId: '',
    title: '',
    documentCategory: 'Policy Agreement',
    notes: '',
  });

  const handleCreateESignPacket = async () => {
    const empId = eSignForm.employeeId || allEmployees[0]?.id;
    if (!empId || !eSignForm.title.trim()) return;
    try {
      await createESignPacket({
        employeeId: empId,
        title: eSignForm.title.trim(),
        documentCategory: eSignForm.documentCategory,
        notes: eSignForm.notes.trim() || undefined,
      }).unwrap();
      setESignModalOpen(false);
      setESignForm({ employeeId: '', title: '', documentCategory: 'Policy Agreement', notes: '' });
      dispatch(showToast({ title: 'Signature Requested', body: 'E-Sign packet dispatched to employee.', tone: 'success' }));
    } catch (err) {
      dispatch(showToast({ title: 'Request Failed', body: getApiErrorMessage(err), tone: 'danger' }));
    }
  };

  const openVaultUploadModal = () => {
    setVaultUploadForm({
      employeeId: canManageEmployees
        ? (employees[0]?.id ?? currentEmployeeId ?? '')
        : (currentEmployeeId ?? ''),
      title: '',
      category: 'Offer Letter',
      expiresOn: '',
      notes: '',
    });
    setVaultUploadFile(null);
    setVaultUploadOpen(true);
  };

  const lastUploadTriggerRef = useRef(uploadTrigger);
  useEffect(() => {
    if (uploadTrigger > 0 && uploadTrigger !== lastUploadTriggerRef.current) {
      lastUploadTriggerRef.current = uploadTrigger;
      openVaultUploadModal();
    }
  }, [uploadTrigger]);

  const handleSubmitVaultUpload = async () => {
    if (!vaultUploadFile) return;
    const targetEmployeeId = canManageEmployees
      ? vaultUploadForm.employeeId
      : (currentEmployeeId ?? '');
    if (!targetEmployeeId) {
      dispatch(
        showToast({
          title: 'Employee Required',
          body: 'Select an employee profile for this document.',
          tone: 'danger',
        })
      );
      return;
    }

    try {
      await uploadVaultDocument({
        employeeId: targetEmployeeId,
        title: vaultUploadForm.title.trim() || vaultUploadFile.name.replace(/\.[^.]+$/, ''),
        category: vaultUploadForm.category,
        expiresOn: vaultUploadForm.expiresOn || undefined,
        notes: vaultUploadForm.notes.trim() || undefined,
        file: vaultUploadFile,
      }).unwrap();
      setVaultUploadOpen(false);
      setVaultUploadFile(null);
      dispatch(
        showToast({
          title: 'Document Stored',
          body: `'${vaultUploadFile.name}' uploaded and queued for review.`,
          tone: 'success',
        })
      );
    } catch (err) {
      dispatch(showToast({ title: 'Upload Failed', body: getApiErrorMessage(err), tone: 'danger' }));
    }
  };

  const vaultStats = useMemo(() => {
    const todayIso = isoDateOffset(0);
    const soonIso = isoDateOffset(30);
    let verified = 0;
    let pending = 0;
    let expiringOrExpired = 0;
    let totalBytes = 0;

    for (const item of documentVaultItems) {
      totalBytes += item.sizeBytes;
      if (item.status === 'Verified') verified += 1;
      else if (item.status === 'Pending') pending += 1;
      if (item.expiresOn) {
        const expDate = item.expiresOn.slice(0, 10);
        if (expDate <= soonIso) {
          expiringOrExpired += 1;
        }
      }
    }

    const sizeLabel =
      totalBytes < 1024 * 1024
        ? `${Math.max(1, Math.round(totalBytes / 1024))} KB stored`
        : `${(totalBytes / (1024 * 1024)).toFixed(1)} MB stored`;

    return {
      total: documentVaultItems.length,
      verified,
      pending,
      expiringOrExpired,
      sizeLabel,
      todayIso,
      soonIso,
    };
  }, [documentVaultItems]);

  const filteredVaultDocuments = useMemo(() => {
    const term = vaultSearch.trim().toLowerCase();
    return documentVaultItems.filter((doc) => {
      if (vaultCategoryFilter !== 'All' && doc.category !== vaultCategoryFilter) return false;
      if (vaultStatusFilter !== 'All' && doc.status !== vaultStatusFilter) return false;
      if (vaultEmployeeFilter !== 'All' && doc.employeeId !== vaultEmployeeFilter) return false;

      if (vaultExpiryFilter === 'expired') {
        if (!doc.expiresOn || doc.expiresOn.slice(0, 10) >= vaultStats.todayIso) return false;
      } else if (vaultExpiryFilter === 'expiring') {
        if (
          !doc.expiresOn ||
          doc.expiresOn.slice(0, 10) < vaultStats.todayIso ||
          doc.expiresOn.slice(0, 10) > vaultStats.soonIso
        ) {
          return false;
        }
      }

      if (!term) return true;
      return (
        doc.title.toLowerCase().includes(term) ||
        doc.fileName.toLowerCase().includes(term) ||
        doc.employeeFullName.toLowerCase().includes(term) ||
        doc.employeeCode.toLowerCase().includes(term) ||
        doc.departmentName.toLowerCase().includes(term)
      );
    });
  }, [
    documentVaultItems,
    vaultSearch,
    vaultCategoryFilter,
    vaultStatusFilter,
    vaultEmployeeFilter,
    vaultExpiryFilter,
    vaultStats.todayIso,
    vaultStats.soonIso,
  ]);

  const vaultActiveChips = useMemo<FilterChipItem[]>(() => {
    const chips: FilterChipItem[] = [];
    if (vaultCategoryFilter !== 'All') {
      chips.push({ key: 'category', label: 'Category', value: vaultCategoryFilter });
    }
    if (vaultStatusFilter !== 'All') {
      chips.push({ key: 'status', label: 'Status', value: vaultStatusFilter });
    }
    if (vaultExpiryFilter !== 'All') {
      chips.push({
        key: 'expiry',
        label: 'Compliance',
        value: vaultExpiryFilter === 'expired' ? 'Expired' : 'Expiring in 30d',
      });
    }
    if (vaultEmployeeFilter !== 'All') {
      const emp = employees.find((e) => e.id === vaultEmployeeFilter);
      chips.push({ key: 'employee', label: 'Employee', value: emp?.fullName ?? 'Selected' });
    }
    return chips;
  }, [vaultCategoryFilter, vaultStatusFilter, vaultExpiryFilter, vaultEmployeeFilter, employees]);

  const documentVaultColumns = useMemo<ColDef<EmployeeDocumentVaultItemDto>[]>(
    () => [
      {
        field: 'title',
        headerName: 'Document',
        minWidth: 230,
        cellRenderer: (p: ICellRendererParams<EmployeeDocumentVaultItemDto>) => {
          if (!p.data) return null;
          return (
            <div className="d-flex flex-column justify-content-center h-100 lh-sm py-1">
              <span className="fw-semibold text-truncate">{p.data.title}</span>
              <span className="small text-truncate" style={{ color: 'var(--fg-3)' }}>
                {p.data.fileName}
              </span>
            </div>
          );
        },
      },
      {
        field: 'category',
        headerName: 'Category',
        minWidth: 165,
        cellRenderer: (p: ICellRendererParams<EmployeeDocumentVaultItemDto>) =>
          p.data ? (
            <div className="d-flex align-items-center h-100">
              <Badge variant="subtle" tone="primary" pill>
                {p.data.category}
              </Badge>
            </div>
          ) : null,
      },
      ...(canManageEmployees
        ? [
            {
              field: 'employeeFullName',
              headerName: 'Employee',
              minWidth: 200,
              cellRenderer: (p: ICellRendererParams<EmployeeDocumentVaultItemDto>) => {
                if (!p.data) return null;
                return (
                  <div className="d-flex flex-column justify-content-center h-100 lh-sm py-1">
                    <span className="fw-medium text-truncate">{p.data.employeeFullName}</span>
                    <span className="small text-truncate" style={{ color: 'var(--fg-3)' }}>
                      {p.data.employeeCode} · {p.data.departmentName}
                    </span>
                  </div>
                );
              },
            } as ColDef<EmployeeDocumentVaultItemDto>,
          ]
        : []),
      {
        field: 'status',
        headerName: 'Verification',
        minWidth: 155,
        cellRenderer: (p: ICellRendererParams<EmployeeDocumentVaultItemDto>) => {
          if (!p.data) return null;
          const meta = getDocStatusMeta(p.data.status);
          return (
            <div className="d-flex align-items-center h-100">
              <Badge variant="subtle" tone={meta.tone} pill dot>
                {meta.label}
              </Badge>
            </div>
          );
        },
      },
      {
        field: 'expiresOn',
        headerName: 'Expiration',
        minWidth: 150,
        cellRenderer: (p: ICellRendererParams<EmployeeDocumentVaultItemDto>) => {
          if (!p.data) return null;
          const expMeta = getDocExpiryMeta(p.data.expiresOn);
          return (
            <div className="d-flex align-items-center h-100">
              {expMeta ? (
                <Badge variant="subtle" tone={expMeta.tone} pill>
                  {expMeta.label}
                </Badge>
              ) : (
                <span className="small" style={{ color: 'var(--fg-3)' }}>
                  No expiry
                </span>
              )}
            </div>
          );
        },
      },
      {
        field: 'sizeBytes',
        headerName: 'Size & Uploaded',
        minWidth: 165,
        cellRenderer: (p: ICellRendererParams<EmployeeDocumentVaultItemDto>) => {
          if (!p.data) return null;
          const kb = Math.max(1, Math.round(p.data.sizeBytes / 1024));
          const sizeText = kb >= 1024 ? `${(kb / 1024).toFixed(1)} MB` : `${kb} KB`;
          return (
            <div className="d-flex flex-column justify-content-center h-100 lh-sm py-1">
              <span className="small fw-medium">{sizeText}</span>
              <span className="small text-truncate" style={{ color: 'var(--fg-3)' }}>
                {p.data.createdAtUtc.slice(0, 10)} · {p.data.uploadedBy}
              </span>
            </div>
          );
        },
      },
      {
        headerName: 'Actions',
        minWidth: canManageEmployees ? 255 : 190,
        sortable: false,
        filter: false,
        cellRenderer: (p: ICellRendererParams<EmployeeDocumentVaultItemDto>) => {
          const item = p.data;
          if (!item) return null;
          return (
            <div className="d-flex align-items-center gap-1 h-100">
              <Button
                size="xs"
                variant="outline"
                tone="primary"
                onClick={(e) => {
                  e.stopPropagation();
                  onPreviewDocument(item, item.employeeFullName);
                }}
              >
                Preview
              </Button>
              <Button
                size="xs"
                variant="subtle"
                tone="secondary"
                onClick={(e) => {
                  e.stopPropagation();
                  onDownloadDocument(item.employeeId, item.id, item.fileName);
                }}
              >
                Download
              </Button>
              {(canManageEmployees || (canManageTeam && teamEmployeeSet.has(item.employeeId))) &&
                item.status !== 'Verified' && (
                  <Button
                    size="xs"
                    variant="subtle"
                    tone="success"
                    onClick={(e) => {
                      e.stopPropagation();
                      onVerifyDocument(item);
                    }}
                  >
                    Verify
                  </Button>
                )}
              {(canManageEmployees || currentEmployeeId === item.employeeId) && (
                <Button
                  size="xs"
                  variant="subtle"
                  tone="danger"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDeleteDocument(item);
                  }}
                >
                  Delete
                </Button>
              )}
            </div>
          );
        },
      },
    ],
    [canManageEmployees, canManageTeam, teamEmployeeSet, currentEmployeeId]
  );

  return (
    <div className="d-flex flex-column gap-4">
      <div className="row g-3">
        <div className="col-12 sm:col-6 xl:col-3">
          <StatCard
            label="Stored Documents"
            value={vaultStats.total}
            delta={vaultStats.sizeLabel}
            tone="primary"
          />
        </div>
        <div className="col-12 sm:col-6 xl:col-3">
          <StatCard
            label="Verified Files"
            value={vaultStats.verified}
            delta="Approved & compliant"
            tone="success"
          />
        </div>
        <div className="col-12 sm:col-6 xl:col-3">
          <StatCard
            label="Pending Review"
            value={vaultStats.pending}
            delta="Awaiting HR sign-off"
            tone="info"
          />
        </div>
        <div className="col-12 sm:col-6 xl:col-3">
          <StatCard
            label="Expiring / Expired"
            value={vaultStats.expiringOrExpired}
            delta="Due within 30 days"
            tone={vaultStats.expiringOrExpired > 0 ? 'danger' : 'secondary'}
          />
        </div>
      </div>

      <Card>
        <Tabs
          variant="underline"
          items={[
            {
              id: 'vault-files',
              label: `Document Vault (${filteredVaultDocuments.length})`,
              content: (
                <div className="d-flex flex-column gap-3 pt-3">
          <FilterBar
            searchValue={vaultSearch}
            onSearchChange={setVaultSearch}
            searchPlaceholder="Search document title, filename, employee, or department..."
            filters={[
              {
                id: 'vault-category',
                label: 'Category',
                value: vaultCategoryFilter,
                onChange: setVaultCategoryFilter,
                options: [
                  { value: 'All', label: 'All Categories' },
                  { value: 'Offer Letter', label: 'Offer Letter' },
                  { value: 'Identity & Compliance', label: 'Identity & Compliance' },
                  { value: 'Tax & Payroll', label: 'Tax & Payroll' },
                  { value: 'Policy Agreement', label: 'Policy Agreement' },
                  { value: 'Certifications', label: 'Certifications' },
                  { value: 'General', label: 'General' },
                ],
              },
              {
                id: 'vault-status',
                label: 'Verification',
                value: vaultStatusFilter,
                onChange: setVaultStatusFilter,
                options: [
                  { value: 'All', label: 'All Statuses' },
                  { value: 'Pending', label: 'Pending Review' },
                  { value: 'Verified', label: 'Verified' },
                  { value: 'Rejected', label: 'Needs Re-upload' },
                ],
              },
              {
                id: 'vault-expiry',
                label: 'Compliance',
                value: vaultExpiryFilter,
                onChange: setVaultExpiryFilter,
                options: [
                  { value: 'All', label: 'All Dates' },
                  { value: 'expiring', label: 'Expiring in 30 Days' },
                  { value: 'expired', label: 'Expired' },
                ],
              },
              ...(canManageEmployees
                ? [
                    {
                      id: 'vault-employee',
                      label: 'Employee',
                      value: vaultEmployeeFilter,
                      onChange: setVaultEmployeeFilter,
                      options: [
                        { value: 'All', label: 'All Employees' },
                        ...allEmployees.map((emp) => ({
                          value: emp.id,
                          label: `${emp.fullName} (${emp.employeeCode})`,
                        })),
                      ],
                    },
                  ]
                : []),
            ]}
            activeFilters={vaultActiveChips}
            onRemoveFilter={(key) => {
              if (key === 'category') setVaultCategoryFilter('All');
              else if (key === 'status') setVaultStatusFilter('All');
              else if (key === 'expiry') setVaultExpiryFilter('All');
              else if (key === 'employee') setVaultEmployeeFilter('All');
            }}
            onClearAll={() => {
              setVaultSearch('');
              setVaultCategoryFilter('All');
              setVaultStatusFilter('All');
              setVaultExpiryFilter('All');
              setVaultEmployeeFilter('All');
            }}
            actions={
              <Button size="sm" onClick={openVaultUploadModal}>
                + Upload Document
              </Button>
            }
          />

          {loadingVault ? (
            <div className="d-flex justify-content-center py-5">
              <Spinner tone="primary" />
            </div>
          ) : filteredVaultDocuments.length === 0 ? (
            <EmptyState
              title={
                documentVaultItems.length === 0
                  ? 'Document vault is empty'
                  : 'No documents match your filters'
              }
              description={
                documentVaultItems.length === 0
                  ? 'Upload signed offer letters, tax forms, IDs, and compliance certificates to begin tracking.'
                  : 'Adjust the search or filter criteria to view matching records.'
              }
            />
          ) : (
            <DataGrid<EmployeeDocumentVaultItemDto>
              title="Document Records"
              subtitle="Click Preview to inspect documents inline, verify compliance, or download files"
              rowData={filteredVaultDocuments}
              columnDefs={documentVaultColumns}
              selectionMode="none"
              pagination
              paginationPageSize={10}
            />
          )}
                </div>
              ),
            },
            {
              id: 'esign-packets',
              label: `E-Sign Packets (${eSignPackets.length})`,
              content: (
                <div className="d-flex flex-column gap-3 pt-3">
                  <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
                    <div className="small" style={{ color: 'var(--fg-2)' }}>
                      Send policy agreements, NDAs, and compliance acknowledgments for instant digital signature.
                    </div>
                    {canManageEmployees && (
                      <Button
                        size="sm"
                        tone="primary"
                        onClick={() => {
                          setESignForm((p) => ({ ...p, employeeId: p.employeeId || allEmployees[0]?.id || '' }));
                          setESignModalOpen(true);
                        }}
                      >
                        + Request E-Signature
                      </Button>
                    )}
                  </div>
                  {eSignPackets.length === 0 ? (
                    <EmptyState
                      title="No e-sign packets queued"
                      description="Dispatch policy or employment documents for digital countersignature."
                    />
                  ) : (
                    <div className="row g-3">
                      {eSignPackets.map((pkt) => (
                        <div key={pkt.id} className="col-12 md:col-6">
                          <SocialAndWikiCard
                            kind="ESignPacket"
                            title={pkt.title}
                            category={pkt.documentCategory}
                            authorOrMeta={`Signer: ${pkt.signerName} (${pkt.signerEmail})`}
                            timestampLabel={pkt.signedAtUtc ? `Signed ${pkt.signedAtUtc.slice(0, 10)}` : `Created ${pkt.createdAtUtc.slice(0, 10)}`}
                            status={pkt.status}
                            body={pkt.signatureText ? `Digitally signed as "${pkt.signatureText}". ${pkt.notes ?? ''}` : (pkt.notes || 'Pending employee digital signature.')}
                            primaryActionLabel={pkt.status === 'Pending Signature' ? 'E-Sign Document' : undefined}
                            onPrimaryAction={
                              pkt.status === 'Pending Signature'
                                ? () => {
                                    void signDocumentPacket({
                                      id: pkt.id,
                                      accept: true,
                                      signatureText: pkt.signerName,
                                    })
                                      .unwrap()
                                      .then(() =>
                                        dispatch(
                                          showToast({
                                            title: 'Document Signed',
                                            body: `Recorded digital signature for ${pkt.title}.`,
                                            tone: 'success',
                                          })
                                        )
                                      );
                                  }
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
      </Card>

      <Modal
        open={vaultUploadOpen}
        onClose={() => setVaultUploadOpen(false)}
        size="lg"
        scrollable
        headerTone="primary"
        title="Upload Document to Vault"
        subtitle="Attach employee records, set compliance expiration tracking, and store securely."
        footer={
          <>
            <Button size="sm" variant="subtle" tone="secondary" onClick={() => setVaultUploadOpen(false)}>
              Cancel
            </Button>
            <Button
              size="sm"
              tone="primary"
              loading={uploadingVaultDoc}
              disabled={!vaultUploadFile || (canManageEmployees && !vaultUploadForm.employeeId)}
              onClick={() => void handleSubmitVaultUpload()}
            >
              Upload Document
            </Button>
          </>
        }
      >
        <div className="d-flex flex-column gap-3">
          <div className="row g-3">
            {canManageEmployees && (
              <div className="col-12 md:col-6">
                <SelectField
                  controlSize="sm"
                  label="Employee Profile"
                  value={vaultUploadForm.employeeId}
                  onChange={(e) =>
                    setVaultUploadForm((p) => ({ ...p, employeeId: e.target.value }))
                  }
                  options={[
                    { value: '', label: 'Select employee...' },
                    ...allEmployees.map((emp) => ({
                      value: emp.id,
                      label: `${emp.fullName} (${emp.employeeCode})`,
                    })),
                  ]}
                />
              </div>
            )}
            <div className="col-12 md:col-6">
              <SelectField
                controlSize="sm"
                label="Document Category"
                value={vaultUploadForm.category}
                onChange={(e) => setVaultUploadForm((p) => ({ ...p, category: e.target.value }))}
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
            <div className="col-12 md:col-6">
              <TextField
                controlSize="sm"
                label="Document Title"
                placeholder="e.g. Passport & Work Visa"
                value={vaultUploadForm.title}
                onChange={(e) => setVaultUploadForm((p) => ({ ...p, title: e.target.value }))}
              />
            </div>
            <div className="col-12 md:col-6">
              <TextField
                controlSize="sm"
                label="Expiration Date (Optional)"
                type="date"
                value={vaultUploadForm.expiresOn}
                onChange={(e) => setVaultUploadForm((p) => ({ ...p, expiresOn: e.target.value }))}
              />
            </div>
            <div className="col-12">
              <TextField
                controlSize="sm"
                label="Notes / Compliance Remarks (Optional)"
                placeholder="e.g. Signed bilateral employment agreement"
                value={vaultUploadForm.notes}
                onChange={(e) => setVaultUploadForm((p) => ({ ...p, notes: e.target.value }))}
              />
            </div>
          </div>

          <FileDropzone
            label="Attachment File (PDF, Image, Office, CSV, Text)"
            accept=".pdf,.png,.jpg,.jpeg,.webp,.doc,.docx,.txt,.csv"
            file={vaultUploadFile}
            onFileChange={setVaultUploadFile}
            loading={uploadingVaultDoc}
          />
        </div>
      </Modal>

      <Modal
        open={eSignModalOpen}
        onClose={() => setESignModalOpen(false)}
        size="md"
        headerTone="primary"
        title="Dispatch Document E-Sign Packet"
        footer={
          <>
            <Button size="sm" variant="subtle" tone="secondary" onClick={() => setESignModalOpen(false)}>
              Cancel
            </Button>
            <Button size="sm" tone="primary" loading={creatingPacket} onClick={() => void handleCreateESignPacket()}>
              Send for E-Sign
            </Button>
          </>
        }
      >
        <div className="row g-3">
          <div className="col-12 md:col-6">
            <SelectField
              controlSize="sm"
              label="Recipient Signer"
              value={eSignForm.employeeId}
              onChange={(e) => setESignForm((p) => ({ ...p, employeeId: e.target.value }))}
              options={allEmployees.map((emp) => ({ value: emp.id, label: `${emp.fullName} (${emp.employeeCode})` }))}
            />
          </div>
          <div className="col-12 md:col-6">
            <SelectField
              controlSize="sm"
              label="Document Category"
              value={eSignForm.documentCategory}
              onChange={(e) => setESignForm((p) => ({ ...p, documentCategory: e.target.value }))}
              options={[
                { value: 'Policy Agreement', label: 'Policy Agreement' },
                { value: 'Offer Letter', label: 'Offer Letter' },
                { value: 'Compliance', label: 'Compliance' },
                { value: 'Tax & Payroll', label: 'Tax & Payroll' },
              ]}
            />
          </div>
          <div className="col-12">
            <TextField
              controlSize="sm"
              label="Document Packet Title"
              placeholder="e.g. 2027 Remote Work & NDA Renewal"
              value={eSignForm.title}
              onChange={(e) => setESignForm((p) => ({ ...p, title: e.target.value }))}
            />
          </div>
          <div className="col-12">
            <TextField
              controlSize="sm"
              label="Signer Instructions (Optional)"
              value={eSignForm.notes}
              onChange={(e) => setESignForm((p) => ({ ...p, notes: e.target.value }))}
            />
          </div>
        </div>
      </Modal>
    </div>
  );
}

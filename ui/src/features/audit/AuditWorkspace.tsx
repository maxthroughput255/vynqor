import { useEffect, useMemo, useRef, useState } from 'react';
import type { ColDef, ICellRendererParams } from 'ag-grid-community';
import {
  Alert,
  Badge,
  Button,
  Card,
  DataGrid,
  DetailList,
  EmptyState,
  FilterBar,
  Modal,
  Spinner,
  StatCard,
  Tabs,
  type FilterChipItem,
  type ThemeTone,
} from '@oceanslate/ui';
import {
  getApiErrorMessage,
  useDownloadReportCsvMutation,
  useExportAuditCsvMutation,
  type AuditLogDto,
  type SystemHealthDto,
} from '../../store/hrmsApi';
import { useAppDispatch } from '../../store/hooks';
import { showToast } from '../../store/uiSlice';
import { isoDateOffset } from '../../utils/hrmsHelpers';

interface AuditWorkspaceProps {
  auditLogs: AuditLogDto[];
  loadingAudit: boolean;
  payrollYear: number;
  payrollMonth: number;
  systemHealth?: SystemHealthDto;
  checkingHealth: boolean;
  onRefetchHealth: () => void;
  exportTrigger?: number;
}

export function AuditWorkspace({
  auditLogs,
  loadingAudit,
  payrollYear,
  payrollMonth,
  systemHealth,
  checkingHealth,
  onRefetchHealth,
  exportTrigger = 0,
}: AuditWorkspaceProps) {
  const dispatch = useAppDispatch();
  const [auditSearch, setAuditSearch] = useState('');
  const [auditCategoryFilter, setAuditCategoryFilter] = useState('All');
  const [auditSeverityFilter, setAuditSeverityFilter] = useState('All');
  const [selectedAuditLog, setSelectedAuditLog] = useState<AuditLogDto | null>(null);

  const [exportAuditCsv, { isLoading: exportingAudit }] = useExportAuditCsvMutation();
  const [downloadReportCsv, { isLoading: downloadingReport }] = useDownloadReportCsvMutation();

  const auditStats = useMemo(() => {
    let critical = 0;
    let warning = 0;
    let securityAndPolicy = 0;
    for (const row of auditLogs) {
      if (row.severity === 'Critical') critical += 1;
      else if (row.severity === 'Warning') warning += 1;
      if (row.category === 'Security' || row.category === 'Policy') securityAndPolicy += 1;
    }
    return { total: auditLogs.length, critical, warning, securityAndPolicy };
  }, [auditLogs]);

  const filteredAuditLogs = useMemo(() => {
    const term = auditSearch.trim().toLowerCase();
    return auditLogs.filter((row) => {
      if (auditCategoryFilter !== 'All' && row.category !== auditCategoryFilter) return false;
      if (auditSeverityFilter !== 'All' && row.severity !== auditSeverityFilter) return false;
      if (!term) return true;
      return (
        row.summary.toLowerCase().includes(term) ||
        row.actorName.toLowerCase().includes(term) ||
        row.action.toLowerCase().includes(term) ||
        (row.targetLabel ?? '').toLowerCase().includes(term)
      );
    });
  }, [auditLogs, auditSearch, auditCategoryFilter, auditSeverityFilter]);

  const auditActiveChips = useMemo<FilterChipItem[]>(() => {
    const chips: FilterChipItem[] = [];
    if (auditCategoryFilter !== 'All') {
      chips.push({ key: 'category', label: 'Category', value: auditCategoryFilter });
    }
    if (auditSeverityFilter !== 'All') {
      chips.push({ key: 'severity', label: 'Severity', value: auditSeverityFilter });
    }
    return chips;
  }, [auditCategoryFilter, auditSeverityFilter]);

  const auditColumns = useMemo<ColDef<AuditLogDto>[]>(
    () => [
      {
        field: 'createdAtUtc',
        headerName: 'Timestamp (UTC)',
        minWidth: 165,
        valueFormatter: (p) => (p.value ? new Date(String(p.value)).toLocaleString() : '—'),
      },
      {
        field: 'severity',
        headerName: 'Severity',
        minWidth: 120,
        cellRenderer: (p: ICellRendererParams<AuditLogDto>) => {
          if (!p.data) return null;
          const tone: ThemeTone =
            p.data.severity === 'Critical'
              ? 'danger'
              : p.data.severity === 'Warning'
                ? 'info'
                : 'secondary';
          return (
            <div className="d-flex align-items-center h-100">
              <Badge variant="subtle" tone={tone} pill dot>
                {p.data.severity}
              </Badge>
            </div>
          );
        },
      },
      {
        field: 'category',
        headerName: 'Category',
        minWidth: 135,
        cellRenderer: (p: ICellRendererParams<AuditLogDto>) =>
          p.data ? (
            <div className="d-flex align-items-center h-100">
              <Badge variant="subtle" tone="primary" pill>
                {p.data.category}
              </Badge>
            </div>
          ) : null,
      },
      { field: 'action', headerName: 'Event', minWidth: 185 },
      {
        field: 'actorName',
        headerName: 'Actor',
        minWidth: 180,
        cellRenderer: (p: ICellRendererParams<AuditLogDto>) =>
          p.data ? (
            <div className="d-flex flex-column justify-content-center h-100 lh-sm py-1">
              <span className="fw-semibold text-truncate">{p.data.actorName}</span>
              <span className="small text-truncate" style={{ color: 'var(--fg-3)' }}>
                {p.data.actorRole}
              </span>
            </div>
          ) : null,
      },
      { field: 'summary', headerName: 'Details', minWidth: 280, flex: 1 },
      {
        headerName: 'Diff',
        minWidth: 100,
        sortable: false,
        filter: false,
        cellRenderer: (p: ICellRendererParams<AuditLogDto>) =>
          p.data ? (
            <div className="d-flex align-items-center h-100">
              <Button
                size="xs"
                variant="outline"
                tone="secondary"
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedAuditLog(p.data!);
                }}
              >
                Inspect
              </Button>
            </div>
          ) : null,
      },
    ],
    []
  );

  const handleExportAuditCsv = async () => {
    try {
      const res = await exportAuditCsv({
        category: auditCategoryFilter,
        severity: auditSeverityFilter,
        search: auditSearch || undefined,
      }).unwrap();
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

  const lastExportTriggerRef = useRef(exportTrigger);
  useEffect(() => {
    if (exportTrigger > 0 && exportTrigger !== lastExportTriggerRef.current) {
      lastExportTriggerRef.current = exportTrigger;
      void handleExportAuditCsv();
    }
  }, [exportTrigger]);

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

  return (
    <>
      <Card>
        <Tabs
          variant="underline"
          items={[
            {
              id: 'audit-log',
              label: `Audit Activity (${auditStats.total})`,
              content: (
                <div className="d-flex flex-column gap-4 pt-3">
                  <div className="row g-3">
                    <div className="col-12 sm:col-6 xl:col-3">
                      <StatCard
                        label="Recorded Events"
                        value={auditStats.total}
                        delta="Immutable audit feed"
                        tone="primary"
                      />
                    </div>
                    <div className="col-12 sm:col-6 xl:col-3">
                      <StatCard
                        label="Critical Events"
                        value={auditStats.critical}
                        delta="Policy, lockouts & offboarding"
                        tone={auditStats.critical > 0 ? 'danger' : 'secondary'}
                      />
                    </div>
                    <div className="col-12 sm:col-6 xl:col-3">
                      <StatCard
                        label="Warnings"
                        value={auditStats.warning}
                        delta="Compensation & review flags"
                        tone="info"
                      />
                    </div>
                    <div className="col-12 sm:col-6 xl:col-3">
                      <StatCard
                        label="Security & Policy"
                        value={auditStats.securityAndPolicy}
                        delta="Access & governance changes"
                        tone="success"
                      />
                    </div>
                  </div>

                  <FilterBar
                    searchValue={auditSearch}
                    onSearchChange={setAuditSearch}
                    searchPlaceholder="Search summary, actor, event name, or target..."
                    filters={[
                      {
                        id: 'audit-category',
                        label: 'Category',
                        value: auditCategoryFilter,
                        onChange: setAuditCategoryFilter,
                        options: [
                          { value: 'All', label: 'All Categories' },
                          { value: 'Security', label: 'Security' },
                          { value: 'Compensation', label: 'Compensation' },
                          { value: 'Policy', label: 'Policy' },
                          { value: 'Documents', label: 'Documents' },
                          { value: 'Leave', label: 'Leave' },
                          { value: 'Payroll', label: 'Payroll' },
                          { value: 'Workforce', label: 'Workforce' },
                        ],
                      },
                      {
                        id: 'audit-severity',
                        label: 'Severity',
                        value: auditSeverityFilter,
                        onChange: setAuditSeverityFilter,
                        options: [
                          { value: 'All', label: 'All Severities' },
                          { value: 'Info', label: 'Info' },
                          { value: 'Warning', label: 'Warning' },
                          { value: 'Critical', label: 'Critical' },
                        ],
                      },
                    ]}
                    activeFilters={auditActiveChips}
                    onRemoveFilter={(key) => {
                      if (key === 'category') setAuditCategoryFilter('All');
                      else if (key === 'severity') setAuditSeverityFilter('All');
                    }}
                    onClearAll={() => {
                      setAuditSearch('');
                      setAuditCategoryFilter('All');
                      setAuditSeverityFilter('All');
                    }}
                    actions={
                      <Button
                        size="sm"
                        variant="outline"
                        tone="primary"
                        loading={exportingAudit}
                        onClick={() => void handleExportAuditCsv()}
                      >
                        Export CSV
                      </Button>
                    }
                  />

                  {loadingAudit ? (
                    <div className="d-flex justify-content-center py-5">
                      <Spinner tone="primary" />
                    </div>
                  ) : filteredAuditLogs.length === 0 ? (
                    <EmptyState
                      title="No matching audit events"
                      description="Security sign-ins, policy updates, salary adjustments, and approvals will appear here."
                    />
                  ) : (
                    <DataGrid<AuditLogDto>
                      title="Audit Activity Log"
                      subtitle="Click Inspect on any row to review full before/after state snapshots"
                      rowData={filteredAuditLogs}
                      columnDefs={auditColumns}
                      selectionMode="none"
                      onRowClick={setSelectedAuditLog}
                      pagination
                      paginationPageSize={15}
                    />
                  )}
                </div>
              ),
            },
            {
              id: 'reports-health',
              label: 'Reports & System Health',
              content: (
                <div className="d-flex flex-column gap-4 pt-3">
                  <div>
                    <div className="fw-bold mb-2">Compliance & Operational CSV Exports</div>
                    <div className="row g-3">
                      {[
                        {
                          title: 'Employee Roster Export',
                          desc: 'Full staff profiles, departments, hire dates, salaries, and leave balances.',
                          endpoint: '/api/reports/employees.csv',
                          file: `employee-roster-${isoDateOffset(0)}.csv`,
                        },
                        {
                          title: 'Attendance & Overtime Register',
                          desc: 'Logged daily shifts, check-in/out times, remote hours, and overtime.',
                          endpoint: '/api/reports/attendance.csv',
                          file: `attendance-register-${isoDateOffset(0)}.csv`,
                        },
                        {
                          title: 'Document Compliance Matrix',
                          desc: 'Verification status, expiry dates, and reviewer audit across employee vaults.',
                          endpoint: '/api/reports/compliance-matrix.csv',
                          file: `document-compliance-${isoDateOffset(0)}.csv`,
                        },
                        {
                          title: 'Payroll Bank Register',
                          desc: 'Monthly gross pay, overtime, approved expense payouts, taxes, and net pay.',
                          endpoint: `/api/payroll/export?year=${payrollYear}&month=${payrollMonth}`,
                          file: `payroll-register-${payrollYear}-${String(payrollMonth).padStart(2, '0')}.csv`,
                        },
                      ].map((rep) => (
                        <div key={rep.title} className="col-12 md:col-6">
                          <Card variant="subtle" className="h-100">
                            <div className="d-flex flex-column justify-content-between h-100 gap-2">
                              <div>
                                <div className="fw-semibold">{rep.title}</div>
                                <div className="small mt-1" style={{ color: 'var(--fg-3)' }}>
                                  {rep.desc}
                                </div>
                              </div>
                              <div className="pt-1">
                                <Button
                                  size="xs"
                                  variant="outline"
                                  tone="primary"
                                  loading={downloadingReport}
                                  onClick={() => void handleDownloadCsvReport(rep.endpoint, rep.file)}
                                >
                                  Download CSV
                                </Button>
                              </div>
                            </div>
                          </Card>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2">
                      <div className="d-flex align-items-center gap-2">
                        <span className="fw-bold">Live System Health Readiness</span>
                        {systemHealth && (
                          <Badge
                            variant="subtle"
                            tone={systemHealth.status === 'Healthy' ? 'success' : 'danger'}
                            pill
                            dot
                          >
                            {systemHealth.status}
                          </Badge>
                        )}
                      </div>
                      <Button
                        size="xs"
                        variant="outline"
                        tone="secondary"
                        loading={checkingHealth}
                        onClick={onRefetchHealth}
                      >
                        Run Health Probe
                      </Button>
                    </div>

                    <div className="row g-3">
                      {(systemHealth?.checks ?? []).map((chk) => (
                        <div key={chk.name} className="col-12 md:col-4">
                          <Card variant="subtle" className="h-100">
                            <div className="d-flex flex-column gap-1">
                              <div className="d-flex align-items-center justify-content-between gap-2">
                                <span className="fw-semibold small">{chk.name}</span>
                                <Badge
                                  variant="subtle"
                                  tone={chk.status === 'Healthy' ? 'success' : 'danger'}
                                  pill
                                  dot
                                >
                                  {chk.status}
                                </Badge>
                              </div>
                              <div className="small" style={{ color: 'var(--fg-3)' }}>
                                {chk.detail}
                              </div>
                            </div>
                          </Card>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ),
            },
          ]}
        />
      </Card>

      <Modal
        open={Boolean(selectedAuditLog)}
        onClose={() => setSelectedAuditLog(null)}
        size="lg"
        scrollable
        headerTone={
          selectedAuditLog?.severity === 'Critical'
            ? 'danger'
            : selectedAuditLog?.severity === 'Warning'
              ? 'info'
              : 'primary'
        }
        title={
          selectedAuditLog
            ? `${selectedAuditLog.action} · ${selectedAuditLog.category}`
            : 'Audit Entry'
        }
        subtitle={
          selectedAuditLog
            ? `${selectedAuditLog.actorName} (${selectedAuditLog.actorRole}) · ${new Date(selectedAuditLog.createdAtUtc).toLocaleString()}`
            : ''
        }
        footer={
          <Button size="sm" variant="subtle" tone="secondary" onClick={() => setSelectedAuditLog(null)}>
            Close
          </Button>
        }
      >
        {selectedAuditLog && (
          <div className="d-flex flex-column gap-3">
            <DetailList
              columns={2}
              items={[
                { label: 'Event Action', value: selectedAuditLog.action },
                { label: 'Category', value: selectedAuditLog.category },
                {
                  label: 'Actor',
                  value: `${selectedAuditLog.actorName} (${selectedAuditLog.actorRole})`,
                },
                { label: 'Severity', value: selectedAuditLog.severity },
                { label: 'Target Type', value: selectedAuditLog.targetType },
                {
                  label: 'Target',
                  value: selectedAuditLog.targetLabel ?? selectedAuditLog.targetId ?? '—',
                },
              ]}
            />

            <Alert
              tone={
                selectedAuditLog.severity === 'Critical'
                  ? 'danger'
                  : selectedAuditLog.severity === 'Warning'
                    ? 'info'
                    : 'secondary'
              }
              title="Recorded Summary"
            >
              {selectedAuditLog.summary}
            </Alert>

            {(selectedAuditLog.beforeJson || selectedAuditLog.afterJson) && (
              <div className="row g-3">
                {selectedAuditLog.beforeJson && (
                  <div className={selectedAuditLog.afterJson ? 'col-12 md:col-6' : 'col-12'}>
                    <div className="small fw-semibold mb-1" style={{ color: 'var(--fg-2)' }}>
                      Before State
                    </div>
                    <pre
                      className="p-2 rounded-2 font-monospace small mb-0 overflow-auto"
                      style={{
                        backgroundColor: 'var(--bg-2)',
                        border: '1px solid var(--border-color)',
                        maxHeight: '16rem',
                        whiteSpace: 'pre-wrap',
                      }}
                    >
                      {selectedAuditLog.beforeJson}
                    </pre>
                  </div>
                )}
                {selectedAuditLog.afterJson && (
                  <div className={selectedAuditLog.beforeJson ? 'col-12 md:col-6' : 'col-12'}>
                    <div className="small fw-semibold mb-1" style={{ color: 'var(--fg-2)' }}>
                      After State
                    </div>
                    <pre
                      className="p-2 rounded-2 font-monospace small mb-0 overflow-auto"
                      style={{
                        backgroundColor: 'var(--bg-2)',
                        border: '1px solid var(--border-color)',
                        maxHeight: '16rem',
                        whiteSpace: 'pre-wrap',
                      }}
                    >
                      {selectedAuditLog.afterJson}
                    </pre>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </Modal>
    </>
  );
}

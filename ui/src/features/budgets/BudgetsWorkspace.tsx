import { useMemo, useState } from 'react';
import type { ColDef, ICellRendererParams } from 'ag-grid-community';
import { PiggyBank, Sliders } from 'lucide-react';
import {
  Badge,
  BarChart,
  Button,
  Card,
  DataGrid,
  EmptyState,
  Modal,
  Progress,
  SelectField,
  StatCard,
  TextField,
  type ThemeTone,
} from '@oceanslate/ui';
import {
  getApiErrorMessage,
  useGetDepartmentBudgetsQuery,
  useUpsertDepartmentBudgetMutation,
  type DepartmentBudgetOverviewDto,
} from '../../store/hrmsApi';
import { useAppDispatch } from '../../store/hooks';
import { showToast } from '../../store/uiSlice';

interface BudgetsWorkspaceProps {
  canManageBudgets: boolean;
  chartColors: readonly string[];
}

const FISCAL_YEAR_OPTIONS = [
  { value: '2025', label: 'FY 2025' },
  { value: '2026', label: 'FY 2026' },
  { value: '2027', label: 'FY 2027' },
];

export function BudgetsWorkspace({ canManageBudgets, chartColors }: BudgetsWorkspaceProps) {
  const dispatch = useAppDispatch();
  const [fiscalYear, setFiscalYear] = useState<number>(2026);
  const [editTarget, setEditTarget] = useState<DepartmentBudgetOverviewDto | null>(null);
  const [form, setForm] = useState({
    headcountCap: '0',
    annualCompensationBudget: '0',
    notes: '',
  });

  const { data: rows = [], isLoading } = useGetDepartmentBudgetsQuery(fiscalYear);
  const [upsertBudget, { isLoading: saving }] = useUpsertDepartmentBudgetMutation();

  const totals = useMemo(() => {
    const budget = rows.reduce((acc, r) => acc + r.annualCompensationBudget, 0);
    const committed = rows.reduce((acc, r) => acc + r.committedAnnualPayroll, 0);
    const headcountCap = rows.reduce((acc, r) => acc + r.headcountCap, 0);
    const activeHeadcount = rows.reduce((acc, r) => acc + r.activeHeadcount, 0);
    const openReqs = rows.reduce((acc, r) => acc + r.openRequisitions, 0);
    return { budget, committed, headcountCap, activeHeadcount, openReqs };
  }, [rows]);

  const openEditModal = (row: DepartmentBudgetOverviewDto) => {
    setEditTarget(row);
    setForm({
      headcountCap: String(row.headcountCap),
      annualCompensationBudget: String(row.annualCompensationBudget),
      notes: row.notes ?? '',
    });
  };

  const handleSave = async () => {
    if (!editTarget) return;
    const cap = Number(form.headcountCap);
    const amount = Number(form.annualCompensationBudget);
    if (Number.isNaN(cap) || cap < 0 || Number.isNaN(amount) || amount < 0) {
      dispatch(
        showToast({
          title: 'Invalid Allocation',
          body: 'Headcount cap and annual budget must be zero or positive numbers.',
          tone: 'danger',
        })
      );
      return;
    }

    try {
      await upsertBudget({
        departmentId: editTarget.departmentId,
        fiscalYear,
        headcountCap: Math.floor(cap),
        annualCompensationBudget: amount,
        notes: form.notes.trim(),
      }).unwrap();
      setEditTarget(null);
      dispatch(
        showToast({
          title: 'Budget Updated',
          body: `Saved FY ${fiscalYear} compensation and headcount envelope for ${editTarget.departmentName}.`,
          tone: 'success',
        })
      );
    } catch (err) {
      dispatch(
        showToast({
          title: 'Save Failed',
          body: getApiErrorMessage(err, 'Unable to update department budget.'),
          tone: 'danger',
        })
      );
    }
  };

  const columnDefs = useMemo<ColDef<DepartmentBudgetOverviewDto>[]>(
    () => [
      {
        field: 'departmentName',
        headerName: 'Department',
        minWidth: 180,
        cellRenderer: (p: ICellRendererParams<DepartmentBudgetOverviewDto>) =>
          p.data ? (
            <div className="d-flex flex-column justify-content-center h-100 lh-sm">
              <span className="fw-semibold">{p.data.departmentName}</span>
              <span className="small" style={{ color: 'var(--fg-3)' }}>
                {p.data.departmentCode}
              </span>
            </div>
          ) : null,
      },
      {
        headerName: 'Headcount vs Cap',
        minWidth: 160,
        cellRenderer: (p: ICellRendererParams<DepartmentBudgetOverviewDto>) => {
          if (!p.data) return null;
          const { activeHeadcount, headcountCap, openRequisitions } = p.data;
          return (
            <div className="d-flex align-items-center gap-2 h-100">
              <span className="fw-semibold">
                {activeHeadcount} / {headcountCap > 0 ? headcountCap : '—'}
              </span>
              {openRequisitions > 0 && (
                <Badge variant="subtle" tone="info" pill>
                  +{openRequisitions} open
                </Badge>
              )}
            </div>
          );
        },
      },
      {
        field: 'annualCompensationBudget',
        headerName: 'Annual Budget',
        minWidth: 145,
        valueFormatter: (p) => `$${Number(p.value ?? 0).toLocaleString()}`,
      },
      {
        field: 'committedAnnualPayroll',
        headerName: 'Committed Run-Rate',
        minWidth: 160,
        valueFormatter: (p) => `$${Number(p.value ?? 0).toLocaleString()}`,
      },
      {
        field: 'utilizationPercent',
        headerName: 'Utilization',
        minWidth: 160,
        cellRenderer: (p: ICellRendererParams<DepartmentBudgetOverviewDto>) => {
          if (!p.data) return null;
          const pct = Math.min(100, Math.max(0, p.data.utilizationPercent));
          const tone: ThemeTone =
            p.data.statusFlag === 'Over Budget'
              ? 'danger'
              : p.data.statusFlag === 'Near Cap'
                ? 'info'
                : 'primary';
          return (
            <div className="d-flex align-items-center gap-2 h-100 w-100">
              <div className="flex-grow-1">
                <Progress value={pct} tone={tone} height="0.45rem" />
              </div>
              <span className="small fw-semibold">{p.data.utilizationPercent}%</span>
            </div>
          );
        },
      },
      {
        field: 'statusFlag',
        headerName: 'Health',
        minWidth: 130,
        cellRenderer: (p: ICellRendererParams<DepartmentBudgetOverviewDto>) => {
          if (!p.data) return null;
          const tone: ThemeTone =
            p.data.statusFlag === 'Over Budget'
              ? 'danger'
              : p.data.statusFlag === 'Near Cap'
                ? 'info'
                : p.data.statusFlag === 'On Track'
                  ? 'primary'
                  : 'secondary';
          return (
            <div className="d-flex align-items-center h-100">
              <Badge variant="subtle" tone={tone} pill dot>
                {p.data.statusFlag}
              </Badge>
            </div>
          );
        },
      },
      ...(canManageBudgets
        ? [
            {
              headerName: 'Actions',
              minWidth: 120,
              sortable: false,
              filter: false,
              cellRenderer: (p: ICellRendererParams<DepartmentBudgetOverviewDto>) =>
                p.data ? (
                  <div className="d-flex align-items-center h-100">
                    <Button
                      size="xs"
                      variant="outline"
                      tone="secondary"
                      onClick={() => openEditModal(p.data!)}
                    >
                      Allocate
                    </Button>
                  </div>
                ) : null,
            } satisfies ColDef<DepartmentBudgetOverviewDto>,
          ]
        : []),
    ],
    [canManageBudgets]
  );

  const overallUtilPct =
    totals.budget > 0 ? Math.round((totals.committed / totals.budget) * 100) : 0;

  return (
    <div className="d-flex flex-column gap-4">
      <div className="d-flex flex-column sm:flex-row justify-content-between align-items-start sm:align-items-center gap-3">
        <div className="d-flex align-items-center gap-2">
          <PiggyBank size={18} strokeWidth={1.75} style={{ color: 'var(--primary-500)' }} />
          <span className="fw-semibold">Department Headcount & Compensation Planning</span>
        </div>
        <div style={{ minWidth: 160 }}>
          <SelectField
            label="Fiscal Year"
            value={String(fiscalYear)}
            onChange={(e) => setFiscalYear(Number(e.target.value))}
            options={FISCAL_YEAR_OPTIONS}
          />
        </div>
      </div>

      <div className="row g-3">
        <div className="col-12 sm:col-6 xl:col-3">
          <StatCard
            label={`FY ${fiscalYear} Compensation Envelope`}
            value={`$${totals.budget.toLocaleString()}`}
            delta="Allocated across teams"
            deltaDirection="neutral"
            tone="primary"
          />
        </div>
        <div className="col-12 sm:col-6 xl:col-3">
          <StatCard
            label="Committed Annual Salaries"
            value={`$${totals.committed.toLocaleString()}`}
            delta={`${overallUtilPct}% utilized`}
            deltaDirection={overallUtilPct > 100 ? 'down' : 'up'}
            tone="secondary"
          />
        </div>
        <div className="col-12 sm:col-6 xl:col-3">
          <StatCard
            label="Active vs Headcount Cap"
            value={`${totals.activeHeadcount} / ${totals.headcountCap || '—'}`}
            delta={`${Math.max(0, totals.headcountCap - totals.activeHeadcount)} seats available`}
            deltaDirection="neutral"
            tone="info"
          />
        </div>
        <div className="col-12 sm:col-6 xl:col-3">
          <StatCard
            label="Open Hiring Requisitions"
            value={totals.openReqs}
            delta="Pipeline headcount demand"
            deltaDirection="neutral"
            tone="primary"
          />
        </div>
      </div>

      {rows.length > 0 && (
        <BarChart
          title={`FY ${fiscalYear} Budget vs Committed Payroll`}
          subtitle="Compare allocated annual envelope against annualized base salaries per department"
          height={260}
          categories={rows.map((r) => r.departmentName)}
          series={[
            {
              id: 'allocated',
              label: 'Annual Budget',
              color: chartColors[0],
              data: rows.map((r) => r.annualCompensationBudget),
            },
            {
              id: 'committed',
              label: 'Committed Salaries',
              color: chartColors[1] ?? chartColors[0],
              data: rows.map((r) => r.committedAnnualPayroll),
            },
          ]}
        />
      )}

      <Card
        title="Department Budget Ledger"
        subtitle="Track approved headcount limits, open hiring demand, and remaining payroll variance"
      >
        {rows.length === 0 && !isLoading ? (
          <EmptyState
            title="No departments configured"
            description="Create departments first to allocate fiscal year headcount caps and compensation budgets."
            icon={<Sliders size={22} />}
          />
        ) : (
          <DataGrid
            rowData={rows}
            columnDefs={columnDefs}
            height={360}
          />
        )}
      </Card>

      <Modal
        open={Boolean(editTarget)}
        onClose={() => setEditTarget(null)}
        title={`Allocate FY ${fiscalYear} Budget — ${editTarget?.departmentName ?? ''}`}
        subtitle="Set approved FTE ceiling and annual base compensation envelope"
        footer={
          <>
            <Button variant="outline" tone="secondary" onClick={() => setEditTarget(null)}>
              Cancel
            </Button>
            <Button loading={saving} onClick={() => void handleSave()}>
              Save Allocation
            </Button>
          </>
        }
      >
        <div className="row g-3">
          <div className="col-12 md:col-6">
            <TextField
              label="Approved Headcount Cap (FTE)"
              type="number"
              min={0}
              value={form.headcountCap}
              onChange={(e) => setForm((p) => ({ ...p, headcountCap: e.target.value }))}
            />
          </div>
          <div className="col-12 md:col-6">
            <TextField
              label="Annual Compensation Budget (USD)"
              type="number"
              min={0}
              step={5000}
              value={form.annualCompensationBudget}
              onChange={(e) =>
                setForm((p) => ({ ...p, annualCompensationBudget: e.target.value }))
              }
            />
          </div>
          <div className="col-12">
            <TextField
              label="Planning Notes"
              value={form.notes}
              onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
              placeholder="Quarter hiring assumptions or executive sign-off reference"
            />
          </div>
        </div>
      </Modal>
    </div>
  );
}

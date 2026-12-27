import { useMemo, useState } from 'react';
import type { ColDef, ICellRendererParams } from 'ag-grid-community';
import {
  Badge,
  Button,
  Card,
  DataGrid,
  EmptyState,
  Modal,
  PayslipSummaryCard,
  SalaryLoanCard,
  SelectField,
  StatCard,
  Tabs,
  TaxDeclarationCard,
  TextField,
} from '@oceanslate/ui';
import {
  getApiErrorMessage,
  useDecideSalaryLoanMutation,
  useDisbursePayrollRecordMutation,
  useGenerateFinalSettlementMutation,
  useGetFinalSettlementsQuery,
  useGetSalaryLoansQuery,
  useGetTaxDeclarationsQuery,
  useRequestSalaryLoanMutation,
  useSubmitTaxDeclarationMutation,
  useUpdateFinalSettlementStatusMutation,
  useVerifyTaxDeclarationMutation,
  type EmployeeDto,
  type PayrollRecordDto,
  type WorkspaceContextDto,
} from '../../store/hrmsApi';
import { useAppDispatch } from '../../store/hooks';
import { showToast } from '../../store/uiSlice';
import {
  MONTH_OPTIONS,
  buildPayslipEarnings,
  isoDateOffset,
  printPayslipStatement,
} from '../../utils/hrmsHelpers';

interface PayrollWorkspaceProps {
  payrollRecords: PayrollRecordDto[];
  payrollMonth: number;
  payrollYear: number;
  payrollYearOptions: { value: string; label: string }[];
  selectedPeriodLabel: string;
  orgBrandName: string;
  workspace?: WorkspaceContextDto;
  employees?: EmployeeDto[];
  currentEmployeeId?: string | null;
  canRunPayroll: boolean;
  onChangeMonth: (month: number) => void;
  onChangeYear: (year: number) => void;
}

export function PayrollWorkspace({
  payrollRecords,
  payrollMonth,
  payrollYear,
  payrollYearOptions,
  selectedPeriodLabel,
  orgBrandName,
  workspace,
  employees = [],
  currentEmployeeId,
  canRunPayroll,
  onChangeMonth,
  onChangeYear,
}: PayrollWorkspaceProps) {
  const dispatch = useAppDispatch();
  const [selectedPayslipId, setSelectedPayslipId] = useState<string | null>(null);
  const [taxModalOpen, setTaxModalOpen] = useState(false);
  const [loanModalOpen, setLoanModalOpen] = useState(false);
  const [fnfModalOpen, setFnfModalOpen] = useState(false);

  const [taxForm, setTaxForm] = useState({
    employeeId: currentEmployeeId ?? '',
    fiscalYear: String(payrollYear),
    taxRegime: 'Old Regime (Exemptions)',
    section80CAmount: '1800',
    hraRentAnnual: '3600',
    medicalInsuranceAmount: '600',
    npsAndOtherAmount: '500',
    proofReference: '',
  });
  const [loanForm, setLoanForm] = useState({
    employeeId: currentEmployeeId ?? '',
    loanType: 'Salary Advance',
    principalAmount: '3000',
    tenureMonths: '6',
    reason: '',
  });
  const [fnfForm, setFnfForm] = useState({
    employeeId: employees[0]?.id ?? '',
    lastWorkingDate: isoDateOffset(14),
    reason: 'Voluntary Resignation',
    bonusOrGratuity: '0',
    noticePeriodRecovery: '0',
    notes: '',
  });

  const [disbursePayrollRecord] = useDisbursePayrollRecordMutation();
  const { data: taxDeclarations = [] } = useGetTaxDeclarationsQuery();
  const { data: salaryLoans = [] } = useGetSalaryLoansQuery();
  const { data: finalSettlements = [] } = useGetFinalSettlementsQuery(undefined, { skip: !canRunPayroll });

  const [submitTax, { isLoading: submittingTax }] = useSubmitTaxDeclarationMutation();
  const [verifyTax] = useVerifyTaxDeclarationMutation();
  const [requestLoan, { isLoading: requestingLoan }] = useRequestSalaryLoanMutation();
  const [decideLoan] = useDecideSalaryLoanMutation();
  const [generateFnf, { isLoading: generatingFnf }] = useGenerateFinalSettlementMutation();
  const [updateFnfStatus] = useUpdateFinalSettlementStatusMutation();

  const selectedPayslip = useMemo(
    () => payrollRecords.find((r) => r.id === selectedPayslipId) ?? payrollRecords[0] ?? null,
    [payrollRecords, selectedPayslipId]
  );

  const payrollTotals = useMemo(
    () =>
      payrollRecords.reduce(
        (acc, r) => ({
          gross: acc.gross + r.grossPay,
          deductions: acc.deductions + r.taxDeduction + r.benefitDeduction + (r.loanDeduction ?? 0),
          net: acc.net + r.netPay,
        }),
        { gross: 0, deductions: 0, net: 0 }
      ),
    [payrollRecords]
  );

  const payrollColumns = useMemo<ColDef<PayrollRecordDto>[]>(
    () => [
      { field: 'employeeCode', headerName: 'Emp ID', width: 110, flex: 0 },
      { field: 'employeeName', headerName: 'Employee', minWidth: 170 },
      { field: 'departmentName', headerName: 'Department' },
      {
        headerName: 'Period',
        valueGetter: (p) => (p.data ? `${p.data.year}-${String(p.data.month).padStart(2, '0')}` : ''),
      },
      {
        field: 'grossPay',
        headerName: 'Gross + OT',
        valueFormatter: (p) => (typeof p.value === 'number' ? `$${p.value.toLocaleString()}` : ''),
      },
      {
        field: 'reimbursementPay',
        headerName: 'Expenses',
        valueFormatter: (p) =>
          typeof p.value === 'number' && p.value > 0 ? `$${p.value.toLocaleString()}` : '—',
      },
      {
        field: 'netPay',
        headerName: 'Net Pay',
        valueFormatter: (p) => (typeof p.value === 'number' ? `$${p.value.toLocaleString()}` : ''),
      },
      {
        field: 'isDisbursed',
        headerName: 'Status',
        cellRenderer: (p: ICellRendererParams<PayrollRecordDto, boolean>) => (
          <Badge variant="subtle" tone={p.value ? 'success' : 'warning'} pill dot>
            {p.value ? 'Disbursed' : 'Pending'}
          </Badge>
        ),
      },
    ],
    []
  );

  const handleSubmitTax = async () => {
    try {
      await submitTax({
        employeeId: canRunPayroll && taxForm.employeeId ? taxForm.employeeId : undefined,
        fiscalYear: Number(taxForm.fiscalYear) || 2026,
        taxRegime: taxForm.taxRegime,
        section80CAmount: Number(taxForm.section80CAmount) || 0,
        hraRentAnnual: Number(taxForm.hraRentAnnual) || 0,
        medicalInsuranceAmount: Number(taxForm.medicalInsuranceAmount) || 0,
        npsAndOtherAmount: Number(taxForm.npsAndOtherAmount) || 0,
        proofReference: taxForm.proofReference.trim(),
      }).unwrap();
      setTaxModalOpen(false);
      dispatch(showToast({ title: 'Tax Declaration Submitted', body: 'Sent to payroll for investment-proof verification.', tone: 'success' }));
    } catch (err) {
      dispatch(showToast({ title: 'Declaration Failed', body: getApiErrorMessage(err), tone: 'danger' }));
    }
  };

  const handleRequestLoan = async () => {
    if (!loanForm.reason.trim()) {
      dispatch(showToast({ title: 'Missing Reason', body: 'Explain the purpose for the loan request.', tone: 'danger' }));
      return;
    }
    try {
      await requestLoan({
        employeeId: canRunPayroll && loanForm.employeeId ? loanForm.employeeId : undefined,
        loanType: loanForm.loanType,
        principalAmount: Number(loanForm.principalAmount) || 0,
        tenureMonths: Number(loanForm.tenureMonths) || 6,
        reason: loanForm.reason.trim(),
      }).unwrap();
      setLoanModalOpen(false);
      setLoanForm((p) => ({ ...p, reason: '' }));
      dispatch(showToast({ title: 'Loan Request Submitted', body: 'Pending payroll disbursement approval.', tone: 'success' }));
    } catch (err) {
      dispatch(showToast({ title: 'Loan Request Rejected', body: getApiErrorMessage(err), tone: 'danger' }));
    }
  };

  const handleGenerateFnf = async () => {
    const empId = fnfForm.employeeId || employees[0]?.id;
    if (!empId) return;
    try {
      await generateFnf({
        employeeId: empId,
        lastWorkingDate: fnfForm.lastWorkingDate,
        reason: fnfForm.reason.trim() || 'Resignation',
        bonusOrGratuity: Number(fnfForm.bonusOrGratuity) || 0,
        noticePeriodRecovery: Number(fnfForm.noticePeriodRecovery) || 0,
        notes: fnfForm.notes.trim(),
      }).unwrap();
      setFnfModalOpen(false);
      dispatch(showToast({ title: 'Final Settlement Calculated', body: 'Pro-rated pay, leave encashment, and loan recovery computed.', tone: 'success' }));
    } catch (err) {
      dispatch(showToast({ title: 'Calculation Failed', body: getApiErrorMessage(err), tone: 'danger' }));
    }
  };

  return (
    <div className="d-flex flex-column gap-4">
      <Tabs
        variant="underline"
        items={[
          {
            id: 'register',
            label: `Monthly Payroll (${payrollRecords.length})`,
            content: (
              <div className="pt-3 d-flex flex-column gap-4">
      <Card className="p-0">
        <div className="row g-3 align-items-end">
          <div className="col-12 sm:col-4 md:col-3">
            <SelectField
              label="Payroll Month"
              value={String(payrollMonth)}
              onChange={(e) => {
                onChangeMonth(Number(e.target.value));
                setSelectedPayslipId(null);
              }}
              options={MONTH_OPTIONS}
            />
          </div>
          <div className="col-12 sm:col-4 md:col-3">
            <SelectField
              label="Payroll Year"
              value={String(payrollYear)}
              onChange={(e) => {
                onChangeYear(Number(e.target.value));
                setSelectedPayslipId(null);
              }}
              options={payrollYearOptions}
            />
          </div>
          <div className="col-12 sm:col-4 md:col-6 d-flex justify-content-end">
            <div className="small" style={{ color: 'var(--fg-3)' }}>
              Showing {payrollRecords.length} record(s) for {selectedPeriodLabel}
            </div>
          </div>
        </div>
      </Card>

      <div className="row g-3">
        <div className="col-12 sm:col-4">
          <StatCard
            label="Total Gross Pay"
            value={`$${payrollTotals.gross.toLocaleString(undefined, { maximumFractionDigits: 2 })}`}
            tone="primary"
          />
        </div>
        <div className="col-12 sm:col-4">
          <StatCard
            label="Total Deductions"
            value={`$${payrollTotals.deductions.toLocaleString(undefined, { maximumFractionDigits: 2 })}`}
            tone="secondary"
          />
        </div>
        <div className="col-12 sm:col-4">
          <StatCard
            label="Total Net Pay"
            value={`$${payrollTotals.net.toLocaleString(undefined, { maximumFractionDigits: 2 })}`}
            tone="info"
          />
        </div>
      </div>

      <div className="row g-3">
        <div className="col-12 xl:col-7">
          <DataGrid<PayrollRecordDto>
            title="Payroll Register"
            subtitle="Click any row to inspect payslip details"
            rowData={payrollRecords}
            columnDefs={payrollColumns}
            height={380}
            onRowClick={(rec) => setSelectedPayslipId(rec.id)}
            toolbarActions={
              canRunPayroll && selectedPayslip && !selectedPayslip.isDisbursed ? (
                <Button
                  size="sm"
                  tone="success"
                  onClick={() => void disbursePayrollRecord(selectedPayslip.id)}
                >
                  Mark {selectedPayslip.employeeCode} Disbursed
                </Button>
              ) : undefined
            }
          />
        </div>
        <div className="col-12 xl:col-5">
          {selectedPayslip ? (
            <PayslipSummaryCard
              period={`${selectedPayslip.year}-${String(selectedPayslip.month).padStart(2, '0')}`}
              payDate={selectedPayslip.payDate.slice(0, 10)}
              employeeName={selectedPayslip.employeeName}
              employeeId={selectedPayslip.employeeCode}
              grossPay={`$${(selectedPayslip.grossPay + (selectedPayslip.reimbursementPay ?? 0)).toLocaleString()}`}
              totalDeductions={`$${(selectedPayslip.taxDeduction + selectedPayslip.benefitDeduction + (selectedPayslip.loanDeduction ?? 0)).toLocaleString()}`}
              netPay={`$${selectedPayslip.netPay.toLocaleString()}`}
              paid={selectedPayslip.isDisbursed}
              earnings={buildPayslipEarnings(selectedPayslip)}
              deductions={[
                {
                  label: `Income Tax (${workspace?.incomeTaxRatePercent ?? 18}%)`,
                  amount: `$${selectedPayslip.taxDeduction.toLocaleString()}`,
                },
                {
                  label: `Benefits & PF (${workspace?.benefitRatePercent ?? 6}%)`,
                  amount: `$${selectedPayslip.benefitDeduction.toLocaleString()}`,
                },
                ...((selectedPayslip.loanDeduction ?? 0) > 0
                  ? [
                      {
                        label: 'Salary Loan EMI Recovery',
                        amount: `$${(selectedPayslip.loanDeduction ?? 0).toLocaleString()}`,
                      },
                    ]
                  : []),
              ]}
              onDownload={() =>
                printPayslipStatement(
                  selectedPayslip,
                  orgBrandName,
                  workspace?.incomeTaxRatePercent ?? 18,
                  workspace?.benefitRatePercent ?? 6
                )
              }
            />
          ) : (
            <EmptyState
              title={`No payroll records for ${selectedPeriodLabel}`}
              description={`Click Run ${selectedPeriodLabel} Payroll to generate payslips for active staff.`}
            />
          )}
        </div>
      </div>
              </div>
            ),
          },
          {
            id: 'tax',
            label: `Tax Declarations (${taxDeclarations.length})`,
            content: (
              <div className="pt-3 d-flex flex-column gap-3">
                <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">
                  <div className="small" style={{ color: 'var(--fg-2)' }}>
                    Submit annual tax regime elections and investment proofs for verified monthly withholding relief.
                  </div>
                  <Button
                    size="sm"
                    disabled={!currentEmployeeId && !canRunPayroll}
                    onClick={() => {
                      setTaxForm((p) => ({ ...p, employeeId: currentEmployeeId ?? employees[0]?.id ?? '' }));
                      setTaxModalOpen(true);
                    }}
                  >
                    + Submit Tax Declaration
                  </Button>
                </div>

                {taxDeclarations.length === 0 ? (
                  <Card>
                    <EmptyState
                      title="No tax declarations filed"
                      description="Employees can declare annual exemptions and proof references for Finance review."
                    />
                  </Card>
                ) : (
                  <div className="row g-3">
                    {taxDeclarations.map((td) => (
                      <div key={td.id} className="col-12 md:col-6 xl:col-4">
                        <TaxDeclarationCard
                          employeeName={td.employeeName}
                          employeeCode={td.employeeCode}
                          departmentName={td.departmentName}
                          fiscalYear={td.fiscalYear}
                          taxRegime={td.taxRegime}
                          section80CAmount={td.section80CAmount}
                          hraRentAnnual={td.hraRentAnnual}
                          medicalInsuranceAmount={td.medicalInsuranceAmount}
                          npsAndOtherAmount={td.npsAndOtherAmount}
                          totalDeclaredExemption={td.totalDeclaredExemption}
                          proofReference={td.proofReference}
                          status={td.status}
                          reviewerNotes={td.reviewerNotes}
                          onVerify={
                            canRunPayroll
                              ? () => void verifyTax({ id: td.id, approve: true })
                              : undefined
                          }
                          onReject={
                            canRunPayroll
                              ? () => void verifyTax({ id: td.id, approve: false })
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
          {
            id: 'loans',
            label: `Loans & EMIs (${salaryLoans.length})`,
            content: (
              <div className="pt-3 d-flex flex-column gap-3">
                <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">
                  <div className="small" style={{ color: 'var(--fg-2)' }}>
                    Apply for salary advances or relocation loans with automated monthly EMI deductions.
                  </div>
                  <Button
                    size="sm"
                    disabled={!currentEmployeeId && !canRunPayroll}
                    onClick={() => {
                      setLoanForm((p) => ({ ...p, employeeId: currentEmployeeId ?? employees[0]?.id ?? '' }));
                      setLoanModalOpen(true);
                    }}
                  >
                    + Request Salary Loan
                  </Button>
                </div>

                {salaryLoans.length === 0 ? (
                  <Card>
                    <EmptyState
                      title="No active or pending loans"
                      description="Approved salary loans automatically deduct monthly installments from net pay."
                    />
                  </Card>
                ) : (
                  <div className="row g-3">
                    {salaryLoans.map((ln) => (
                      <div key={ln.id} className="col-12 md:col-6 xl:col-4">
                        <SalaryLoanCard
                          employeeName={ln.employeeName}
                          employeeCode={ln.employeeCode}
                          departmentName={ln.departmentName}
                          loanType={ln.loanType}
                          principalAmount={ln.principalAmount}
                          tenureMonths={ln.tenureMonths}
                          monthlyEmi={ln.monthlyEmi}
                          remainingBalance={ln.remainingBalance}
                          paidInstallments={ln.paidInstallments}
                          reason={ln.reason}
                          status={ln.status}
                          reviewerNotes={ln.reviewerNotes}
                          onApprove={
                            canRunPayroll
                              ? () => void decideLoan({ id: ln.id, approve: true })
                              : undefined
                          }
                          onReject={
                            canRunPayroll
                              ? () => void decideLoan({ id: ln.id, approve: false })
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
          ...(canRunPayroll
            ? [
                {
                  id: 'fnf',
                  label: `Final Settlements (${finalSettlements.length})`,
                  content: (
                    <div className="pt-3 d-flex flex-column gap-3">
                      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">
                        <div className="small" style={{ color: 'var(--fg-2)' }}>
                          Generate Full & Final exit payouts including pro-rated pay, leave encashment, and loan recovery.
                        </div>
                        <Button
                          size="sm"
                          disabled={employees.length === 0}
                          onClick={() => {
                            setFnfForm((p) => ({ ...p, employeeId: employees[0]?.id ?? '' }));
                            setFnfModalOpen(true);
                          }}
                        >
                          + Calculate FnF Settlement
                        </Button>
                      </div>

                      {finalSettlements.length === 0 ? (
                        <Card>
                          <EmptyState
                            title="No Full & Final settlements calculated"
                            description="Calculate an exit settlement worksheet to finalize final pay and close outstanding loans."
                          />
                        </Card>
                      ) : (
                        <div className="row g-3">
                          {finalSettlements.map((fnf) => (
                            <div key={fnf.id} className="col-12 md:col-6">
                              <Card className="h-100">
                                <div className="d-flex flex-column gap-3">
                                  <div className="d-flex justify-content-between align-items-start gap-2">
                                    <div>
                                      <h6 className="mb-0 fw-bold">{fnf.employeeName}</h6>
                                      <div className="small" style={{ color: 'var(--fg-2)' }}>
                                        {fnf.employeeCode} · {fnf.departmentName} · LWD {fnf.lastWorkingDate.slice(0, 10)}
                                      </div>
                                    </div>
                                    <Badge
                                      variant="subtle"
                                      tone={
                                        fnf.status === 'Settled'
                                          ? 'success'
                                          : fnf.status === 'Approved'
                                            ? 'primary'
                                            : 'info'
                                      }
                                      pill
                                      dot
                                    >
                                      {fnf.status}
                                    </Badge>
                                  </div>

                                  <div className="row g-2 small">
                                    <div className="col-6 sm:col-4">
                                      <div className="p-2 rounded-2 border" style={{ borderColor: 'var(--border-color)' }}>
                                        <div style={{ color: 'var(--fg-3)' }}>Pro-Rated Pay</div>
                                        <div className="fw-semibold">${fnf.proRatedSalary.toLocaleString()}</div>
                                      </div>
                                    </div>
                                    <div className="col-6 sm:col-4">
                                      <div className="p-2 rounded-2 border" style={{ borderColor: 'var(--border-color)' }}>
                                        <div style={{ color: 'var(--fg-3)' }}>Leave Encash ({fnf.encashedLeaveDays}d)</div>
                                        <div className="fw-semibold">${fnf.leaveEncashmentAmount.toLocaleString()}</div>
                                      </div>
                                    </div>
                                    <div className="col-6 sm:col-4">
                                      <div className="p-2 rounded-2 border" style={{ borderColor: 'var(--border-color)' }}>
                                        <div style={{ color: 'var(--fg-3)' }}>Loan + Notice Rec.</div>
                                        <div className="fw-semibold text-danger">
                                          -${(fnf.pendingLoanRecovery + fnf.noticePeriodRecovery).toLocaleString()}
                                        </div>
                                      </div>
                                    </div>
                                  </div>

                                  <div className="d-flex justify-content-between align-items-center pt-2 border-top flex-wrap gap-2">
                                    <span className="fw-bold">
                                      Net Payout: ${fnf.netSettlementAmount.toLocaleString()}
                                    </span>
                                    <div className="d-flex gap-2">
                                      {fnf.status === 'Calculated' && (
                                        <Button
                                          size="xs"
                                          variant="outline"
                                          tone="primary"
                                          onClick={() =>
                                            void updateFnfStatus({ id: fnf.id, status: 'Approved' })
                                          }
                                        >
                                          Approve FnF
                                        </Button>
                                      )}
                                      {fnf.status !== 'Settled' && (
                                        <Button
                                          size="xs"
                                          variant="outline"
                                          tone="success"
                                          onClick={() =>
                                            void updateFnfStatus({ id: fnf.id, status: 'Settled' })
                                          }
                                        >
                                          Mark Settled
                                        </Button>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              </Card>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ),
                },
              ]
            : []),
        ]}
      />

      <Modal
        open={taxModalOpen}
        onClose={() => setTaxModalOpen(false)}
        size="md"
        headerTone="primary"
        title="File Tax Regime & Investment Declaration"
        subtitle="Declare annual exemptions and proof reference for payroll verification"
        footer={
          <>
            <Button size="sm" variant="subtle" tone="secondary" onClick={() => setTaxModalOpen(false)}>
              Cancel
            </Button>
            <Button size="sm" loading={submittingTax} onClick={() => void handleSubmitTax()}>
              Submit Declaration
            </Button>
          </>
        }
      >
        <div className="row g-3">
          {canRunPayroll && (
            <div className="col-12">
              <SelectField
                controlSize="sm"
                label="Employee"
                value={taxForm.employeeId}
                onChange={(e) => setTaxForm((p) => ({ ...p, employeeId: e.target.value }))}
                options={employees.map((e) => ({ value: e.id, label: `${e.fullName} (${e.employeeCode})` }))}
              />
            </div>
          )}
          <div className="col-12 sm:col-4">
            <TextField
              controlSize="sm"
              label="Fiscal Year"
              type="number"
              value={taxForm.fiscalYear}
              onChange={(e) => setTaxForm((p) => ({ ...p, fiscalYear: e.target.value }))}
            />
          </div>
          <div className="col-12 sm:col-8">
            <SelectField
              controlSize="sm"
              label="Tax Regime"
              value={taxForm.taxRegime}
              onChange={(e) => setTaxForm((p) => ({ ...p, taxRegime: e.target.value }))}
              options={[
                { value: 'Old Regime (Exemptions)', label: 'Old Regime (Exemptions)' },
                { value: 'New Regime (Flat Slab)', label: 'New Regime (Flat Slab)' },
              ]}
            />
          </div>
          <div className="col-6">
            <TextField
              controlSize="sm"
              label="Retirement / 80C ($)"
              type="number"
              min="0"
              value={taxForm.section80CAmount}
              onChange={(e) => setTaxForm((p) => ({ ...p, section80CAmount: e.target.value }))}
            />
          </div>
          <div className="col-6">
            <TextField
              controlSize="sm"
              label="Housing / HRA ($)"
              type="number"
              min="0"
              value={taxForm.hraRentAnnual}
              onChange={(e) => setTaxForm((p) => ({ ...p, hraRentAnnual: e.target.value }))}
            />
          </div>
          <div className="col-6">
            <TextField
              controlSize="sm"
              label="Medical / HSA ($)"
              type="number"
              min="0"
              value={taxForm.medicalInsuranceAmount}
              onChange={(e) => setTaxForm((p) => ({ ...p, medicalInsuranceAmount: e.target.value }))}
            />
          </div>
          <div className="col-6">
            <TextField
              controlSize="sm"
              label="Pension / NPS ($)"
              type="number"
              min="0"
              value={taxForm.npsAndOtherAmount}
              onChange={(e) => setTaxForm((p) => ({ ...p, npsAndOtherAmount: e.target.value }))}
            />
          </div>
          <div className="col-12">
            <TextField
              controlSize="sm"
              label="Investment Proof Bundle / Policy Ref"
              placeholder="e.g. FY26-Investments-Receipt.pdf"
              value={taxForm.proofReference}
              onChange={(e) => setTaxForm((p) => ({ ...p, proofReference: e.target.value }))}
            />
          </div>
        </div>
      </Modal>

      <Modal
        open={loanModalOpen}
        onClose={() => setLoanModalOpen(false)}
        size="md"
        headerTone="primary"
        title="Request Salary Advance or Employee Loan"
        subtitle="EMI installments automatically deduct during approved monthly payroll cycles"
        footer={
          <>
            <Button size="sm" variant="subtle" tone="secondary" onClick={() => setLoanModalOpen(false)}>
              Cancel
            </Button>
            <Button size="sm" loading={requestingLoan} onClick={() => void handleRequestLoan()}>
              Submit Loan Request
            </Button>
          </>
        }
      >
        <div className="row g-3">
          {canRunPayroll && (
            <div className="col-12">
              <SelectField
                controlSize="sm"
                label="Employee"
                value={loanForm.employeeId}
                onChange={(e) => setLoanForm((p) => ({ ...p, employeeId: e.target.value }))}
                options={employees.map((e) => ({ value: e.id, label: `${e.fullName} (${e.employeeCode})` }))}
              />
            </div>
          )}
          <div className="col-12 sm:col-6">
            <SelectField
              controlSize="sm"
              label="Loan Category"
              value={loanForm.loanType}
              onChange={(e) => setLoanForm((p) => ({ ...p, loanType: e.target.value }))}
              options={[
                { value: 'Salary Advance', label: 'Salary Advance' },
                { value: 'Relocation Loan', label: 'Relocation Loan' },
                { value: 'Medical Emergency', label: 'Medical Emergency' },
                { value: 'Education Loan', label: 'Education Loan' },
              ]}
            />
          </div>
          <div className="col-6 sm:col-3">
            <TextField
              controlSize="sm"
              label="Amount ($)"
              type="number"
              min="100"
              max="50000"
              value={loanForm.principalAmount}
              onChange={(e) => setLoanForm((p) => ({ ...p, principalAmount: e.target.value }))}
            />
          </div>
          <div className="col-6 sm:col-3">
            <TextField
              controlSize="sm"
              label="Months"
              type="number"
              min="1"
              max="36"
              value={loanForm.tenureMonths}
              onChange={(e) => setLoanForm((p) => ({ ...p, tenureMonths: e.target.value }))}
            />
          </div>
          <div className="col-12">
            <TextField
              controlSize="sm"
              label="Purpose / Notes"
              placeholder="Relocation deposit, medical bill, or family emergency..."
              value={loanForm.reason}
              onChange={(e) => setLoanForm((p) => ({ ...p, reason: e.target.value }))}
            />
          </div>
        </div>
      </Modal>

      <Modal
        open={fnfModalOpen}
        onClose={() => setFnfModalOpen(false)}
        size="md"
        headerTone="primary"
        title="Calculate Full & Final Exit Settlement"
        subtitle="Auto-computes pro-rated pay, unused leave encashment, and open loan recovery"
        footer={
          <>
            <Button size="sm" variant="subtle" tone="secondary" onClick={() => setFnfModalOpen(false)}>
              Cancel
            </Button>
            <Button size="sm" loading={generatingFnf} onClick={() => void handleGenerateFnf()}>
              Generate Settlement
            </Button>
          </>
        }
      >
        <div className="row g-3">
          <div className="col-12 sm:col-7">
            <SelectField
              controlSize="sm"
              label="Exiting Employee"
              value={fnfForm.employeeId}
              onChange={(e) => setFnfForm((p) => ({ ...p, employeeId: e.target.value }))}
              options={employees.map((e) => ({ value: e.id, label: `${e.fullName} (${e.employeeCode})` }))}
            />
          </div>
          <div className="col-12 sm:col-5">
            <TextField
              controlSize="sm"
              label="Last Working Date"
              type="date"
              value={fnfForm.lastWorkingDate}
              onChange={(e) => setFnfForm((p) => ({ ...p, lastWorkingDate: e.target.value }))}
            />
          </div>
          <div className="col-12 sm:col-6">
            <TextField
              controlSize="sm"
              label="Bonus / Gratuity ($)"
              type="number"
              min="0"
              value={fnfForm.bonusOrGratuity}
              onChange={(e) => setFnfForm((p) => ({ ...p, bonusOrGratuity: e.target.value }))}
            />
          </div>
          <div className="col-12 sm:col-6">
            <TextField
              controlSize="sm"
              label="Notice Shortfall Recovery ($)"
              type="number"
              min="0"
              value={fnfForm.noticePeriodRecovery}
              onChange={(e) => setFnfForm((p) => ({ ...p, noticePeriodRecovery: e.target.value }))}
            />
          </div>
          <div className="col-12">
            <TextField
              controlSize="sm"
              label="Separation Reason"
              value={fnfForm.reason}
              onChange={(e) => setFnfForm((p) => ({ ...p, reason: e.target.value }))}
            />
          </div>
        </div>
      </Modal>
    </div>
  );
}

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Button,
  Card,
  EmptyState,
  ExpenseClaimCard,
  FileDropzone,
  FilterBar,
  Modal,
  SelectField,
  Spinner,
  StatCard,
  Tabs,
  TextField,
  TravelRequestCard,
  type FilterChipItem,
} from '@oceanslate/ui';
import {
  getApiErrorMessage,
  useDecideExpenseClaimMutation,
  useDecideTravelRequestMutation,
  useGetTravelRatesQuery,
  useGetTravelRequestsQuery,
  useSubmitExpenseClaimMutation,
  useSubmitTravelRequestMutation,
  type EmployeeDto,
  type ExpenseClaimDto,
} from '../../store/hrmsApi';
import { useAppDispatch } from '../../store/hooks';
import { showToast } from '../../store/uiSlice';
import { isoDateOffset } from '../../utils/hrmsHelpers';

interface ExpensesWorkspaceProps {
  expenseClaims: ExpenseClaimDto[];
  loadingExpenses: boolean;
  employees: EmployeeDto[];
  currentEmployeeId?: string | null;
  canSubmitExpenses: boolean;
  canSelectAnyEmployee: boolean;
  canApproveAllExpenses: boolean;
  canManageTeam: boolean;
  teamEmployeeSet: Set<string>;
  onPreviewReceipt: (claim: ExpenseClaimDto) => void;
  submitTrigger?: number;
}

export function ExpensesWorkspace({
  expenseClaims,
  loadingExpenses,
  employees,
  currentEmployeeId,
  canSubmitExpenses,
  canSelectAnyEmployee,
  canApproveAllExpenses,
  canManageTeam,
  teamEmployeeSet,
  onPreviewReceipt,
  submitTrigger = 0,
}: ExpensesWorkspaceProps) {
  const dispatch = useAppDispatch();
  const [expenseModalOpen, setExpenseModalOpen] = useState(false);
  const [expenseForm, setExpenseForm] = useState({
    employeeId: '',
    title: '',
    category: 'Travel',
    amount: '',
    expenseDate: isoDateOffset(0),
    merchant: '',
    notes: '',
  });
  const [expenseReceiptFile, setExpenseReceiptFile] = useState<File | null>(null);
  const [expenseSearch, setExpenseSearch] = useState('');
  const [expenseStatusFilter, setExpenseStatusFilter] = useState('All');
  const [expenseCategoryFilter, setExpenseCategoryFilter] = useState('All');

  const [travelModalOpen, setTravelModalOpen] = useState(false);
  const [travelSearch, setTravelSearch] = useState('');
  const [travelStatusFilter, setTravelStatusFilter] = useState('All');
  const [travelForm, setTravelForm] = useState({
    employeeId: currentEmployeeId ?? employees[0]?.id ?? '',
    tripTitle: '',
    destination: '',
    startDate: isoDateOffset(7),
    endDate: isoDateOffset(11),
    currency: 'USD',
    customDailyPerDiemLocal: '',
    advanceRequestedLocal: '250',
    projectCode: '',
    notes: '',
  });

  const [submitExpenseClaim, { isLoading: submittingExpense }] = useSubmitExpenseClaimMutation();
  const [decideExpenseClaim] = useDecideExpenseClaimMutation();
  const { data: travelRequests = [], isLoading: loadingTravel } = useGetTravelRequestsQuery();
  const { data: travelRates = [] } = useGetTravelRatesQuery();
  const [submitTravelRequest, { isLoading: submittingTravel }] = useSubmitTravelRequestMutation();
  const [decideTravelRequest] = useDecideTravelRequestMutation();

  const openSubmitExpenseModal = () => {
    setExpenseForm({
      employeeId: currentEmployeeId ?? employees[0]?.id ?? '',
      title: '',
      category: 'Travel',
      amount: '',
      expenseDate: isoDateOffset(0),
      merchant: '',
      notes: '',
    });
    setExpenseReceiptFile(null);
    setExpenseModalOpen(true);
  };

  const lastTriggerRef = useRef(submitTrigger);
  useEffect(() => {
    if (submitTrigger > 0 && submitTrigger !== lastTriggerRef.current) {
      lastTriggerRef.current = submitTrigger;
      openSubmitExpenseModal();
    }
  }, [submitTrigger]);

  const expenseStats = useMemo(() => {
    let pendingAmount = 0;
    let approvedUnpaid = 0;
    let reimbursedTotal = 0;
    for (const c of expenseClaims) {
      if (c.status === 'Pending') pendingAmount += c.amount;
      else if (c.status === 'Approved') approvedUnpaid += c.amount;
      else if (c.status === 'Reimbursed') reimbursedTotal += c.amount;
    }
    return {
      totalCount: expenseClaims.length,
      pendingAmount,
      approvedUnpaid,
      reimbursedTotal,
    };
  }, [expenseClaims]);

  const filteredExpenseClaims = useMemo(() => {
    const term = expenseSearch.trim().toLowerCase();
    return expenseClaims.filter((c) => {
      if (expenseStatusFilter !== 'All' && c.status !== expenseStatusFilter) return false;
      if (expenseCategoryFilter !== 'All' && c.category !== expenseCategoryFilter) return false;
      if (!term) return true;
      return (
        c.title.toLowerCase().includes(term) ||
        c.employeeFullName.toLowerCase().includes(term) ||
        (c.merchant ?? '').toLowerCase().includes(term)
      );
    });
  }, [expenseClaims, expenseSearch, expenseStatusFilter, expenseCategoryFilter]);

  const expenseActiveChips = useMemo<FilterChipItem[]>(() => {
    const chips: FilterChipItem[] = [];
    if (expenseStatusFilter !== 'All') {
      chips.push({ key: 'status', label: 'Status', value: expenseStatusFilter });
    }
    if (expenseCategoryFilter !== 'All') {
      chips.push({ key: 'category', label: 'Category', value: expenseCategoryFilter });
    }
    return chips;
  }, [expenseStatusFilter, expenseCategoryFilter]);

  const handleSubmitExpense = async () => {
    const amt = Number(expenseForm.amount);
    if (!expenseForm.title.trim() || Number.isNaN(amt) || amt <= 0) {
      dispatch(
        showToast({
          title: 'Invalid Claim',
          body: 'Enter a title and valid positive amount.',
          tone: 'danger',
        })
      );
      return;
    }
    try {
      await submitExpenseClaim({
        employeeId: expenseForm.employeeId || undefined,
        title: expenseForm.title.trim(),
        category: expenseForm.category,
        amount: amt,
        expenseDate: expenseForm.expenseDate,
        merchant: expenseForm.merchant.trim() || undefined,
        notes: expenseForm.notes.trim() || undefined,
        receipt: expenseReceiptFile,
      }).unwrap();
      setExpenseModalOpen(false);
      setExpenseReceiptFile(null);
      dispatch(
        showToast({
          title: 'Expense Claim Submitted',
          body: 'Claim submitted for approval.',
          tone: 'success',
        })
      );
    } catch (err) {
      dispatch(showToast({ title: 'Submission Failed', body: getApiErrorMessage(err), tone: 'danger' }));
    }
  };

  const handleDecideExpense = async (id: string, approve: boolean, decisionNote?: string) => {
    try {
      await decideExpenseClaim({ id, approve, decisionNote }).unwrap();
      dispatch(
        showToast({
          title: approve ? 'Expense Approved' : 'Expense Declined',
          body: approve
            ? 'Approved expense queued for next monthly payroll.'
            : 'Expense claim declined.',
          tone: approve ? 'success' : 'primary',
        })
      );
    } catch (err) {
      dispatch(showToast({ title: 'Decision Failed', body: getApiErrorMessage(err), tone: 'danger' }));
    }
  };

  const openTravelModal = () => {
    setTravelForm({
      employeeId: currentEmployeeId ?? employees[0]?.id ?? '',
      tripTitle: '',
      destination: '',
      startDate: isoDateOffset(7),
      endDate: isoDateOffset(11),
      currency: 'USD',
      customDailyPerDiemLocal: '',
      advanceRequestedLocal: '250',
      projectCode: '',
      notes: '',
    });
    setTravelModalOpen(true);
  };

  const activeCurrencyRate = useMemo(
    () =>
      travelRates.find((r) => r.currency === travelForm.currency) ?? {
        currency: travelForm.currency,
        label: travelForm.currency,
        exchangeRateToUsd: 1,
        standardPerDiemLocal: 110,
      },
    [travelRates, travelForm.currency]
  );

  const estimatedTravelPreview = useMemo(() => {
    const start = new Date(travelForm.startDate);
    const end = new Date(travelForm.endDate);
    const days =
      !Number.isNaN(start.getTime()) && !Number.isNaN(end.getTime()) && end >= start
        ? Math.floor((end.getTime() - start.getTime()) / 86400000) + 1
        : 1;
    const daily =
      travelForm.customDailyPerDiemLocal.trim() && Number(travelForm.customDailyPerDiemLocal) > 0
        ? Number(travelForm.customDailyPerDiemLocal)
        : activeCurrencyRate.standardPerDiemLocal;
    const adv = Math.max(0, Number(travelForm.advanceRequestedLocal) || 0);
    const perDiemTotalLocal = daily * days;
    const totalUsd = Math.round((perDiemTotalLocal + adv) * activeCurrencyRate.exchangeRateToUsd * 100) / 100;
    return { days, daily, perDiemTotalLocal, totalUsd };
  }, [travelForm, activeCurrencyRate]);

  const filteredTravelRequests = useMemo(() => {
    const q = travelSearch.trim().toLowerCase();
    return travelRequests.filter((t) => {
      if (travelStatusFilter !== 'All' && t.status !== travelStatusFilter) return false;
      if (!q) return true;
      return (
        t.employeeName.toLowerCase().includes(q) ||
        t.tripTitle.toLowerCase().includes(q) ||
        t.destination.toLowerCase().includes(q) ||
        t.currency.toLowerCase().includes(q) ||
        t.projectCode.toLowerCase().includes(q)
      );
    });
  }, [travelRequests, travelSearch, travelStatusFilter]);

  const handleSubmitTravel = async () => {
    if (!travelForm.tripTitle.trim() || !travelForm.destination.trim()) {
      dispatch(
        showToast({
          title: 'Missing Travel Details',
          body: 'Trip purpose and destination are required.',
          tone: 'danger',
        })
      );
      return;
    }
    try {
      await submitTravelRequest({
        employeeId: travelForm.employeeId || undefined,
        tripTitle: travelForm.tripTitle.trim(),
        destination: travelForm.destination.trim(),
        startDate: travelForm.startDate,
        endDate: travelForm.endDate,
        currency: travelForm.currency,
        customDailyPerDiemLocal: travelForm.customDailyPerDiemLocal.trim()
          ? Number(travelForm.customDailyPerDiemLocal)
          : null,
        advanceRequestedLocal: Number(travelForm.advanceRequestedLocal) || 0,
        projectCode: travelForm.projectCode.trim() || undefined,
        notes: travelForm.notes.trim() || undefined,
      }).unwrap();
      setTravelModalOpen(false);
      dispatch(
        showToast({
          title: 'Travel Request Submitted',
          body: 'Authorization and multi-currency per diem sent for review.',
          tone: 'success',
        })
      );
    } catch (err) {
      dispatch(
        showToast({
          title: 'Travel Request Blocked',
          body: getApiErrorMessage(err, 'Unable to submit travel authorization.'),
          tone: 'danger',
        })
      );
    }
  };

  const handleDecideTravel = async (id: string, status: 'Approved' | 'Rejected' | 'Settled') => {
    try {
      await decideTravelRequest({
        id,
        status,
        reviewerNotes:
          status === 'Approved'
            ? 'Advance approved under regional per diem policy'
            : status === 'Settled'
              ? 'Receipts reconciled against travel advance'
              : 'Trip authorization declined',
      }).unwrap();
      dispatch(
        showToast({
          title: `Travel ${status}`,
          body:
            status === 'Approved'
              ? 'Multi-currency advance authorized for disbursement.'
              : `Travel status updated to ${status}.`,
          tone: status === 'Rejected' ? 'primary' : 'success',
        })
      );
    } catch (err) {
      dispatch(
        showToast({
          title: 'Update Failed',
          body: getApiErrorMessage(err, 'Unable to update travel status.'),
          tone: 'danger',
        })
      );
    }
  };

  return (
    <div className="d-flex flex-column gap-4">
      <div className="row g-3">
        <div className="col-12 sm:col-6 xl:col-3">
          <StatCard label="Submitted Claims" value={expenseStats.totalCount} tone="primary" />
        </div>
        <div className="col-12 sm:col-6 xl:col-3">
          <StatCard
            label="Pending Review"
            value={`$${expenseStats.pendingAmount.toLocaleString(undefined, { maximumFractionDigits: 2 })}`}
            delta="Awaiting approval"
            tone="info"
          />
        </div>
        <div className="col-12 sm:col-6 xl:col-3">
          <StatCard
            label="Queued for Payroll"
            value={`$${expenseStats.approvedUnpaid.toLocaleString(undefined, { maximumFractionDigits: 2 })}`}
            delta="Included in next payroll run"
            tone="secondary"
          />
        </div>
        <div className="col-12 sm:col-6 xl:col-3">
          <StatCard
            label="Issued Travel Advances"
            value={`$${travelRequests
              .filter((t) => t.status === 'Approved')
              .reduce((acc, t) => acc + t.approvedAdvanceUsd, 0)
              .toLocaleString(undefined, { maximumFractionDigits: 0 })}`}
            delta={`${travelRequests.filter((t) => t.status === 'Pending').length} pending trips`}
            tone="success"
          />
        </div>
      </div>

      <Tabs
        variant="underline"
        items={[
          {
            id: 'claims',
            label: `Expense Claims (${expenseClaims.length})`,
            content: (
              <div className="pt-3">
                <Card>
                  <div className="d-flex flex-column gap-3">
                    <FilterBar
                      searchValue={expenseSearch}
                      onSearchChange={setExpenseSearch}
                      searchPlaceholder="Search claim title, employee, or merchant..."
                      filters={[
              {
                id: 'exp-status',
                label: 'Status',
                value: expenseStatusFilter,
                onChange: setExpenseStatusFilter,
                options: [
                  { value: 'All', label: 'All Statuses' },
                  { value: 'Pending', label: 'Pending' },
                  { value: 'Approved', label: 'Approved' },
                  { value: 'Reimbursed', label: 'Reimbursed' },
                  { value: 'Rejected', label: 'Declined' },
                ],
              },
              {
                id: 'exp-cat',
                label: 'Category',
                value: expenseCategoryFilter,
                onChange: setExpenseCategoryFilter,
                options: [
                  { value: 'All', label: 'All Categories' },
                  { value: 'Travel', label: 'Travel' },
                  { value: 'Meals', label: 'Meals' },
                  { value: 'Home Office', label: 'Home Office' },
                  { value: 'Software', label: 'Software' },
                  { value: 'Equipment', label: 'Equipment' },
                ],
              },
            ]}
            activeFilters={expenseActiveChips}
            onRemoveFilter={(key) => {
              if (key === 'status') setExpenseStatusFilter('All');
              else if (key === 'category') setExpenseCategoryFilter('All');
            }}
            onClearAll={() => {
              setExpenseSearch('');
              setExpenseStatusFilter('All');
              setExpenseCategoryFilter('All');
            }}
            actions={
              canSubmitExpenses ? (
                <Button size="sm" onClick={openSubmitExpenseModal}>
                  + Submit Expense
                </Button>
              ) : undefined
            }
          />

          {loadingExpenses ? (
            <div className="d-flex justify-content-center py-5">
              <Spinner tone="primary" />
            </div>
          ) : filteredExpenseClaims.length === 0 ? (
            <EmptyState
              title="No expense claims"
              description="Submit travel, software, or workspace expenses with receipts for manager review and payroll payout."
            />
          ) : (
            <div className="row g-3">
              {filteredExpenseClaims.map((claim) => {
                const canDecideThisClaim =
                  claim.status === 'Pending' &&
                  claim.employeeId !== currentEmployeeId &&
                  (canApproveAllExpenses || (canManageTeam && teamEmployeeSet.has(claim.employeeId)));

                return (
                  <div key={claim.id} className="col-12 xl:col-6">
                    <ExpenseClaimCard
                      title={claim.title}
                      category={claim.category}
                      amount={claim.amount}
                      currency={claim.currency}
                      expenseDate={claim.expenseDate.slice(0, 10)}
                      merchant={claim.merchant}
                      notes={claim.notes}
                      employeeName={claim.employeeFullName}
                      employeeMeta={`${claim.employeeCode} · ${claim.departmentName}`}
                      status={claim.status}
                      hasReceipt={claim.hasReceipt}
                      receiptFileName={claim.receiptFileName}
                      decisionNote={claim.decisionNote}
                      onPreviewReceipt={
                        claim.hasReceipt ? () => onPreviewReceipt(claim) : undefined
                      }
                      onApprove={
                        canDecideThisClaim ? () => void handleDecideExpense(claim.id, true) : undefined
                      }
                      onReject={
                        canDecideThisClaim
                          ? (note) => void handleDecideExpense(claim.id, false, note)
                          : undefined
                      }
                    />
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </Card>
              </div>
            ),
          },
          {
            id: 'travel',
            label: `Travel & Per Diem (${travelRequests.length})`,
            content: (
              <div className="pt-3 d-flex flex-column gap-3">
                <FilterBar
                  searchValue={travelSearch}
                  onSearchChange={setTravelSearch}
                  searchPlaceholder="Search trip, destination, currency, or traveler..."
                  filters={[
                    {
                      id: 'travel-status',
                      label: 'Status',
                      value: travelStatusFilter,
                      onChange: setTravelStatusFilter,
                      options: [
                        { value: 'All', label: 'All Stages' },
                        { value: 'Pending', label: 'Pending' },
                        { value: 'Approved', label: 'Approved' },
                        { value: 'Settled', label: 'Settled' },
                        { value: 'Rejected', label: 'Declined' },
                      ],
                    },
                  ]}
                  actions={
                    canSubmitExpenses ? (
                      <Button size="sm" onClick={openTravelModal}>
                        + Request Travel & Per Diem
                      </Button>
                    ) : undefined
                  }
                />

                {loadingTravel ? (
                  <div className="d-flex justify-content-center py-5">
                    <Spinner tone="primary" />
                  </div>
                ) : filteredTravelRequests.length === 0 ? (
                  <Card>
                    <EmptyState
                      title="No travel requests"
                      description="Submit trip dates, destination currency, and advance requests for corporate per diem calculation."
                    />
                  </Card>
                ) : (
                  <div className="row g-3">
                    {filteredTravelRequests.map((tr) => {
                      const canDecide =
                        tr.employeeId !== currentEmployeeId &&
                        (canApproveAllExpenses ||
                          (canManageTeam && teamEmployeeSet.has(tr.employeeId)));
                      return (
                        <div key={tr.id} className="col-12 xl:col-6">
                          <TravelRequestCard
                            employeeName={tr.employeeName}
                            employeeCode={tr.employeeCode}
                            departmentName={tr.departmentName}
                            tripTitle={tr.tripTitle}
                            destination={tr.destination}
                            startDate={tr.startDate.slice(0, 10)}
                            endDate={tr.endDate.slice(0, 10)}
                            travelDays={tr.travelDays}
                            currency={tr.currency}
                            perDiemDailyRate={tr.perDiemDailyRate}
                            perDiemTotalLocal={tr.perDiemTotalLocal}
                            advanceRequestedLocal={tr.advanceRequestedLocal}
                            approvedAdvanceUsd={tr.approvedAdvanceUsd}
                            estimatedTotalUsd={tr.estimatedTotalUsd}
                            projectCode={tr.projectCode}
                            status={tr.status}
                            notes={tr.notes}
                            reviewerNotes={tr.reviewerNotes}
                            onApprove={
                              canDecide && tr.status === 'Pending'
                                ? () => void handleDecideTravel(tr.id, 'Approved')
                                : undefined
                            }
                            onReject={
                              canDecide && tr.status === 'Pending'
                                ? () => void handleDecideTravel(tr.id, 'Rejected')
                                : undefined
                            }
                            onSettle={
                              canDecide && tr.status === 'Approved'
                                ? () => void handleDecideTravel(tr.id, 'Settled')
                                : undefined
                            }
                          />
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            ),
          },
        ]}
      />

      <Modal
        open={expenseModalOpen}
        onClose={() => setExpenseModalOpen(false)}
        size="lg"
        scrollable
        headerTone="primary"
        title="Submit Expense Claim"
        subtitle="Attach receipts and expense details for manager approval and payroll reimbursement."
        footer={
          <>
            <Button size="sm" variant="subtle" tone="secondary" onClick={() => setExpenseModalOpen(false)}>
              Cancel
            </Button>
            <Button
              size="sm"
              tone="primary"
              loading={submittingExpense}
              disabled={!expenseForm.title.trim() || !expenseForm.amount}
              onClick={() => void handleSubmitExpense()}
            >
              Submit Claim
            </Button>
          </>
        }
      >
        <div className="d-flex flex-column gap-3">
          <div className="row g-3">
            {canSelectAnyEmployee && (
              <div className="col-12 md:col-6">
                <SelectField
                  controlSize="sm"
                  label="Employee"
                  value={expenseForm.employeeId}
                  onChange={(e) => setExpenseForm((p) => ({ ...p, employeeId: e.target.value }))}
                  options={employees.map((e) => ({
                    value: e.id,
                    label: `${e.fullName} (${e.employeeCode})`,
                  }))}
                />
              </div>
            )}
            <div className="col-12 md:col-6">
              <TextField
                controlSize="sm"
                label="Expense Title"
                placeholder="e.g. Customer Summit Airfare"
                value={expenseForm.title}
                onChange={(e) => setExpenseForm((p) => ({ ...p, title: e.target.value }))}
              />
            </div>
            <div className="col-12 md:col-4">
              <SelectField
                controlSize="sm"
                label="Category"
                value={expenseForm.category}
                onChange={(e) => setExpenseForm((p) => ({ ...p, category: e.target.value }))}
                options={[
                  { value: 'Travel', label: 'Travel' },
                  { value: 'Meals', label: 'Meals' },
                  { value: 'Home Office', label: 'Home Office' },
                  { value: 'Software', label: 'Software' },
                  { value: 'Equipment', label: 'Equipment' },
                ]}
              />
            </div>
            <div className="col-12 md:col-4">
              <TextField
                controlSize="sm"
                label="Amount (USD)"
                type="number"
                step="0.01"
                min="0.01"
                placeholder="125.00"
                value={expenseForm.amount}
                onChange={(e) => setExpenseForm((p) => ({ ...p, amount: e.target.value }))}
              />
            </div>
            <div className="col-12 md:col-4">
              <TextField
                controlSize="sm"
                label="Expense Date"
                type="date"
                value={expenseForm.expenseDate}
                onChange={(e) => setExpenseForm((p) => ({ ...p, expenseDate: e.target.value }))}
              />
            </div>
            <div className="col-12 md:col-6">
              <TextField
                controlSize="sm"
                label="Merchant / Vendor (Optional)"
                placeholder="e.g. Delta Air Lines"
                value={expenseForm.merchant}
                onChange={(e) => setExpenseForm((p) => ({ ...p, merchant: e.target.value }))}
              />
            </div>
            <div className="col-12 md:col-6">
              <TextField
                controlSize="sm"
                label="Business Justification (Optional)"
                placeholder="e.g. Onsite partner kickoff"
                value={expenseForm.notes}
                onChange={(e) => setExpenseForm((p) => ({ ...p, notes: e.target.value }))}
              />
            </div>
          </div>

          <FileDropzone
            label="Receipt Attachment (Optional)"
            accept=".pdf,.png,.jpg,.jpeg,.webp,.txt,.csv"
            file={expenseReceiptFile}
            onFileChange={setExpenseReceiptFile}
            loading={submittingExpense}
          />
        </div>
      </Modal>

      <Modal
        open={travelModalOpen}
        onClose={() => setTravelModalOpen(false)}
        size="lg"
        scrollable
        headerTone="primary"
        title="Request Business Travel & Per Diem Advance"
        subtitle="Automatically calculates multi-currency regional per diem and USD advance conversion"
        footer={
          <>
            <Button size="sm" variant="subtle" tone="secondary" onClick={() => setTravelModalOpen(false)}>
              Cancel
            </Button>
            <Button size="sm" loading={submittingTravel} onClick={() => void handleSubmitTravel()}>
              Submit Authorization
            </Button>
          </>
        }
      >
        <div className="d-flex flex-column gap-3">
          <div className="row g-3">
            {canSelectAnyEmployee && (
              <div className="col-12 md:col-6">
                <SelectField
                  controlSize="sm"
                  label="Traveler"
                  value={travelForm.employeeId}
                  onChange={(e) => setTravelForm((p) => ({ ...p, employeeId: e.target.value }))}
                  options={employees.map((e) => ({
                    value: e.id,
                    label: `${e.fullName} (${e.employeeCode})`,
                  }))}
                />
              </div>
            )}
            <div className="col-12 md:col-6">
              <TextField
                controlSize="sm"
                label="Trip Title / Purpose"
                placeholder="e.g. APAC Cloud Architecture Summit"
                value={travelForm.tripTitle}
                onChange={(e) => setTravelForm((p) => ({ ...p, tripTitle: e.target.value }))}
              />
            </div>
            <div className="col-12 md:col-6">
              <TextField
                controlSize="sm"
                label="Destination City & Country"
                placeholder="e.g. London, United Kingdom"
                value={travelForm.destination}
                onChange={(e) => setTravelForm((p) => ({ ...p, destination: e.target.value }))}
              />
            </div>
            <div className="col-12 sm:col-6 md:col-3">
              <TextField
                controlSize="sm"
                label="Departure"
                type="date"
                value={travelForm.startDate}
                onChange={(e) => setTravelForm((p) => ({ ...p, startDate: e.target.value }))}
              />
            </div>
            <div className="col-12 sm:col-6 md:col-3">
              <TextField
                controlSize="sm"
                label="Return"
                type="date"
                value={travelForm.endDate}
                onChange={(e) => setTravelForm((p) => ({ ...p, endDate: e.target.value }))}
              />
            </div>
            <div className="col-12 sm:col-6 md:col-4">
              <SelectField
                controlSize="sm"
                label="Destination Currency"
                value={travelForm.currency}
                onChange={(e) => setTravelForm((p) => ({ ...p, currency: e.target.value }))}
                options={
                  travelRates.length > 0
                    ? travelRates.map((r) => ({ value: r.currency, label: r.label }))
                    : [{ value: 'USD', label: 'US Dollar (USD)' }]
                }
              />
            </div>
            <div className="col-12 sm:col-6 md:col-4">
              <TextField
                controlSize="sm"
                label={`Daily Per Diem (${travelForm.currency})`}
                type="number"
                min={0}
                placeholder={String(activeCurrencyRate.standardPerDiemLocal)}
                value={travelForm.customDailyPerDiemLocal}
                onChange={(e) =>
                  setTravelForm((p) => ({ ...p, customDailyPerDiemLocal: e.target.value }))
                }
              />
            </div>
            <div className="col-12 sm:col-6 md:col-4">
              <TextField
                controlSize="sm"
                label={`Cash Advance (${travelForm.currency})`}
                type="number"
                min={0}
                value={travelForm.advanceRequestedLocal}
                onChange={(e) =>
                  setTravelForm((p) => ({ ...p, advanceRequestedLocal: e.target.value }))
                }
              />
            </div>
            <div className="col-12 sm:col-4">
              <TextField
                controlSize="sm"
                label="Project Code (Optional)"
                placeholder="PRJ-101"
                value={travelForm.projectCode}
                onChange={(e) => setTravelForm((p) => ({ ...p, projectCode: e.target.value }))}
              />
            </div>
            <div className="col-12 sm:col-8">
              <TextField
                controlSize="sm"
                label="Itinerary / Justification"
                placeholder="Client workshops, airfare estimate, or hotel coverage notes"
                value={travelForm.notes}
                onChange={(e) => setTravelForm((p) => ({ ...p, notes: e.target.value }))}
              />
            </div>
          </div>

          <div
            className="p-3 rounded-3 border d-flex flex-wrap justify-content-between align-items-center gap-2 small"
            style={{ backgroundColor: 'var(--bg-1)', borderColor: 'var(--border-color)' }}
          >
            <span>
              <strong>{estimatedTravelPreview.days} day(s)</strong> @ {travelForm.currency}{' '}
              {estimatedTravelPreview.daily.toLocaleString()}/day ={' '}
              <strong>
                {travelForm.currency} {estimatedTravelPreview.perDiemTotalLocal.toLocaleString()}
              </strong>{' '}
              per diem (FX {activeCurrencyRate.exchangeRateToUsd})
            </span>
            <span className="fw-bold" style={{ color: 'var(--primary-500)' }}>
              Estimated Total: ${estimatedTravelPreview.totalUsd.toLocaleString()} USD
            </span>
          </div>
        </div>
      </Modal>
    </div>
  );
}

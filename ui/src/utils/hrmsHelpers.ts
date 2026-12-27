import type { HRMSStatus, OrgNodeData } from '@oceanslate/ui';
import type { OrgNodeDto, PayrollRecordDto } from '../store/hrmsApi';
import type { HrmsSectionId } from '../store/uiSlice';

export const MONTH_OPTIONS = [
  { value: '1', label: 'January' },
  { value: '2', label: 'February' },
  { value: '3', label: 'March' },
  { value: '4', label: 'April' },
  { value: '5', label: 'May' },
  { value: '6', label: 'June' },
  { value: '7', label: 'July' },
  { value: '8', label: 'August' },
  { value: '9', label: 'September' },
  { value: '10', label: 'October' },
  { value: '11', label: 'November' },
  { value: '12', label: 'December' },
];

export const VALID_HRMS_SECTIONS = new Set<HrmsSectionId>([
  'tenants',
  'my-workspace',
  'overview',
  'employees',
  'org',
  'departments',
  'projects',
  'lifecycle',
  'assets',
  'recruitment',
  'performance',
  'documents',
  'attendance',
  'shifts',
  'leaves',
  'expenses',
  'holidays',
  'payroll',
  'benefits',
  'budgets',
  'training',
  'engagement',
  'helpdesk',
  'users',
  'roles',
  'audit',
  'webhooks',
  'settings',
  'appearance',
]);

export function toHrmsStatus(raw: string): HRMSStatus {
  const normalized = raw.toLowerCase();
  if (normalized === 'remote') return 'remote';
  if (normalized === 'onleave') return 'on-leave';
  if (normalized === 'halfday') return 'half-day';
  if (normalized === 'onboarding') return 'onboarding';
  if (normalized === 'pending') return 'pending';
  if (normalized === 'approved') return 'approved';
  if (normalized === 'rejected') return 'rejected';
  return 'present';
}

export function mapOrgTree(nodes: OrgNodeDto[]): OrgNodeData[] {
  return nodes.map((n) => ({
    id: n.id,
    name: n.name,
    role: n.role,
    department: n.department,
    employeeId: n.employeeCode,
    location: n.location,
    email: n.email,
    avatarSrc: n.avatarUrl ?? undefined,
    status: n.status.toLowerCase() === 'remote' ? 'away' : 'online',
    children: mapOrgTree(n.children ?? []),
  }));
}

export function isoDateOffset(offsetDays = 0): string {
  const date = new Date();
  date.setDate(date.getDate() + offsetDays);
  return date.toISOString().slice(0, 10);
}

export function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function buildPayslipEarnings(rec: PayrollRecordDto) {
  const baseSalary = Math.max(0, rec.grossPay - (rec.overtimePay ?? 0));
  const items = [
    {
      label: 'Monthly Base Salary',
      amount: `$${baseSalary.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
    },
  ];
  if ((rec.overtimePay ?? 0) > 0) {
    items.push({
      label: 'Overtime Pay (1.5x)',
      amount: `$${rec.overtimePay.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
    });
  }
  if ((rec.allowancesPay ?? 0) > 0) {
    items.push({
      label: 'Shift Allowances',
      amount: `$${rec.allowancesPay.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
    });
  }
  if ((rec.reimbursementPay ?? 0) > 0) {
    items.push({
      label: 'Expense Reimbursements',
      amount: `$${rec.reimbursementPay.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
    });
  }
  return items;
}

export function printPayslipStatement(
  rec: PayrollRecordDto,
  orgName: string,
  taxRatePercent: number,
  benefitRatePercent: number
) {
  if (typeof window === 'undefined') return;
  const period = `${rec.year}-${String(rec.month).padStart(2, '0')}`;
  const earningRowsHtml = buildPayslipEarnings(rec)
    .map(
      (item) =>
        `<tr><td>${escapeHtml(item.label)}</td><td class="num">${escapeHtml(item.amount)}</td></tr>`
    )
    .join('');
  const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(orgName)} Payslip - ${escapeHtml(rec.employeeCode)} (${period})</title>
  <style>
    body { font-family: Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; color: #1B262C; margin: 40px; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #0F4C75; padding-bottom: 16px; margin-bottom: 24px; }
    .brand { font-size: 22px; font-weight: 700; color: #0F4C75; }
    .meta { font-size: 13px; color: #5E7583; margin-top: 4px; }
    .summary { background: #F4FAFE; border: 1px solid #CBE2F2; border-radius: 8px; padding: 16px 20px; display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px; }
    .net { font-size: 26px; font-weight: 800; color: #0F4C75; }
    table { width: 100%; border-collapse: collapse; margin-top: 12px; font-size: 14px; }
    th, td { text-align: left; padding: 10px 8px; border-bottom: 1px solid #E2E8F0; }
    th { font-size: 12px; text-transform: uppercase; color: #5E7583; }
    .num { text-align: right; font-variant-numeric: tabular-nums; }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <div class="brand">${escapeHtml(orgName)}</div>
      <div class="meta">Official Compensation Statement · ${period}</div>
    </div>
    <div style="text-align:right">
      <div><strong>${escapeHtml(rec.employeeName)}</strong> (${escapeHtml(rec.employeeCode)})</div>
      <div class="meta">${escapeHtml(rec.departmentName)} · Pay Date ${escapeHtml(rec.payDate.slice(0, 10))}</div>
    </div>
  </div>
  <div class="summary">
    <div>
      <div class="meta">Net Take-Home Pay</div>
      <div class="net">$${rec.netPay.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
    </div>
    <div><strong>Status:</strong> ${rec.isDisbursed ? 'Disbursed' : 'Processing'}</div>
  </div>
  <table>
    <thead><tr><th>Component</th><th class="num">Amount (USD)</th></tr></thead>
    <tbody>
      ${earningRowsHtml}
      <tr><td>Income Tax (${taxRatePercent}%)</td><td class="num">-$${rec.taxDeduction.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td></tr>
      <tr><td>Benefits &amp; PF (${benefitRatePercent}%)</td><td class="num">-$${rec.benefitDeduction.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td></tr>
      <tr><td><strong>Net Take-Home Pay</strong></td><td class="num"><strong>$${rec.netPay.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong></td></tr>
    </tbody>
  </table>
</body>
</html>`;

  const win = window.open('', '_blank', 'width=820,height=720');
  if (!win) return;
  win.document.open();
  win.document.write(html);
  win.document.close();
  win.focus();
  win.print();
}

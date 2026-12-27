import { describe, expect, it } from 'vitest';
import {
  VALID_HRMS_SECTIONS,
  buildPayslipEarnings,
  mapOrgTree,
  toHrmsStatus,
} from './hrmsHelpers';

describe('hrmsHelpers', () => {
  it('maps backend attendance strings to design-system HRMSStatus', () => {
    expect(toHrmsStatus('OnLeave')).toBe('on-leave');
    expect(toHrmsStatus('HalfDay')).toBe('half-day');
    expect(toHrmsStatus('Remote')).toBe('remote');
    expect(toHrmsStatus('Present')).toBe('present');
  });

  it('maps nested OrgNodeDto tree cleanly', () => {
    const tree = mapOrgTree([
      {
        id: '1',
        employeeCode: 'EMP-1',
        name: 'Elena Rostova',
        role: 'CEO',
        department: 'Executive',
        location: 'NYC',
        email: 'elena@oceanslate.io',
        status: 'Present',
        children: [
          {
            id: '2',
            employeeCode: 'EMP-2',
            name: 'Kenji Takahashi',
            role: 'VP Eng',
            department: 'Engineering',
            location: 'Remote',
            email: 'kenji@oceanslate.io',
            status: 'Remote',
            children: [],
          },
        ],
      },
    ]);

    expect(tree[0].status).toBe('online');
    expect(tree[0].children?.[0].status).toBe('away');
  });

  it('builds payslip earnings lines including overtime and reimbursements', () => {
    const items = buildPayslipEarnings({
      id: 'p1',
      employeeId: 'e1',
      employeeCode: 'EMP-1',
      employeeName: 'Aarav Mehta',
      departmentName: 'Engineering',
      year: 2026,
      month: 12,
      grossPay: 11000,
      overtimePay: 1000,
      reimbursementPay: 250,
      allowancesPay: 0,
      taxDeduction: 1800,
      benefitDeduction: 600,
      netPay: 8850,
      payDate: '2026-12-31',
      isDisbursed: true,
    });

    expect(items).toHaveLength(3);
    expect(items[0].label).toBe('Monthly Base Salary');
    expect(items[1].label).toBe('Overtime Pay (1.5x)');
    expect(items[2].label).toBe('Expense Reimbursements');
  });

  it('includes all enterprise modules in VALID_HRMS_SECTIONS', () => {
    expect(VALID_HRMS_SECTIONS.has('lifecycle')).toBe(true);
    expect(VALID_HRMS_SECTIONS.has('assets')).toBe(true);
    expect(VALID_HRMS_SECTIONS.has('helpdesk')).toBe(true);
    expect(VALID_HRMS_SECTIONS.has('benefits')).toBe(true);
  });
});

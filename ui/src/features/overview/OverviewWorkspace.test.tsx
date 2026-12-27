import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { OverviewWorkspace } from './OverviewWorkspace';

describe('OverviewWorkspace', () => {
  const dashboard = {
    activeEmployees: 12,
    pendingLeaveRequests: 2,
    monthlyPayrollTotal: 115000,
    byDepartment: [{ department: 'Engineering', headcount: 8 }],
    byAttendanceStatus: [{ status: 'Present', count: 10 }],
    byLocation: [{ location: 'NYC', headcount: 12 }],
  };

  const executiveAnalytics = {
    averageBaseSalary: 118000,
    averageTenureMonths: 14.2,
    inactiveEmployees: 1,
    openAssetsAssigned: 6,
    openTicketsCount: 2,
    payrollTrend: [
      { year: 2026, month: 11, periodLabel: '2026-11', grossPay: 110000, overtimePay: 2000, netPay: 85000 },
      { year: 2026, month: 12, periodLabel: '2026-12', grossPay: 115000, overtimePay: 2500, netPay: 89000 },
    ],
    departmentHeatmap: [
      { department: 'Engineering', activeHeadcount: 8, presentCount: 6, remoteCount: 2, onLeaveCount: 0, avgWeeklyHours: 8.2 },
    ],
    hiringFunnel: [{ stage: 'Applied', count: 4 }, { stage: 'Interview', count: 2 }],
    headcountSparkline: [7, 8, 9, 10, 11, 12],
  };

  it('switches between Operations Snapshot, Executive People Analytics, and Global Footprint', () => {
    render(
      <OverviewWorkspace
        dashboard={dashboard}
        executiveAnalytics={executiveAnalytics}
        globalFootprint={{
          totalActiveEmployees: 12,
          hubCount: 2,
          countryCount: 2,
          recommendedUtcHour: 14,
          recommendedOverlapHubs: 2,
          countries: [
            { countryCode: '840', countryLabel: 'United States', headcount: 7 },
            { countryCode: '826', countryLabel: 'United Kingdom', headcount: 5 },
          ],
          hubs: [
            {
              id: 'nyc',
              name: 'New York',
              countryCode: '840',
              countryLabel: 'United States',
              countryShort: 'US',
              region: 'americas',
              longitude: -74.006,
              latitude: 40.7128,
              utcOffset: -5,
              timezone: 'UTC-5',
              headcount: 7,
              remoteCount: 2,
              remotePercent: 29,
            },
            {
              id: 'london',
              name: 'London',
              countryCode: '826',
              countryLabel: 'United Kingdom',
              countryShort: 'UK',
              region: 'emea',
              longitude: -0.1276,
              latitude: 51.5072,
              utcOffset: 0,
              timezone: 'UTC+0',
              headcount: 5,
              remoteCount: 1,
              remotePercent: 20,
            },
          ],
        }}
        chartColors={['#0F4C75', '#3282B8', '#BBE1FA']}
        attendanceAvailability={{ pct: 92, workingCount: 11 }}
        geoData={{ countryValues: {}, hubs: [] }}
        flightRiskReport={{
          totalEvaluated: 1,
          criticalCount: 1,
          highCount: 0,
          moderateCount: 0,
          lowCount: 0,
          activeInterventionsCount: 0,
          predictedTurnoverRatePercent: 65,
          byDepartment: [{ departmentName: 'Engineering', headcount: 1, highOrCriticalCount: 1, averageRiskScore: 76 }],
          employees: [
            {
              employeeId: 'e1',
              employeeCode: 'EMP-1001',
              employeeName: 'Kenji Sato',
              roleTitle: 'Engineering Director',
              departmentName: 'Engineering',
              tenureMonths: 26,
              riskScore: 76,
              riskTier: 'Critical',
              primaryDriver: 'Compensation Review Lag',
              riskFactors: [{ factor: 'Compensation Review Lag', impactPoints: 24, detail: '16 months since last raise' }],
              recommendedAction: 'Schedule stay interview within 7 days.',
            },
          ],
        }}
      />
    );

    expect(screen.getByText('Active Employees')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: 'Executive People Analytics' }));
    expect(screen.getByText('Payroll & Overtime Cost Trend')).toBeInTheDocument();
    expect(screen.getByText('Department Attendance & Capacity Matrix')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: 'Global Footprint & Timezones' }));
    expect(screen.getByText('Peak Collaboration Hour')).toBeInTheDocument();
    expect(screen.getByText('2/2 hubs online @ 14:00 UTC')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: /Attrition & Flight Risk/i }));
    expect(screen.getByText('Kenji Sato')).toBeInTheDocument();
    expect(screen.getByText('Critical (76%)')).toBeInTheDocument();
  });
});

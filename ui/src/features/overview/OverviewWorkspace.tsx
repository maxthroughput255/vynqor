import { useState } from 'react';
import {
  BarChart,
  Button,
  Card,
  DonutChart,
  EmptyState,
  FlightRiskCard,
  GeoDistributionCard,
  HeatmapChart,
  LineChart,
  Modal,
  RadialGauge,
  SelectField,
  Sparkline,
  StatCard,
  Tabs,
  TextField,
  TimezoneCoverageMap,
  type GeoHubItem,
  type MapCountryDatum,
  type MapRegionPreset,
} from '@oceanslate/ui';
import type {
  DashboardSummaryDto,
  EmployeeFlightRiskDto,
  ExecutiveAnalyticsDto,
  FlightRiskReportDto,
  GlobalWorkforceFootprintDto,
} from '../../store/hrmsApi';
import { isoDateOffset } from '../../utils/hrmsHelpers';

interface OverviewWorkspaceProps {
  dashboard: DashboardSummaryDto;
  executiveAnalytics?: ExecutiveAnalyticsDto;
  globalFootprint?: GlobalWorkforceFootprintDto;
  flightRiskReport?: FlightRiskReportDto;
  canManageAttrition?: boolean;
  showAttritionRadar?: boolean;
  onScheduleStayInterview?: (emp: EmployeeFlightRiskDto) => void;
  onCreateRetentionPlan?: (
    emp: EmployeeFlightRiskDto,
    actionType: string,
    targetDate: string,
    notes: string
  ) => Promise<void> | void;
  onMarkRetained?: (interventionId: string) => void;
  onInspectEmployee?: (employeeId: string) => void;
  chartColors: readonly string[];
  attendanceAvailability: { pct: number; workingCount: number };
  geoData: { countryValues: Record<string, MapCountryDatum>; hubs: GeoHubItem[] };
}

export function OverviewWorkspace({
  dashboard,
  executiveAnalytics,
  globalFootprint,
  flightRiskReport,
  canManageAttrition = false,
  showAttritionRadar = true,
  onScheduleStayInterview,
  onCreateRetentionPlan,
  onMarkRetained,
  onInspectEmployee,
  chartColors,
  attendanceAvailability,
  geoData,
}: OverviewWorkspaceProps) {
  const [selectedUtcHour, setSelectedUtcHour] = useState<number>(
    globalFootprint?.recommendedUtcHour ?? 14
  );
  const [riskTierFilter, setRiskTierFilter] = useState<string>('All');
  const [planTarget, setPlanTarget] = useState<EmployeeFlightRiskDto | null>(null);
  const [planForm, setPlanForm] = useState({
    actionType: 'Stay Interview',
    targetDate: isoDateOffset(7),
    notes: '',
  });
  const [savingPlan, setSavingPlan] = useState(false);

  const filteredRiskEmployees = (flightRiskReport?.employees ?? []).filter(
    (e) => riskTierFilter === 'All' || e.riskTier === riskTierFilter
  );

  const handleSubmitRetentionPlan = async () => {
    if (!planTarget || !onCreateRetentionPlan) return;
    setSavingPlan(true);
    try {
      await onCreateRetentionPlan(planTarget, planForm.actionType, planForm.targetDate, planForm.notes);
      setPlanTarget(null);
      setPlanForm({ actionType: 'Stay Interview', targetDate: isoDateOffset(7), notes: '' });
    } finally {
      setSavingPlan(false);
    }
  };

  const liveCountryValues = globalFootprint?.countries.length
    ? Object.fromEntries(
        globalFootprint.countries.map((c) => [
          c.countryCode,
          { value: c.headcount, label: c.countryLabel },
        ])
      )
    : geoData.countryValues;

  const liveGeoHubs: GeoHubItem[] = globalFootprint?.hubs.length
    ? globalFootprint.hubs.map((h) => ({
        id: h.id,
        name: h.name,
        coordinates: [h.longitude, h.latitude] as [number, number],
        value: h.headcount,
        region: h.region as MapRegionPreset,
        timezone: h.timezone,
        remotePercent: h.remotePercent,
        subtitle: `${h.headcount} staff · ${h.remoteCount} remote`,
      }))
    : geoData.hubs;

  const timezoneHubs = globalFootprint?.hubs.length
    ? globalFootprint.hubs.map((h) => ({
        id: h.id,
        city: h.name,
        country: h.countryShort,
        utcOffset: h.utcOffset,
        headcount: h.headcount,
      }))
    : geoData.hubs.map((h) => ({
        id: h.id,
        city: h.name,
        country: h.timezone ?? 'UTC',
        utcOffset: 0,
        headcount: h.value,
      }));
  const heatmapRows = (executiveAnalytics?.departmentHeatmap ?? []).map((row) => {
    const total = Math.max(row.activeHeadcount, 1);
    return {
      label: row.department,
      values: [
        Math.round((row.presentCount / total) * 100),
        Math.round((row.remoteCount / total) * 100),
        Math.round((row.onLeaveCount / total) * 100),
        Math.min(100, Math.round((row.avgWeeklyHours / 10) * 100)),
      ],
    };
  });

  const payrollTrend = executiveAnalytics?.payrollTrend ?? [];
  const hiringFunnel = executiveAnalytics?.hiringFunnel ?? [];

  return (
    <Tabs
      variant="underline"
      items={[
        {
          id: 'snapshot',
          label: 'Operations Snapshot',
          content: (
            <div className="d-flex flex-column gap-4 pt-3">
              <div className="row g-3">
                <div className="col-12 sm:col-4">
                  <StatCard
                    label="Active Employees"
                    value={dashboard.activeEmployees}
                    delta="Current headcount"
                    deltaDirection="up"
                    tone="primary"
                  />
                </div>
                <div className="col-12 sm:col-4">
                  <StatCard
                    label="Pending Leave Requests"
                    value={dashboard.pendingLeaveRequests}
                    delta="Action required"
                    deltaDirection="neutral"
                    tone="info"
                  />
                </div>
                <div className="col-12 sm:col-4">
                  <StatCard
                    label="Monthly Payroll Total"
                    value={`$${dashboard.monthlyPayrollTotal.toLocaleString()}`}
                    delta="Gross monthly"
                    deltaDirection="up"
                    tone="secondary"
                  />
                </div>
              </div>

              <div className="row g-3 align-items-stretch">
                <div className="col-12 xl:col-6">
                  <BarChart
                    title="Headcount by Department"
                    subtitle="Active staff across departments"
                    height={250}
                    className="h-100"
                    categories={dashboard.byDepartment.map((d) => d.department)}
                    series={[
                      {
                        id: 'headcount',
                        label: 'Employees',
                        color: chartColors[0],
                        data: dashboard.byDepartment.map((d) => d.headcount),
                      },
                    ]}
                  />
                </div>
                <div className="col-12 xl:col-4">
                  <DonutChart
                    title="Attendance Distribution"
                    subtitle="Current status breakdown"
                    centerValue={dashboard.activeEmployees}
                    centerLabel="Active"
                    className="h-100"
                    segments={dashboard.byAttendanceStatus.map((s, idx) => ({
                      id: s.status,
                      label: s.status,
                      value: s.count,
                      color: chartColors[idx % chartColors.length],
                    }))}
                  />
                </div>
                <div className="col-12 xl:col-2">
                  <Card title="Availability" subtitle="Working today" className="h-100">
                    <div className="d-flex flex-column align-items-center justify-content-center py-2">
                      <RadialGauge
                        value={attendanceAvailability.pct}
                        label="Active Coverage"
                        subtitle={`${attendanceAvailability.workingCount} of ${dashboard.activeEmployees} working`}
                        tone="primary"
                        size={128}
                      />
                    </div>
                  </Card>
                </div>
              </div>

              {geoData.hubs.length > 0 && (
                <GeoDistributionCard
                  title="Global Workforce Distribution"
                  subtitle="Active team members by office and remote hub"
                  countryValues={geoData.countryValues}
                  hubs={geoData.hubs}
                />
              )}
            </div>
          ),
        },
        {
          id: 'executive',
          label: 'Executive People Analytics',
          content: (
            <div className="d-flex flex-column gap-4 pt-3">
              <div className="row g-3">
                <div className="col-12 md:col-6 lg:col-3">
                  <Card className="h-100">
                    <div className="d-flex align-items-center justify-content-between gap-2">
                      <div>
                        <div className="small" style={{ color: 'var(--fg-3)' }}>
                          Headcount 6-Month Trend
                        </div>
                        <div className="fs-4 fw-bold mt-1">{dashboard.activeEmployees}</div>
                      </div>
                      <Sparkline
                        data={
                          executiveAnalytics?.headcountSparkline.length
                            ? executiveAnalytics.headcountSparkline
                            : [dashboard.activeEmployees]
                        }
                        variant="line"
                        tone="primary"
                        ariaLabel="Six month headcount trend"
                      />
                    </div>
                  </Card>
                </div>
                <div className="col-12 md:col-6 lg:col-3">
                  <StatCard
                    label="Avg. Base Salary"
                    value={`$${Math.round(executiveAnalytics?.averageBaseSalary ?? 0).toLocaleString()}`}
                    helperText="Annualized active compensation"
                    tone="secondary"
                  />
                </div>
                <div className="col-12 md:col-6 lg:col-3">
                  <StatCard
                    label="Avg. Tenure"
                    value={`${executiveAnalytics?.averageTenureMonths ?? 0} mo`}
                    helperText={`${executiveAnalytics?.inactiveEmployees ?? 0} separated staff`}
                    tone="info"
                  />
                </div>
                <div className="col-12 md:col-6 lg:col-3">
                  <StatCard
                    label="Active Ops Load"
                    value={`${executiveAnalytics?.openAssetsAssigned ?? 0} / ${executiveAnalytics?.openTicketsCount ?? 0}`}
                    helperText="Issued devices / open HR tickets"
                    tone="primary"
                  />
                </div>
              </div>

              <div className="row g-3 align-items-stretch">
                <div className="col-12 xl:col-7">
                  {payrollTrend.length > 0 ? (
                    <LineChart
                      title="Payroll & Overtime Cost Trend"
                      subtitle="Monthly gross, overtime, and net disbursement across processed runs"
                      className="h-100"
                      height={260}
                      labels={payrollTrend.map((p) => p.periodLabel)}
                      valueFormatter={(v) => `$${Math.round(v).toLocaleString()}`}
                      series={[
                        {
                          id: 'gross',
                          label: 'Gross Pay',
                          color: chartColors[0],
                          data: payrollTrend.map((p) => p.grossPay),
                        },
                        {
                          id: 'net',
                          label: 'Net Pay',
                          color: chartColors[1] ?? '#3282B8',
                          data: payrollTrend.map((p) => p.netPay),
                        },
                      ]}
                    />
                  ) : (
                    <Card title="Payroll & Overtime Cost Trend" className="h-100">
                      <EmptyState
                        title="No payroll runs recorded yet"
                        description="Run a monthly payroll batch to plot compensation spend over time."
                      />
                    </Card>
                  )}
                </div>

                <div className="col-12 xl:col-5">
                  {hiringFunnel.length > 0 ? (
                    <BarChart
                      title="ATS Recruitment Funnel"
                      subtitle="Active candidates across hiring stages"
                      height={260}
                      className="h-100"
                      categories={hiringFunnel.map((s) => s.stage)}
                      series={[
                        {
                          id: 'candidates',
                          label: 'Candidates',
                          color: chartColors[2] ?? '#3282B8',
                          data: hiringFunnel.map((s) => s.count),
                        },
                      ]}
                    />
                  ) : (
                    <Card title="ATS Recruitment Funnel" className="h-100">
                      <EmptyState
                        title="No active candidates"
                        description="Candidate stage conversions will appear once hiring pipelines are populated."
                      />
                    </Card>
                  )}
                </div>
              </div>

              {heatmapRows.length > 0 && (
                <HeatmapChart
                  title="Department Attendance & Capacity Matrix"
                  subtitle="Normalized percentage breakdown across on-site presence, remote work, leave, and shift utilization"
                  columns={['On-Site %', 'Remote %', 'On Leave %', 'Shift Load %']}
                  rows={heatmapRows}
                  maxValue={100}
                  valueFormatter={(v) => `${v}%`}
                />
              )}
            </div>
          ),
        },
        {
          id: 'footprint',
          label: 'Global Footprint & Timezones',
          content: (
            <div className="d-flex flex-column gap-4 pt-3">
              <div className="row g-3">
                <div className="col-12 md:col-4">
                  <StatCard
                    label="Active Hubs & Remote Centers"
                    value={globalFootprint?.hubCount ?? liveGeoHubs.length}
                    helperText="Operational workforce locations"
                    tone="primary"
                  />
                </div>
                <div className="col-12 md:col-4">
                  <StatCard
                    label="Countries Represented"
                    value={globalFootprint?.countryCount ?? Object.keys(liveCountryValues).length}
                    helperText="Active legal and regional footprints"
                    tone="secondary"
                  />
                </div>
                <div className="col-12 md:col-4">
                  <StatCard
                    label="Peak Collaboration Hour"
                    value={`${globalFootprint?.recommendedUtcHour ?? 14}:00 UTC`}
                    helperText={`${globalFootprint?.recommendedOverlapHubs ?? liveGeoHubs.length} hub(s) in standard work hours`}
                    tone="info"
                  />
                </div>
              </div>

              {liveGeoHubs.length > 0 && (
                <GeoDistributionCard
                  title="Global Workforce Distribution"
                  subtitle="Interactive geographic distribution by office hub and remote percentage"
                  countryValues={liveCountryValues}
                  hubs={liveGeoHubs}
                />
              )}

              {timezoneHubs.length > 0 && (
                <TimezoneCoverageMap
                  hubs={timezoneHubs}
                  highlightUtcHour={selectedUtcHour}
                  onSelectUtcHour={setSelectedUtcHour}
                  title="Distributed Team Timezone Overlap"
                  subtitle="Click any UTC hour header below to inspect live collaboration coverage across hubs"
                />
              )}
            </div>
          ),
        },
        ...(showAttritionRadar
          ? [
              {
                id: 'flight-risk',
                label: `Attrition & Flight Risk (${(flightRiskReport?.criticalCount ?? 0) + (flightRiskReport?.highCount ?? 0)})`,
                content: (
            <div className="d-flex flex-column gap-4 pt-3">
              <div className="row g-3">
                <div className="col-12 sm:col-6 xl:col-3">
                  <StatCard
                    label="At-Risk Employees"
                    value={(flightRiskReport?.criticalCount ?? 0) + (flightRiskReport?.highCount ?? 0)}
                    helperText={`${flightRiskReport?.criticalCount ?? 0} critical · ${flightRiskReport?.highCount ?? 0} high risk`}
                    tone={(flightRiskReport?.criticalCount ?? 0) > 0 ? 'danger' : 'warning'}
                  />
                </div>
                <div className="col-12 sm:col-6 xl:col-3">
                  <StatCard
                    label="Predicted 90-Day Turnover"
                    value={`${flightRiskReport?.predictedTurnoverRatePercent ?? 0}%`}
                    helperText="Weighted workforce probability"
                    tone="info"
                  />
                </div>
                <div className="col-12 sm:col-6 xl:col-3">
                  <StatCard
                    label="Active Retention Plans"
                    value={flightRiskReport?.activeInterventionsCount ?? 0}
                    helperText="Stay interviews & actions"
                    tone="primary"
                  />
                </div>
                <div className="col-12 sm:col-6 xl:col-3">
                  <StatCard
                    label="Stable / Low Risk"
                    value={flightRiskReport?.lowCount ?? 0}
                    helperText={`Out of ${flightRiskReport?.totalEvaluated ?? 0} evaluated staff`}
                    tone="success"
                  />
                </div>
              </div>

              {(flightRiskReport?.byDepartment ?? []).length > 0 && (
                <BarChart
                  title="Average Flight Risk by Department"
                  subtitle="Multi-factor attrition risk score across active teams (0–100 scale)"
                  height={240}
                  categories={(flightRiskReport?.byDepartment ?? []).map((d) => d.departmentName)}
                  series={[
                    {
                      id: 'avg-risk',
                      label: 'Avg Risk Score',
                      color: chartColors[1] ?? '#0F4C75',
                      data: (flightRiskReport?.byDepartment ?? []).map((d) => d.averageRiskScore),
                    },
                  ]}
                />
              )}

              <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
                <div className="small" style={{ color: 'var(--fg-2)' }}>
                  Ranked by predicted resignation probability using pay stagnation, overtime load, coaching cadence, and talent retention flags.
                </div>
                <div style={{ minWidth: '12rem' }}>
                  <SelectField
                    controlSize="sm"
                    label="Filter Risk Tier"
                    value={riskTierFilter}
                    onChange={(e) => setRiskTierFilter(e.target.value)}
                    options={[
                      { value: 'All', label: 'All Risk Tiers' },
                      { value: 'Critical', label: 'Critical (>=70%)' },
                      { value: 'High', label: 'High (50–69%)' },
                      { value: 'Moderate', label: 'Moderate (30–49%)' },
                      { value: 'Low', label: 'Low (<30%)' },
                    ]}
                  />
                </div>
              </div>

              {filteredRiskEmployees.length === 0 ? (
                <EmptyState
                  title="No employees in this risk tier"
                  description="Switch filters to inspect predicted attrition signals across active employees."
                />
              ) : (
                <div className="row g-3">
                  {filteredRiskEmployees.map((emp) => (
                    <div key={emp.employeeId} className="col-12 lg:col-6">
                      <FlightRiskCard
                        employeeName={emp.employeeName}
                        employeeCode={emp.employeeCode}
                        roleTitle={emp.roleTitle}
                        departmentName={emp.departmentName}
                        tenureMonths={emp.tenureMonths}
                        riskScore={emp.riskScore}
                        riskTier={emp.riskTier}
                        primaryDriver={emp.primaryDriver}
                        riskFactors={emp.riskFactors}
                        recommendedAction={emp.recommendedAction}
                        activeInterventionSummary={emp.activeInterventionSummary}
                        activeInterventionStatus={emp.activeInterventionStatus}
                        onScheduleStayInterview={
                          canManageAttrition && onScheduleStayInterview
                            ? () => onScheduleStayInterview(emp)
                            : undefined
                        }
                        onLogRetentionPlan={
                          canManageAttrition && onCreateRetentionPlan
                            ? () => {
                                setPlanTarget(emp);
                                setPlanForm({
                                  actionType: 'Compensation Adjustment',
                                  targetDate: isoDateOffset(14),
                                  notes: `Follow up on ${emp.primaryDriver}`,
                                });
                              }
                            : undefined
                        }
                        onMarkRetained={
                          canManageAttrition && emp.activeInterventionId && onMarkRetained
                            ? () => onMarkRetained(emp.activeInterventionId!)
                            : undefined
                        }
                        onViewProfile={
                          onInspectEmployee ? () => onInspectEmployee(emp.employeeId) : undefined
                        }
                      />
                    </div>
                  ))}
                </div>
              )}

              <Modal
                open={Boolean(planTarget)}
                onClose={() => setPlanTarget(null)}
                size="md"
                headerTone="primary"
                title="Create Retention Action Plan"
                subtitle={planTarget ? `${planTarget.employeeName} · ${planTarget.riskScore}% Risk` : ''}
                footer={
                  <>
                    <Button size="sm" variant="subtle" tone="secondary" onClick={() => setPlanTarget(null)}>
                      Cancel
                    </Button>
                    <Button size="sm" tone="primary" loading={savingPlan} onClick={() => void handleSubmitRetentionPlan()}>
                      Save Retention Plan
                    </Button>
                  </>
                }
              >
                <div className="d-flex flex-column gap-3">
                  <SelectField
                    controlSize="sm"
                    label="Retention Intervention"
                    value={planForm.actionType}
                    onChange={(e) => setPlanForm((p) => ({ ...p, actionType: e.target.value }))}
                    options={[
                      { value: 'Stay Interview', label: 'Stay Interview' },
                      { value: 'Compensation Adjustment', label: 'Compensation Adjustment' },
                      { value: 'Workload Rebalance', label: 'Workload Rebalance' },
                      { value: 'Role Mobility / Transfer', label: 'Role Mobility / Transfer' },
                      { value: 'Mentorship Pairing', label: 'Mentorship Pairing' },
                    ]}
                  />
                  <TextField
                    controlSize="sm"
                    label="Target Completion Date"
                    type="date"
                    value={planForm.targetDate}
                    onChange={(e) => setPlanForm((p) => ({ ...p, targetDate: e.target.value }))}
                  />
                  <TextField
                    controlSize="sm"
                    label="Action Plan Notes"
                    value={planForm.notes}
                    onChange={(e) => setPlanForm((p) => ({ ...p, notes: e.target.value }))}
                  />
                </div>
              </Modal>
            </div>
                ),
              },
            ]
          : []),
      ]}
    />
  );
}

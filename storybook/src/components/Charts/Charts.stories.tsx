import type { Meta, StoryObj } from '@storybook/react-vite';
import { BarChart } from './BarChart';
import { DonutChart } from './DonutChart';
import { HeatmapChart } from './HeatmapChart';
import { LineChart } from './LineChart';
import { RadialGauge } from './RadialGauge';
import { Sparkline } from './Sparkline';

const meta: Meta<typeof BarChart> = {
  title: 'Data Visualization/Charts',
  component: BarChart,
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof BarChart>;

export const BarCharts: Story = {
  render: () => (
    <div className="d-flex flex-column gap-4">
      <BarChart
        title="Hiring vs. Attrition by Quarter (Grouped)"
        subtitle="FY 2026 Workforce Movement"
        categories={['Q1', 'Q2', 'Q3', 'Q4']}
        series={[
          { id: 'hires', label: 'New Hires', data: [42, 58, 51, 64] },
          { id: 'exits', label: 'Attrition', data: [14, 18, 12, 11] },
        ]}
      />

      <BarChart
        title="Department Headcount by Work Mode (Stacked Horizontal)"
        subtitle="On-site, Hybrid & Remote Breakdown"
        orientation="horizontal"
        stacked
        categories={['Engineering', 'Product & Design', 'HR & Talent', 'Finance', 'Operations']}
        series={[
          { id: 'onsite', label: 'On-site', data: [65, 22, 18, 28, 34] },
          { id: 'hybrid', label: 'Hybrid', data: [120, 44, 30, 26, 20] },
          { id: 'remote', label: 'Remote', data: [95, 36, 16, 10, 12] },
        ]}
      />
    </div>
  ),
};

export const LineAndAreaCharts: Story = {
  render: () => (
    <LineChart
      title="Monthly Attendance & Remote Check-in Rate"
      subtitle="Percentage of active workforce logging daily attendance"
      labels={['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']}
      targetValue={95}
      targetLabel="95% SLA Target"
      valueFormatter={(v) => `${v}%`}
      series={[
        { id: 'overall', label: 'Overall Attendance', data: [93, 94, 96, 95, 97, 96] },
        { id: 'remote', label: 'Remote Check-in', data: [89, 91, 93, 94, 95, 95] },
      ]}
    />
  ),
};

export const DonutAndPieCharts: Story = {
  render: () => (
    <div className="row g-3">
      <div className="col-12 lg:col-6">
        <DonutChart
          title="Workforce Employment Mix"
          subtitle="Active contracts across 1,284 employees"
          centerValue="1,284"
          centerLabel="Total Staff"
          segments={[
            { id: 'ft', label: 'Full-Time', value: 980 },
            { id: 'contractor', label: 'Contractors', value: 194 },
            { id: 'intern', label: 'Interns & Co-ops', value: 68 },
            { id: 'parttime', label: 'Part-Time', value: 42 },
          ]}
        />
      </div>
      <div className="col-12 lg:col-6">
        <DonutChart
          variant="pie"
          title="Leave Days Used by Category"
          subtitle="FY 2026 Distribution"
          valueFormatter={(v) => `${v}d`}
          segments={[
            { id: 'annual', label: 'Annual PTO', value: 412 },
            { id: 'sick', label: 'Sick & Wellness', value: 148 },
            { id: 'parental', label: 'Parental Leave', value: 96 },
            { id: 'study', label: 'Learning & Sabbatical', value: 44 },
          ]}
        />
      </div>
    </div>
  ),
};

export const GaugesAndSparklines: Story = {
  render: () => (
    <div className="d-flex flex-column gap-4">
      <div className="card">
        <div className="card-header fw-bold">Radial Completion Gauges</div>
        <div className="card-body d-flex flex-wrap justify-content-around gap-4">
          <RadialGauge value={88} label="Onboarding Completion" subtitle="42 hires" tone="primary" />
          <RadialGauge value={96} label="Attendance Compliance" subtitle="Today" tone="secondary" />
          <RadialGauge value={74} label="Q4 Review Cycles" subtitle="In progress" tone="info" />
          <RadialGauge value={100} label="Payroll Readiness" subtitle="Verified" tone="success" />
        </div>
      </div>

      <div className="card">
        <div className="card-header fw-bold">Inline Sparklines (Line & Mini-Bar)</div>
        <div className="card-body d-flex flex-wrap align-items-center gap-5">
          <div className="d-flex align-items-center gap-3">
            <div>
              <div className="small fw-semibold">Hiring Velocity</div>
              <div className="fw-bold fs-5">+18%</div>
            </div>
            <Sparkline data={[12, 16, 14, 21, 24, 28]} tone="primary" />
          </div>
          <div className="d-flex align-items-center gap-3">
            <div>
              <div className="small fw-semibold">Daily Leave Volume</div>
              <div className="fw-bold fs-5">19 avg</div>
            </div>
            <Sparkline data={[24, 18, 22, 15, 19, 14]} variant="bar" tone="secondary" />
          </div>
        </div>
      </div>
    </div>
  ),
};

export const AttendanceHeatmap: Story = {
  render: () => (
    <HeatmapChart
      title="Weekly Team Attendance Heatmap"
      subtitle="Daily presence & remote check-in percentage per department"
      columns={['Mon', 'Tue', 'Wed', 'Thu', 'Fri']}
      rows={[
        { label: 'Engineering', values: [96, 98, 97, 95, 89] },
        { label: 'Product & Design', values: [94, 95, 92, 91, 84] },
        { label: 'HR & Talent', values: [98, 99, 97, 96, 93] },
        { label: 'Finance', values: [97, 96, 95, 94, 90] },
        { label: 'Support Ops', values: [91, 93, 94, 92, 86] },
      ]}
    />
  ),
};

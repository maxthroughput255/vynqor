import type { Meta, StoryObj } from '@storybook/react-vite';
import { BarChart } from '../components/Charts/BarChart';
import { DonutChart } from '../components/Charts/DonutChart';
import { HeatmapChart } from '../components/Charts/HeatmapChart';
import { LineChart } from '../components/Charts/LineChart';
import { RadialGauge } from '../components/Charts/RadialGauge';
import { Sparkline } from '../components/Charts/Sparkline';
import { StatCard } from '../components/StatCard/StatCard';

const HRMSAnalyticsDashboard = () => {
  return (
    <div className="d-flex flex-column gap-4">
      <div>
        <span className="badge badge-subtle theme-primary rounded-pill mb-2">
          Workforce Analytics · Q4 2026
        </span>
        <h2 className="fw-extrabold mb-1">HRMS Executive Analytics</h2>
        <p className="small mb-0" style={{ color: 'var(--fg-2)' }}>
          Interactive SVG visualizations styled with Inter and the Ocean Slate palette.
        </p>
      </div>

      <div className="row g-3">
        <div className="col-12 sm:col-6 xl:col-3">
          <StatCard
            label="Total Workforce"
            value="1,284"
            delta="+6.4% YoY"
            deltaDirection="up"
            tone="primary"
            helperText={<Sparkline data={[1140, 1175, 1198, 1225, 1252, 1284]} tone="primary" width={160} height={28} />}
          />
        </div>
        <div className="col-12 sm:col-6 xl:col-3">
          <StatCard
            label="Monthly Payroll Run"
            value="$4.82M"
            delta="+2.1%"
            deltaDirection="neutral"
            tone="secondary"
            helperText={<Sparkline data={[4.5, 4.55, 4.62, 4.71, 4.75, 4.82]} variant="bar" tone="secondary" width={160} height={28} />}
          />
        </div>
        <div className="col-12 sm:col-6 xl:col-3">
          <StatCard
            label="Attendance Rate"
            value="96.2%"
            delta="+1.4%"
            deltaDirection="up"
            tone="info"
            helperText="Target SLA: 95.0%"
          />
        </div>
        <div className="col-12 sm:col-6 xl:col-3">
          <StatCard
            label="Open Requisitions"
            value="34"
            delta="12 in final round"
            deltaDirection="neutral"
            tone="inverse"
            helperText="Avg time-to-hire: 24 days"
          />
        </div>
      </div>

      <div className="row g-3">
        <div className="col-12 xl:col-7">
          <LineChart
            title="Headcount Growth vs. Target"
            subtitle="6-month rolling active employee trend"
            labels={['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']}
            targetValue={1300}
            targetLabel="Year-end Goal (1,300)"
            series={[
              { id: 'active', label: 'Active Employees', data: [1140, 1175, 1198, 1225, 1252, 1284] },
              { id: 'budgeted', label: 'Approved Budget', data: [1160, 1190, 1220, 1245, 1275, 1300] },
            ]}
          />
        </div>
        <div className="col-12 xl:col-5">
          <DonutChart
            title="Workforce by Employment Type"
            subtitle="Distribution as of Dec 2026"
            centerValue="1,284"
            centerLabel="Employees"
            segments={[
              { id: 'ft', label: 'Full-Time', value: 980 },
              { id: 'ct', label: 'Contractors', value: 194 },
              { id: 'in', label: 'Interns', value: 68 },
              { id: 'pt', label: 'Part-Time', value: 42 },
            ]}
          />
        </div>
      </div>

      <div className="row g-3">
        <div className="col-12 xl:col-7">
          <BarChart
            title="Department Hiring & Attrition"
            subtitle="Q4 2026 Breakdown"
            categories={['Eng', 'Product', 'HR', 'Finance', 'Sales']}
            series={[
              { id: 'hires', label: 'Hires', data: [28, 12, 8, 6, 16] },
              { id: 'exits', label: 'Exits', data: [5, 3, 1, 2, 4] },
            ]}
          />
        </div>
        <div className="col-12 xl:col-5">
          <div className="card h-100">
            <div className="card-header fw-bold">HR Operations Readiness</div>
            <div className="card-body d-flex flex-wrap align-items-center justify-content-around gap-3">
              <RadialGauge value={92} label="Performance Reviews" tone="primary" />
              <RadialGauge value={84} label="Onboarding Tasks" tone="secondary" />
              <RadialGauge value={100} label="Payroll Compliance" tone="success" />
            </div>
          </div>
        </div>
      </div>

      <HeatmapChart
        title="Weekly Attendance Heatmap"
        subtitle="Department check-in rate Monday–Friday"
        columns={['Mon', 'Tue', 'Wed', 'Thu', 'Fri']}
        rows={[
          { label: 'Engineering', values: [96, 98, 97, 95, 89] },
          { label: 'HR & Talent', values: [98, 99, 97, 96, 93] },
          { label: 'Product & Design', values: [94, 95, 92, 91, 84] },
          { label: 'Finance & Payroll', values: [97, 96, 95, 94, 90] },
        ]}
      />
    </div>
  );
};

const meta: Meta<typeof HRMSAnalyticsDashboard> = {
  title: 'HRMS/Workforce Analytics',
  component: HRMSAnalyticsDashboard,
  parameters: {
    layout: 'padded',
  },
};

export default meta;
type Story = StoryObj<typeof HRMSAnalyticsDashboard>;

export const ExecutiveDashboard: Story = {};

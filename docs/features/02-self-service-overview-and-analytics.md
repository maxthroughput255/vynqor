# 02 · Self-Service Workspace, Executive Analytics & Flight Risk Radar

## 1. Scope & Ownership

- **Routes**: `/my-workspace`, `/overview`
- **Tenant Module Gate**: Always available (`Core`); Attrition tab requires `Attrition Radar` enabled
- **RBAC Permissions**:
  - `/my-workspace`: Any authenticated user with linked `employeeId` (fallback landing page for employees without org analytics permissions)
  - `/overview`: `employees.manage`, `departments.manage`, `leaves.approve`, `payroll.view`, `payroll.run`, `policy.manage`, `users.manage`, `roles.manage`, or `audit.view`
- **Backend Controllers**: `AnalyticsController` (`api/analytics`), `NotificationsController` (`api/notifications`), `LettersController` (`api/letters`), `HrmsNotificationsHub` (`/hubs/notifications`)
- **Application Layer**:
  - [AnalyticsFeatures.cs](../../api/src/Hrms.Application/Features/Analytics/AnalyticsFeatures.cs)
  - [GlobalFootprintFeatures.cs](../../api/src/Hrms.Application/Features/Analytics/GlobalFootprintFeatures.cs)
  - [FlightRiskFeatures.cs](../../api/src/Hrms.Application/Features/Analytics/FlightRiskFeatures.cs)
  - [NotificationFeatures.cs](../../api/src/Hrms.Application/Features/Notifications/NotificationFeatures.cs)
  - [LetterFeatures.cs](../../api/src/Hrms.Application/Features/Letters/LetterFeatures.cs)
  - `ComplianceMonitorHostedService.cs` (`Hrms.Infrastructure`)
- **Frontend**: [MyWorkspaceView.tsx](../../ui/src/features/my-workspace/MyWorkspaceView.tsx), [OverviewWorkspace.tsx](../../ui/src/features/overview/OverviewWorkspace.tsx), [useRealtimeNotifications.ts](../../ui/src/hooks/useRealtimeNotifications.ts)

---

## 2. Functional Capabilities & Business Rules

### 2.1 Employee Self-Service (`/my-workspace`)
- Aggregates personal daily attendance status (Quick **Clock In** / **Clock Out** buttons with work mode selector), Annual & Sick leave balances, pending leave summary, onboarding task progress bar, personal payslips list, and quick **Request Leave** / **Employment Verification Letter** / **Account & Security Drawer** shortcuts.
- Shows live tenant `CompanyAnnouncements`.

### 2.2 Executive People Analytics (`/overview` — 4 Sub-Tabs)
1. **Operations Snapshot (`snapshot`)**:
   - Real-time KPI strip: Active Employees, Pending Leave Requests, Monthly Payroll Total (`StatCard`), Headcount by Department (`BarChart`), Attendance Distribution (`DonutChart`), Working Today coverage (`RadialGauge`), and Workforce by Location summary (`GeoDistributionCard` / `WorldMap`).
2. **Executive People Analytics (`executive`)**:
   - Monthly payroll trend (`LineChart`: Gross Pay vs Net Pay), Department Attendance & Hours Matrix (`HeatmapChart`), and Recruitment Funnel stages (`BarChart` + `Sparkline` trend indicators).
3. **Global Footprint & Timezones (`footprint`)**:
   - Interactive world hub distribution resolved by employee city/location metadata (`GlobalFootprintFeatures`, using `e.AttendanceStatus = 'Remote'` string comparison) plus UTC hour overlap scrubber (`TimezoneCoverageMap`) for distributed coordination.
4. **Attrition & Flight Risk (`flight-risk`)**:
   - Multi-factor attrition prediction scoring (`0–100`) per active employee using pay stagnation, overtime/shift hours, 1:1 coaching recency, PIP/merit signals, and tenure risk.
   - Groups staff into risk tiers (`Critical >=70%`, `High 50-69%`, `Moderate 30-49%`, `Low <30%`), ranks department averages, and lets managers/HR trigger persisted `AttritionIntervention` retention plans (**Stay Interview**, **Compensation Adjustment**, **Workload Rebalance**, **Role Mobility / Transfer**, **Mentorship Pairing**) directly from each `FlightRiskCard` (`POST /api/analytics/flight-risk/interventions`, `PATCH /api/analytics/flight-risk/interventions/{id}`).

### 2.3 Notifications, Compliance Sweeps & Verification Letters
- **Real-Time SignalR Feed (`/hubs/notifications`)**: Subscribes authenticated users into `tenant:{TenantId}` SignalR groups; `ComplianceMonitorHostedService` periodically scans expiring documents, overdue leave SLAs, and incomplete onboarding milestones across active tenants without duplicates (`DedupeKey`).
- **On-Demand Print Letters (`LettersController`)**: Generates formatted HTML Employment Verification letters (`GET /api/letters/employment-verification/{employeeId}`) and Offer Letters (`GET /api/letters/offer/{candidateId}`).

---

## 3. API Endpoints & Domain Models

- **Endpoints**:
  - `GET /api/analytics/dashboard`, `GET /api/analytics/executive`, `GET /api/analytics/global-footprint`, `POST /api/analytics/offboarding-impact`
  - `GET /api/analytics/flight-risk`, `POST /api/analytics/flight-risk/interventions`, `PATCH /api/analytics/flight-risk/interventions/{id}`
  - `GET /api/notifications`, `POST /api/notifications/{id}/read`, `POST /api/notifications/read-all`, `DELETE /api/notifications/{id}`, `POST /api/notifications/compliance-sweep`
  - `GET /api/letters/employment-verification/{employeeId}`, `GET /api/letters/offer/{candidateId}`
- **Primary Entities**: `AttritionIntervention`, `WorkspaceNotification`, `Employee`, `AttendanceLog`, `LeaveRequest`, `PayrollRecord`, `CandidateApplication`.

---

## 4. Product Screenshots

### Operations Snapshot (`/overview`)
![Operations Snapshot](../screenshots/02-overview-analytics/overview-snapshot.png)

### Executive People Analytics (`/overview` → Executive Tab)
![Executive People Analytics](../screenshots/02-overview-analytics/overview-executive.png)

### Global Workforce Footprint & Timezone Overlap
![Global Footprint & Timezones](../screenshots/02-overview-analytics/overview-footprint.png)

### Predictive Attrition & Flight Risk Radar
![Attrition & Flight Risk Radar](../screenshots/02-overview-analytics/overview-flight-risk.png)

### Employee Self-Service (`/my-workspace`)
![Employee Self-Service](../screenshots/02-overview-analytics/my-workspace.png)

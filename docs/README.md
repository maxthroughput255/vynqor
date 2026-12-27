# Vynqor Product & Engineering Documentation

> Authoritative technical and product manual for **Vynqor** (`vynqor` — `storybook/`, `api/`, `ui/`), complete with verified Playwright screenshots (`docs/screenshots/`) and architecture references so contributors and AI coding agents can ship new capabilities safely.

---

## 1. Monorepo Architecture Overview

| Workspace | Stack & Role | Dev Port |
| --- | --- | --- |
| `storybook/` | `@oceanslate/ui` Bootstrap 6.0 design system, SCSS palettes, Lucide icons, DataGrid, Charts, Maps, PolicyRuleBuilder | `http://127.0.0.1:6006` |
| `api/` | `.NET 10` Clean Architecture Web API (`Hrms.Domain`, `Hrms.Application`, `Hrms.Infrastructure`, `Hrms.Api`, `Hrms.Application.Tests`), CQRS (EF Core writes + Dapper reads), SQL Server `TestDB` with Windows Auth & Row-Level Security, Azurite Blob Storage, SignalR (`/hubs/notifications`), Microsoft RulesEngine | `http://localhost:5022` |
| `ui/` | React 19 + TypeScript + Redux Toolkit (`uiSlice`, `authSlice`) + RTK Query (`hrmsApi.ts`) + React Router | `http://localhost:5173` |

### Core Cross-Cutting Invariants

1. **Multi-Tenant Isolation**:
   - Every `TenantScopedEntity` (`ITenantScoped`) is isolated simultaneously by EF Core global query filters (`HrmsWriteDbContext`) and SQL Server Row-Level Security (`sec.TenantIsolationPolicy` via `TenantSessionContextInterceptor` & `SqlConnectionFactory` using `SESSION_CONTEXT('TenantId')`).
   - Azurite blobs namespace keys by `{tenantSlug}/avatars/...`, `{tenantSlug}/employees/...`, `{tenantSlug}/expenses/...`, and `{tenantSlug}/candidates/...`.
   - Platform accounts (`IsPlatformAdmin = true`, slug `platform`) authenticate against the Platform Portal and cannot escalate from tenant roles (`platform.tenants.manage` is excluded from `PermissionCatalog.All`).
2. **Design System First (`@oceanslate/ui`)**:
   - Always use Bootstrap 6.0 colon responsive utilities (`sm:col-6`, `xl:col-3`, `md:p-4`), never BS5 hyphen classes (`col-sm-6`).
   - Business-only UI copy in `ui/`: never expose `SQL Server`, `TestDB`, `EF Core`, `Dapper`, `CQRS`, `RTK Query`, `Redux Toolkit`, `SaaS`, `Multi-Tenant`, or implementation mechanics on screen.
3. **CQRS Separation**:
   - Commands (`ICommand`) mutate state via `IHrmsWriteDbContext` (`EF Core`) and throw `BusinessRuleException` (`400`) or `NotFoundException` (`404`).
   - Queries (`IQuery`) use `IDbConnectionFactory` (`Dapper`) with SQL parameterized queries mapped to parameterless-constructor `class` DTOs.
   - `Employee.AttendanceStatus`, `LeaveRequest.LeaveType`, and `LeaveRequest.Status` use `.HasConversion<string>()`; other domain enums store integer values (`.HasConversion<int>()`).

---

## 2. Feature Specification Catalog

| # | Feature Area | Routes | Tenant Module Gate | Doc |
| --- | --- | --- | --- | --- |
| 01 | Platform Administration, Multi-Tenancy & Auth | `/login`, `/tenants` | Core (`IsPlatformAdmin`) | [01-platform-multi-tenancy-and-auth.md](features/01-platform-multi-tenancy-and-auth.md) |
| 02 | Self-Service, Executive Analytics, Footprint & Flight Risk | `/my-workspace`, `/overview` | Core + `Attrition Radar` | [02-self-service-overview-and-analytics.md](features/02-self-service-overview-and-analytics.md) |
| 03 | Core HR Directory, Org Chart, Entities & Contractors | `/employees`, `/employees/:id`, `/org`, `/departments` | Core (`Core HR`) | [03-core-hr-directory-org-and-departments.md](features/03-core-hr-directory-org-and-departments.md) |
| 04 | Project Portfolio, Bench Pool, Timesheets & Skills Matrix | `/projects` | `Projects` | [04-projects-resource-pool-and-skills.md](features/04-projects-resource-pool-and-skills.md) |
| 05 | Attendance, Geo-Fenced Punches, Shifts & Holidays | `/attendance`, `/shifts`, `/holidays` | `Attendance` (+ `holidays` Core) | [05-attendance-shifts-holidays-and-geofencing.md](features/05-attendance-shifts-holidays-and-geofencing.md) |
| 06 | Leave Approvals, Balance Rules, Rollover & Delegations | `/leaves` | `Leaves` | [06-leave-management-and-delegations.md](features/06-leave-management-and-delegations.md) |
| 07 | Payroll Engine, Tax Declarations, Salary Loans & F&F | `/payroll` | `Payroll` | [07-payroll-tax-loans-and-fnf.md](features/07-payroll-tax-loans-and-fnf.md) |
| 08 | Expenses, Multi-Currency Travel, Benefits & Budgets | `/expenses`, `/benefits`, `/budgets` | Core (`expenses`/`benefits`) + `Payroll` (`budgets`) | [08-expenses-travel-benefits-and-budgets.md](features/08-expenses-travel-benefits-and-budgets.md) |
| 09 | Recruitment (ATS), Scorecards, Offers & BGV | `/recruitment` | `Recruitment` | [09-recruitment-ats-and-offers.md](features/09-recruitment-ats-and-offers.md) |
| 10 | Performance OKRs, Reviews, 1:1s, 360, Merit, PIP & 9-Box | `/performance` | `Performance` | [10-performance-okrs-pip-merit-and-succession.md](features/10-performance-okrs-pip-merit-and-succession.md) |
| 11 | Lifecycle Checklists, Document Vault & E-Sign Packets | `/lifecycle`, `/documents` | Core | [11-onboarding-lifecycle-and-document-vault.md](features/11-onboarding-lifecycle-and-document-vault.md) |
| 12 | IT Assets, LMS Training, HR Helpdesk/Wiki & Engagement | `/assets`, `/training`, `/helpdesk`, `/engagement` | Core | [12-assets-training-helpdesk-and-engagement.md](features/12-assets-training-helpdesk-and-engagement.md) |
| 13 | Users, RBAC Roles, RulesEngine Policy, Webhooks & Audit | `/users`, `/roles`, `/audit`, `/webhooks`, `/settings` | Core | [13-users-roles-audit-webhooks-and-policy.md](features/13-users-roles-audit-webhooks-and-policy.md) |
| 14 | `@oceanslate/ui` Design System, Themes & Responsive Shell | `/appearance`, Storybook `:6006` | Core | [14-design-system-and-theming.md](features/14-design-system-and-theming.md) · [Storybook Visual Catalog (73 Shots)](storybook/README.md) |

---

## 3. Visual Product Tour Highlights

| People Operations Dashboard | Organization Hierarchy |
| :---: | :---: |
| ![Overview Snapshot](screenshots/02-overview-analytics/overview-snapshot.png) | ![Organization Hierarchy](screenshots/03-core-hr/org-chart.png) |

| Monthly Payroll & Payslip | RulesEngine Policy Builder |
| :---: | :---: |
| ![Monthly Payroll](screenshots/07-payroll/payroll-register.png) | ![Policy Builder](screenshots/13-admin-governance/policy-rule-builder.png) |

| Dark Mode & Theme Studio | Mobile Responsive (`390px`) |
| :---: | :---: |
| ![Appearance Dark](screenshots/14-design-system/appearance-dark.png) | ![Mobile Responsive](screenshots/14-design-system/mobile-shell.png) |

> Browse all **61 Playwright-captured screenshots** inside each individual feature document in [docs/features/](features/01-platform-multi-tenancy-and-auth.md).

## 4. Seeded Workspaces & Demo Credentials

1. **Prerequisites**: Azurite (`127.0.0.1:10000`), `.NET 10` API (`http://localhost:5022`), UI (`http://localhost:5173`), Storybook (`http://127.0.0.1:6006`).
2. **Sample Workspaces**:
   - **OceanSlate Inc. Super Admin** (`oceanslate`): `elena.rostova` / `OceanHR!2026`
   - **Apex Dynamics Super Admin** (`apex`): `alex.chen` / `ApexHR!2026`
   - **Apex Dynamics Employee** (`apex`): `priya.verma` / `ApexHR!2026`
   - **Vynqor Platform Admin** (`platform`): `platform.admin` / `OceanPlatform!2026` *(initial seed)*

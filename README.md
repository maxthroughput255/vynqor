<div align="center">

# Vynqor

### Enterprise Workforce, Payroll, Talent & People Operations Platform

Built with **.NET 10 Clean Architecture (CQRS · EF Core · Dapper)**, **SQL Server Row-Level Security**, **Microsoft RulesEngine**, **React 19 + Redux Toolkit**, **SignalR**, **Azurite Blob Storage**, and a custom **Bootstrap 6.0 Design System (`@oceanslate/ui`)**.

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg?style=flat-square)](LICENSE)
[![.NET 10](https://img.shields.io/badge/.NET-10.0-512BD4?style=flat-square&logo=dotnet)](#architecture)
[![React 19](https://img.shields.io/badge/React-19-087EA4?style=flat-square&logo=react)](#architecture)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=flat-square&logo=typescript)](#architecture)
[![Bootstrap 6](https://img.shields.io/badge/Bootstrap-6.0--alpha.2-7952B3?style=flat-square&logo=bootstrap)](#why-vynqor-stands-out)
[![Tests](https://img.shields.io/badge/Tests-51%20xUnit%20%2B%2033%20Vitest-2EA44F?style=flat-square)](#verification--testing)

[Product Documentation](docs/README.md) · [Feature Specs (14 Modules)](docs/features/01-platform-multi-tenancy-and-auth.md) · [Storybook Design System (73 Components)](docs/storybook/README.md) · [Contributing](CONTRIBUTING.md) · [Quick Start](#quick-start)

</div>

---

## Product Visual Tour

<p align="center">
  <img src="docs/screenshots/02-overview-analytics/overview-snapshot.png" alt="Vynqor People Operations Dashboard" width="100%" />
</p>

| Sign-In & Auto-Discovery | Organization Hierarchy |
| :---: | :---: |
| ![Vynqor Login](docs/screenshots/01-platform-auth/login-screen.png) | ![Org Chart](docs/screenshots/03-core-hr/org-chart.png) |

| Monthly Payroll & Payslips | Attrition & Flight Risk Radar |
| :---: | :---: |
| ![Monthly Payroll](docs/screenshots/07-payroll/payroll-register.png) | ![Flight Risk Radar](docs/screenshots/02-overview-analytics/overview-flight-risk.png) |

| Succession 9-Box Grid | Visual RulesEngine Policy Builder |
| :---: | :---: |
| ![9-Box Talent Grid](docs/screenshots/10-performance/nine-box-grid.png) | ![RulesEngine Policy Builder](docs/screenshots/13-admin-governance/policy-rule-builder.png) |

| Dark Mode & Typography Studio | Mobile Responsive Shell (`390px`) |
| :---: | :---: |
| ![Appearance Dark](docs/screenshots/14-design-system/appearance-dark.png) | ![Mobile Shell](docs/screenshots/14-design-system/mobile-shell.png) |

---

## Why Vynqor Stands Out

- **Dual-Layer Multi-Tenancy**: Isolates every customer workspace with EF Core global query filters **and** database-level SQL Server Row-Level Security (`SESSION_CONTEXT('TenantId')`), plus `{tenantSlug}/...` Azurite blob key prefixing, seat license enforcement, and per-tenant module toggles.
- **Zero-Hardcode Dynamic Policy Engine**: Evaluates payroll tax slabs, leave eligibility, auto-approvals, and onboarding guardrails dynamically through **Microsoft RulesEngine** JSON workflows with a live in-app C# expression validator and dry-run Policy Simulator.
- **End-to-End People Operations (`29` UI Modules)**: Covers Core HR, CSV bulk onboarding, Legal Entities, Contractors, Projects/Bench Pool & Skills Match, Geo-Fenced Punches, Shifts, Leave Delegations & Year-End Rollover, Integrated Payroll + Old/New Tax Regime + Loans + F&F Settlements, Multi-Currency Travel, Recruitment/ATS + Offers + BGV, OKRs + 1:1s + 360° + Merit + PIPs + 9-Box Succession, E-Sign Document Vault, IT Assets, LMS, Helpdesk/Wiki, Social Feed/Kudos, Signed Webhooks, and Predictive Attrition Risk Radar.
- **50+ Reusable Design System Primitives (`@oceanslate/ui`)**: Custom Bootstrap 6.0 component library documented in Storybook (`:6006`) with AG Grid, Recharts/D3 Geo Maps, 15 Google Fonts, 8 Color Hunt palettes, Dark/Light contrast tokens, and `Ctrl+K` Command Palette.

---

## Architecture

```mermaid
flowchart LR
    UI["React 19 + Redux Toolkit<br/>ui/ (:5173)"] -->|"HTTP /api + SignalR /hubs"| API[".NET 10 Web API<br/>Hrms.Api (:5022)"]
    DS["@oceanslate/ui<br/>Bootstrap 6 + Storybook (:6006)"] --> UI
    API -->|"ISender CQRS"| APP["Hrms.Application<br/>RulesEngine + Fluent Policies"]
    APP -->|"EF Core Writes"| SQL[("SQL Server TestDB<br/>Row-Level Security")]
    APP -->|"Dapper Reads"| SQL
    APP -->|"Tenant-Prefixed Blobs"| AZ["Azurite Blob Storage<br/>(:10000)"]
```

---

## Feature Documentation Index

Every module is documented with endpoints, CQRS handlers, entities, business rules, and live screenshots inside `docs/features/`:

| # | Module | Highlights | Docs |
| --- | --- | --- | --- |
| 01 | **Platform & Auth** | Tenant discovery, 2FA TOTP, session revocation, workspace provisioning, RLS | [Spec & Screens](docs/features/01-platform-multi-tenancy-and-auth.md) |
| 02 | **Overview, Analytics & Flight Risk** | Self-service portal, executive charts, global timezone map, predictive attrition radar | [Spec & Screens](docs/features/02-self-service-overview-and-analytics.md) |
| 03 | **Core HR, Org & Entities** | Directory, bulk CSV import, avatars, job-change ledger, org tree, entities, contractors | [Spec & Screens](docs/features/03-core-hr-directory-org-and-departments.md) |
| 04 | **Projects, Bench Pool & Skills** | Capacity utilization, project portfolio, weekly timesheets, skill smart-matching | [Spec & Screens](docs/features/04-projects-resource-pool-and-skills.md) |
| 05 | **Attendance, Shifts & Holidays** | Clock in/out, regularizations, comp-off credits, geo-fenced punches, shift swaps | [Spec & Screens](docs/features/05-attendance-shifts-holidays-and-geofencing.md) |
| 06 | **Leaves & Delegations** | RulesEngine leave validation, balance deductions, OOO delegations, year-end rollover | [Spec & Screens](docs/features/06-leave-management-and-delegations.md) |
| 07 | **Payroll, Tax, Loans & F&F** | Monthly payroll batch, Old/New tax shield, EMI loans, full & final exit settlements | [Spec & Screens](docs/features/07-payroll-tax-loans-and-fnf.md) |
| 08 | **Expenses, Travel, Benefits & Budgets** | Expense receipts, FX per-diem advances, medical/retirement plans, fiscal budgets | [Spec & Screens](docs/features/08-expenses-travel-benefits-and-budgets.md) |
| 09 | **Recruitment (ATS) & Offers** | Requisitions, drag/stage pipeline, scorecards, offer letters, BGV, one-click hire | [Spec & Screens](docs/features/09-recruitment-ats-and-offers.md) |
| 10 | **Performance, PIPs, Merit & 9-Box** | OKRs, reviews, 1:1 coaching, 360° feedback, merit calibration, PIPs, succession grid | [Spec & Screens](docs/features/10-performance-okrs-pip-merit-and-succession.md) |
| 11 | **Lifecycle & Document Vault** | Onboarding/exit checklists, verified Azurite document vault, digital E-Sign packets | [Spec & Screens](docs/features/11-onboarding-lifecycle-and-document-vault.md) |
| 12 | **Assets, LMS, Helpdesk & Engagement** | Hardware inventory, mandatory compliance LMS, tickets/wiki, social feed & peer kudos | [Spec & Screens](docs/features/12-assets-training-helpdesk-and-engagement.md) |
| 13 | **Users, Roles, Policy, Webhooks & Audit** | Granular RBAC, RulesEngine builder + simulator, HMAC webhooks, audit trail, `/health` | [Spec & Screens](docs/features/13-users-roles-audit-webhooks-and-policy.md) |
| 14 | **Design System & Theming** | `@oceanslate/ui` Storybook catalog, Bootstrap 6 tokens, dark mode, font & palette studio | [Spec & Screens](docs/features/14-design-system-and-theming.md) |

---

## Quick Start

### 1. Prerequisites
- **Node.js 22+**, **.NET 10 SDK**, **SQL Server** (`Server=localhost;Database=TestDB;Integrated Security=True`)
- **Azurite** (local storage emulator on `127.0.0.1:10000`, e.g. via `docker compose -f docker-compose.azurite.yml up -d` or global `azurite`)

### 2. Run Locally (Development)

```powershell
# 1. Install monorepo JS workspaces (storybook/ + ui/)
npm install

# 2. Start .NET 10 API (seeds schema, RLS policies, and sample tenants on startup)
cd api
dotnet run --project src/Hrms.Api --launch-profile http

# 3. Start React UI (http://localhost:5173)
npm run dev:ui

# 4. Start Storybook Design System (http://127.0.0.1:6006)
npm run dev:storybook
```

### 3. Run via Full Docker Compose Stack

```powershell
cp .env.example .env
# Edit .env with your MSSQL_SA_PASSWORD and AUTH_SIGNING_KEY
docker compose up --build
```

> Enable **GitHub Pages** (`Settings -> Pages -> Source: GitHub Actions`) to auto-publish the live `@oceanslate/ui` Storybook catalog from [.github/workflows/storybook-pages.yml](.github/workflows/storybook-pages.yml).

### 4. Seeded Demo Accounts

| Portal / Company | Workspace Code | Username | Password | Role |
| --- | --- | --- | --- | --- |
| **OceanSlate Inc.** | `oceanslate` | `elena.rostova` | `OceanHR!2026` | Super Admin |
| **Apex Dynamics** | `apex` | `alex.chen` | `ApexHR!2026` | Super Admin |
| **Apex Dynamics** | `apex` | `priya.verma` | `ApexHR!2026` | Employee |
| **Vynqor Platform** | `platform` | `platform.admin` | `OceanPlatform!2026` | Platform Super Admin |

---

## Verification & Testing

```powershell
# Backend CQRS, RulesEngine, & Multi-Tenant RLS unit/integration tests
dotnet test api/HrmsApi.slnx

# Frontend TypeScript checks, Storybook + UI Vitest suites, and production bundles
npm run typecheck
npm test
npm run build:ui
npm run build:storybook
```

---

## Contributing & License

- Contributions are welcome! See [CONTRIBUTING.md](CONTRIBUTING.md) and [AGENTS.md](AGENTS.md) for monorepo standards.
- Security guidelines & production hardening: [SECURITY.md](SECURITY.md).
- Released under the [MIT License](LICENSE).

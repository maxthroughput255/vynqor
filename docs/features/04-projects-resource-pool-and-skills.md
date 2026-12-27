# 04 · Project Portfolio, Resource Bench Pool, Timesheets & Skills Matrix

## 1. Scope & Ownership

- **Route**: `/projects`
- **Tenant Module Gate**: `Projects`
- **RBAC Permissions**: `employees.view`, `projects.manage`, `departments.manage`, `employees.manage`, `team.manage` (self-service timesheets available to staff with linked `employeeId`)
- **Backend Controllers**: `ProjectsController` (`api/projects`), `SkillsController` (`api/skills`)
- **Application Layer**:
  - [ProjectFeatures.cs](../../api/src/Hrms.Application/Features/Projects/ProjectFeatures.cs)
  - [ProjectTimesheetFeatures.cs](../../api/src/Hrms.Application/Features/Projects/ProjectTimesheetFeatures.cs)
  - [SkillFeatures.cs](../../api/src/Hrms.Application/Features/Skills/SkillFeatures.cs)
- **Domain Entities**: `Project`, `ProjectAllocation`, `ProjectTimeEntry`, `EmployeeSkill`
- **Frontend**: [ProjectsWorkspace.tsx](../../ui/src/features/projects/ProjectsWorkspace.tsx), `ResourceAllocationCard`, `ProjectTimesheetCard`, `BarChart` (`storybook/`)

---

## 2. Functional Capabilities & Business Rules

### 2.1 Four Sub-Tabs inside `/projects`

1. **Resource Bench Pool (`pool`)**:
   - Computes real-time allocation utilization per employee (`Sum(AllocationPercent)` across active assignments vs 100% capacity) and classifies capacity into `Bench (Available Now)`, `Partially Allocated`, or `Fully Allocated (80-100%)`.
   - Allows managers to allocate any employee to a project (`POST /api/projects/allocations`) with Billing Rate/Mode (`Billable`, `Internal`, `Shadow / Ramp-up`), Role On Project, and Percentage — preventing over-allocation beyond 100% total FTE.
   - Allows releasing allocations (`POST /api/projects/allocations/{id}/release`).
2. **Project Portfolio (`portfolio`)**:
   - Create projects (`Code`, `Name`, `ClientName`, `DepartmentId`, `LeadEmployeeId`, `Priority`: `Critical`/`High`/`Medium`/`Low`, start/end dates, allocated budget) and transition lifecycle stages (`Planned`, `Active`, `On Hold`, `Completed`) via `PATCH /api/projects/{id}/status`.
3. **Timesheets & Billing (`timesheets`)**:
   - Staff submit weekly project time entries (`POST /api/projects/timesheets`) splitting Billable vs Non-Billable hours against assigned projects (`ProjectTimeEntry`).
   - Managers review & approve or return entries (`PATCH /api/projects/timesheets/{id}/decision`).
   - Renders project utilization & billable revenue chart (`BarChart`: Approved Billing vs Pending Approval) and supports downloadable utilization CSV (`GET /api/projects/timesheets/export.csv`).
4. **Skills & Bench Match (`skills`)**:
   - Maintains staff skill inventory (`Category`: `Frontend`, `Backend`, `Cloud & DevOps`, `Data & AI`, `Design & Product`, `Security`, `Finance & Ops`, `Leadership`; `Proficiency`: `1-Beginner` to `4-Expert`; years of experience & certifications via `PUT /api/skills`).
   - Manager verification badge (`PATCH /api/skills/{id}/verify`) and **Bench Smart-Match Engine** (`GET /api/skills/match?skillsCsv=...&minProficiency=...&benchOnly=...`) ranking available/bench candidates by skill match percentage + remaining bandwidth.

---

## 3. API Endpoints Summary

- `GET /api/projects`, `GET /api/projects/pool`, `GET /api/projects/allocations`
- `POST /api/projects`, `PATCH /api/projects/{id}/status`
- `POST /api/projects/allocations`, `POST /api/projects/allocations/{id}/release`
- `GET /api/projects/timesheets`, `GET /api/projects/utilization`, `GET /api/projects/timesheets/export.csv`, `POST /api/projects/timesheets`, `PATCH /api/projects/timesheets/{id}/decision`
- `GET /api/skills`, `GET /api/skills/match`, `PUT /api/skills`, `PATCH /api/skills/{id}/verify`, `DELETE /api/skills/{id}`

---

## 4. Product Screenshots

### Resource Bench Pool (`/projects` → `pool`)
![Resource Bench Pool](../screenshots/04-projects/resource-pool.png)

### Project Portfolio
![Project Portfolio](../screenshots/04-projects/project-portfolio.png)

### Weekly Timesheets & Utilization Billing
![Timesheets & Billing](../screenshots/04-projects/timesheets-billing.png)

### Skills Matrix & Smart Bench Matching
![Skills & Bench Match](../screenshots/04-projects/skills-match.png)

# 03 · Core HR Directory, Org Hierarchy, Legal Entities & Contractors

## 1. Scope & Ownership

- **Routes**: `/employees`, `/employees/:id`, `/org`, `/departments`
- **RBAC Permissions**: `employees.view`, `employees.manage`, `departments.manage`
- **Backend Controllers**: `EmployeesController` (`api/employees`), `DepartmentsController` (`api/departments`), `ReportsController` (`api/reports`)
- **Application Layer**:
  - [EmployeeCommands.cs](../../api/src/Hrms.Application/Features/Employees/Commands/EmployeeCommands.cs)
  - [EmployeeQueries.cs](../../api/src/Hrms.Application/Features/Employees/Queries/EmployeeQueries.cs)
  - [AvatarFeatures.cs](../../api/src/Hrms.Application/Features/Employees/AvatarFeatures.cs)
  - [BulkEmployeeImportFeature.cs](../../api/src/Hrms.Application/Features/Employees/BulkEmployeeImportFeature.cs)
  - [OnboardingAndTimelineFeatures.cs](../../api/src/Hrms.Application/Features/Employees/OnboardingAndTimelineFeatures.cs)
  - [DepartmentFeatures.cs](../../api/src/Hrms.Application/Features/Departments/DepartmentFeatures.cs)
  - [OrganizationOpsFeatures.cs](../../api/src/Hrms.Application/Features/Organization/OrganizationOpsFeatures.cs)
- **Domain Entities**: `Employee`, `Department`, `LegalEntityUnit`, `EmployeeJobChange`, `ContingentContractor`, `SalaryRevision`, `OnboardingTask`
- **Frontend**: [EmployeesGridWorkspace.tsx](../../ui/src/features/employees/EmployeesGridWorkspace.tsx), [EmployeeModalsAndDrawer.tsx](../../ui/src/features/employees/EmployeeModalsAndDrawer.tsx), [OrgAndDepartmentsWorkspaces.tsx](../../ui/src/features/employees/OrgAndDepartmentsWorkspaces.tsx)

---

## 2. Functional Capabilities & Business Rules

### 2.1 Employee Directory & Lifecycle Transfers (`/employees` & `/employees/:id`)
- **Structured Naming & Profiles**: Captures `FirstName`, optional `MiddleName`, `LastName`, computed `FullName`, unique per-tenant `EmployeeCode` and `Email`, `BaseSalary`, `HireDate`, `DepartmentId`, reporting `ManagerId`, `Location`, and `AttendanceStatus`.
- **Policy & Seat Validation**:
  - `CreateEmployeeCommandHandler` calls `TenantEntitlementHelper.EnsureSeatCapacityAsync` before onboarding, evaluates RulesEngine (`EmployeeOnboarding`), sets default Annual/Sick leave quotas, seeds `SalaryRevision` and 4 default `OnboardingTask` milestones, and emits webhook event `employee.onboarded`.
- **Bulk CSV Onboarding Import**:
  - Download CSV template (`GET /api/employees/import-template.csv`) → validate dry run (`dryRun=true`) → commit batch (`POST /api/employees/import-csv?dryRun=false`). Batch commits check remaining tenant seat capacity for all imported rows.
- **Profile Avatars (Azurite)**:
  - Stores JPEG/PNG/WebP/GIF images (<= 5 MB) in `{tenantSlug}/avatars/{employeeId}/{guid}{ext}` (`UploadEmployeeAvatarCommandHandler`), removes old blobs on overwrite, and serves `GET /api/employees/{id}/avatar` via system bypass for unauthenticated browser `<img>` tags.
- **Offboarding & Cross-Module Impact Check**:
  - Before confirming offboarding (`DELETE /api/employees/{id}`), queries `POST /api/analytics/offboarding-impact` to warn HR if the staff member owns pending approvals, direct reports, or open project allocations.
- **Job Change Ledger (`Promotions & Transfers` tab)**:
  - Tracks `Promotion`, `Department Transfer`, `Location Relocation`, and `Cost Center Move` (`EmployeeJobChange`) alongside automated compensation updates and audit trail entries.

### 2.2 Employee Inspection Drawer (`/employees/:id`)
- Interactive `Drawer` (`Profile & Quotas`, `Onboarding`, `Documents`, `Compensation`, `Activity` tabs):
  - Upload/remove employee profile photo, edit personal & compensation details, toggle onboarding checklist milestones (`POST /api/employees/{id}/onboarding/{taskId}/toggle`), upload/download employee documents, inspect salary revision history, and link/manage their `UserAccount`.

### 2.3 Org Hierarchy, Departments, Legal Entities & Contractors (`/org`, `/departments`)
- **Org Hierarchy (`/org`)**: Hierarchical reporting tree rendered with `@oceanslate/ui` `<OrgChart>` from `GET /api/employees/org-hierarchy`. Clicking any node navigates straight to `/employees/{id}`.
- **Departments, Entities & Contractors (`/departments` — 3 Sub-Tabs)**:
  1. `Departments`: Create/edit functional units with active staff rollup.
  2. `Legal Entities & Cost Centers`: Manage multi-country subsidiaries, tax IDs, base currencies, and cost-center codes (`GET/POST /api/departments/legal-entities`).
  3. `Contingent Contractors`: Track non-payroll vendors/contractors with hourly/daily/monthly rates, contract dates, and Active/Ended status toggles (`GET/POST/PATCH /api/departments/contractors`).

---

## 3. Product Screenshots

### Staff Directory Grid (`/employees`)
![Employee Directory Grid](../screenshots/03-core-hr/employees-grid.png)

### Employee 360° Quick-View Drawer (`/employees/:id`)
![Employee Profile Drawer](../screenshots/03-core-hr/employee-drawer.png)

### Promotions & Transfers Ledger
![Promotions & Transfers](../screenshots/03-core-hr/job-changes.png)

### Organization Reporting Hierarchy (`/org`)
![Organization Hierarchy Chart](../screenshots/03-core-hr/org-chart.png)

### Departments, Legal Entities & Contractors (`/departments`)
![Departments](../screenshots/03-core-hr/departments.png)
![Legal Entities & Cost Centers](../screenshots/03-core-hr/legal-entities.png)
![Contingent Contractors](../screenshots/03-core-hr/contractors.png)

# 13 · Users, RBAC Roles, Workspace Policy RulesEngine, Webhooks & Audit Trail

## 1. Scope & Ownership

- **Routes**: `/users`, `/roles`, `/audit`, `/webhooks`, `/settings`
- **Tenant Module Gate**: Core
- **RBAC Permissions**: `users.manage`, `roles.manage`, `audit.view`, `webhooks.manage`, `policy.manage`
- **Backend Controllers**: `UsersController` (`api/users`), `RolesController` (`api/roles`), `AuditController` (`api/audit`), `WebhooksController` (`api/webhooks`), `WorkspaceController` (`api/workspace`), `Program.cs` (`/health`)
- **Application Layer**:
  - [RoleAndUserFeatures.cs](../../api/src/Hrms.Application/Features/Security/RoleAndUserFeatures.cs)
  - [WorkspaceFeatures.cs](../../api/src/Hrms.Application/Features/Workspace/WorkspaceFeatures.cs)
  - [HrmsPolicyRulesService.cs](../../api/src/Hrms.Application/Features/Workspace/HrmsPolicyRulesService.cs)
  - [WebhookFeatures.cs](../../api/src/Hrms.Application/Features/Webhooks/WebhookFeatures.cs)
  - [AuditFeatures.cs](../../api/src/Hrms.Application/Features/Audit/AuditFeatures.cs)
- **Domain Entities**: `UserAccount`, `AppRole`, `OrganizationPolicy`, `WebhookSubscription`, `WebhookDeliveryLog`, `AuditLog`
- **Frontend**: [UsersAndRolesWorkspaces.tsx](../../ui/src/features/users/UsersAndRolesWorkspaces.tsx), [WorkspacePolicyWorkspace.tsx](../../ui/src/features/settings/WorkspacePolicyWorkspace.tsx), [WebhooksWorkspace.tsx](../../ui/src/features/webhooks/WebhooksWorkspace.tsx), [AuditWorkspace.tsx](../../ui/src/features/audit/AuditWorkspace.tsx), `PolicyRuleBuilder` (`storybook/`)

---

## 2. Functional Capabilities & Business Rules

### 2.1 User Management & Role Permissions (`/users`, `/roles`)
- **User Accounts (`/users`)**:
  - Create/edit login accounts linked optionally to an `Employee` profile (`CreateUserCommand`, `UpdateUserCommand`), reset passwords (`PBKDF2-SHA256`), and toggle active access directly from the **Suspend / Activate** grid action column (`POST /api/users/{id}/toggle-status`).
- **Role Management (`/roles`)**:
  - Assign granular permissions from `PermissionCatalog.All` (`24` permission codes grouped under `Workforce`, `Time & Pay`, `Administration`). `platform.tenants.manage` is intentionally omitted from `PermissionCatalog.All` so tenant roles cannot gain Platform access.

### 2.2 Microsoft RulesEngine Workspace Policy (`/settings` — 4 Sub-Tabs)
1. **Rules & Action Hooks (`builder`)**:
   - Interactive `PolicyRuleBuilder` exposing typed workflow contexts (`PayrollDeductions`, `LeaveEntitlements`, `EmployeeOnboarding`, `LeaveApproval`), available C# expression variables (`input1.BaseSalary`, `input1.TenureYears`, `input1.DepartmentCode`, `input1.RequestedDays`), rule compilation validator (`POST /api/workspace/policy/validate`), and action hooks.
2. **Policy Simulator (`simulator`)**:
   - Dry-run policy tester (`POST /api/workspace/policy/evaluate`) showing pass/fail trace and resulting rates/quotas without mutating records.
3. **General Settings (`general`)**:
   - Organization display name, fiscal year label, baseline leave quotas, income tax/benefit rates, and primary HR reviewer assignment.
4. **Advanced Definition (`json`)**:
   - Direct inspected JSON editor synced to `OrganizationPolicy.RulesWorkflowJson` (`PUT /api/workspace/policy`).

### 2.3 Signed Outbound Webhooks (`/webhooks`) & Immutable Audit Trail (`/audit`)
- **Outbound Webhooks (`subscriptions` & `deliveries` tabs)**:
  - Subscribe external HTTPS URLs with HMAC-SHA256 signing secrets to specific events (`*`, `employee.onboarded`, `employee.offboarded`, `payroll.disbursed`, `leave.approved`, `expense.approved`, `webhook.ping`).
  - Test ping (`POST /api/webhooks/{id}/test`) and delivery history log inspection (`WebhookDeliveryLogs`).
- **Compliance Audit Trail & System Health (`/audit` — `audit-log` & `reports-health` tabs)**:
  - Filterable immutable audit log (`Category`: `Security`, `Compensation`, `Policy`, `Documents`, `Leave`, `Payroll`, `Workforce`; `Severity`: `Info`, `Warning`, `Critical`), CSV export (`GET /api/audit/export`), CSV compliance reports (`employees.csv`, `attendance.csv`, `compliance-matrix.csv`), and live **System Health** probe (`/health`).

---

## 3. Product Screenshots

### User Management & Access Controls (`/users`)
![Users Management](../screenshots/13-admin-governance/users-management.png)

### Granular RBAC Role Matrix (`/roles`)
![Role Permissions](../screenshots/13-admin-governance/roles-permissions.png)

### Visual Microsoft RulesEngine Policy Builder & Simulator (`/settings`)
![Policy Rule Builder](../screenshots/13-admin-governance/policy-rule-builder.png)
![Policy Simulator](../screenshots/13-admin-governance/policy-simulator.png)

### Signed Outbound Webhooks (`/webhooks`)
![Outbound Webhooks](../screenshots/13-admin-governance/webhooks.png)

### Security Audit Trail & Live System Health (`/audit`)
![Audit Trail](../screenshots/13-admin-governance/audit-trail.png)
![System Health Probes](../screenshots/13-admin-governance/system-health.png)

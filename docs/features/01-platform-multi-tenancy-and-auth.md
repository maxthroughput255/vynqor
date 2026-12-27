# 01 · Platform Administration, Multi-Tenancy & Authentication

## 1. Scope & Ownership

- **Routes**: Sign-in view (`!isAuthenticated`), `/tenants`, Account Drawer (`SecuritySettingsPanel`)
- **Backend Controllers**: `AuthController` (`api/auth`), `PlatformTenantsController` (`api/platform/tenants`)
- **Application Layer**:
  - [AuthFeatures.cs](../../api/src/Hrms.Application/Features/Security/AuthFeatures.cs)
  - [TotpHelper.cs](../../api/src/Hrms.Application/Features/Security/TotpHelper.cs)
  - [TenantAdminFeatures.cs](../../api/src/Hrms.Application/Features/Platform/TenantAdminFeatures.cs)
  - [TenantEntitlementHelper.cs](../../api/src/Hrms.Application/Features/Platform/TenantEntitlementHelper.cs)
- **Domain & Infrastructure**: `Tenant`, `UserAccount`, `UserSession`, `AppRole`, `AuditLog`, `HrmsWriteDbContext`, `TenantSessionContextInterceptor`, `SqlConnectionFactory`, `HmacAuthTokenService`
- **Frontend**: [LoginScreen.tsx](../../ui/src/features/auth/LoginScreen.tsx), [PlatformTenantsWorkspace.tsx](../../ui/src/features/platform/PlatformTenantsWorkspace.tsx), [SecuritySettingsPanel.tsx](../../ui/src/features/auth/SecuritySettingsPanel.tsx), [authSlice.ts](../../ui/src/store/authSlice.ts), `LoginCard` & `TenantCard` (`storybook/`)

---

## 2. Functional Capabilities & Business Rules

### 2.1 Tenant Discovery & Dual-Portal Authentication
- **Company Auto-Discovery (`DiscoverTenantQuery`)**:
  - On work-email or `'platform'` blur inside `LoginCard` (`onAutoDetectWorkspace`), calls `POST /api/auth/discover-tenant`.
  - Matches exact `Tenant.Slug`, `Tenant.PrimaryDomain`, or `platform` keyword to automatically populate the workspace field without exposing user accounts.
- **Scoped Sign-In (`LoginCommandHandler`)**:
  - Signs into `platform` (`IsPlatformAdmin = true`) or a specific tenant (`Tenant.Slug`). If workspace slug is omitted, resolves unique username/email across tenants (prioritizing Platform Admin or default tenant `oceanslate` if shared).
  - Enforces `UserAccount.IsActive`, `Tenant.Status == "Active"`, and brute-force lockout (**5 failed attempts → 15-minute lockout**, emitting `LoginBlocked` / `LoginFailed` audit entries).
  - Supports HMAC-signed bearer tokens (`HmacAuthTokenService`) carrying `UserId`, `TenantId`, `TenantSlug`, `RoleCode`, `SessionId`, `SessionVersion`, and `IsPlatformAdmin`.

### 2.2 Two-Factor Authentication (TOTP) & Session Governance
- **2FA Setup (`BeginTwoFactorSetupCommand`, `VerifyTwoFactorSetupCommand`)**:
  - Generates base32 shared secret + `otpauth://` QR provisioning URI via `TotpHelper` and 8 single-use recovery codes upon first valid 6-digit verification.
  - Subsequent sign-ins return `RequiresTwoFactor = true` until a valid TOTP or single-use recovery code is supplied.
- **Active Session Governance (`GetUserSessionsQuery`, `RevokeSessionCommand`, `RevokeAllSessionsCommand`)**:
  - Tracks `UserSession` device labels, IPs, last-seen timestamps, and expirations (`12h` normal, `7d` with Remember Me).
  - Individual sessions can be revoked or all active sessions terminated (`UserAccount.SessionVersion += 1`), immediately invalidating issued tokens.

### 2.3 Platform Workspaces, Seat Quotas & Module Entitlements
- **Tenant Catalog (`GetPlatformTenantsQuery`)**:
  - Restricted strictly to `[RequirePermission("platform.tenants.manage")]` (`PlatformTenantsController`) using `tenantContext.SetSystemBypass()` to aggregate active headcounts, user counts, plan tier (`Starter`, `Growth`, `Enterprise`), `MaxEmployees`, `Status`, and `EnabledModulesJson`.
- **Workspace Provisioning (`ProvisionTenantCommandHandler`)**:
  - Validates unique lowercase `Slug`, creates `Tenant`, seeds `Engineering` & `People Operations` departments, initial admin employee & user, `OrganizationPolicy`, **4 default roles** (`SUPER_ADMIN`, `HR_DIRECTOR`, `DEPT_MANAGER`, `EMPLOYEE`), starter `OfficeGeoZone`, and 2 starter `CompanyHoliday` records.
- **Seat Enforcement (`TenantEntitlementHelper.EnsureSeatCapacityAsync`)**:
  - Blocks onboarding via `CreateEmployeeCommandHandler`, `ConvertCandidateToEmployeeCommandHandler`, and `ImportEmployeesCsvCommandHandler` once active employee count reaches `Tenant.MaxEmployees`.
- **Module Entitlements (`EnabledModules`)**:
  - Returned on `AuthUserDto` and enforced in `App.tsx` across `Projects`, `Recruitment`, `Performance`, `Attendance`, `Leaves`, `Payroll`, and `Attrition Radar` (`OverviewWorkspace` Flight Risk tab).
- **Support Impersonation (`ImpersonateTenantCommandHandler`)**:
  - Allows Platform Admin to open a scoped 2-hour session inside an active customer workspace (`platformReturnSession` preserved in `authSlice` for one-click **Return to Platform**). Every entry writes an audited `PlatformImpersonationStarted` warning record.

---

## 3. API Contract Summary

| Method & Route | Auth / Permission | CQRS Handler | Purpose |
| --- | --- | --- | --- |
| `POST /api/auth/discover-tenant` | Anonymous | `DiscoverTenantQuery` | Detect workspace slug by email domain or code |
| `POST /api/auth/login` | Anonymous | `LoginCommand` | Password + optional 2FA authentication |
| `GET /api/auth/me` | Authenticated | `GetCurrentUserQuery` | Hydrate user, permissions, `enabledModules`, avatar |
| `POST /api/auth/logout` | Authenticated | `LogoutCommand` | Revoke current `UserSession` |
| `POST /api/auth/change-password` | Authenticated | `ChangePasswordCommand` | Verify current password & enforce complexity |
| `POST /api/auth/2fa/setup` | Authenticated | `BeginTwoFactorSetupCommand` | Generate TOTP secret & `otpauth://` URI |
| `POST /api/auth/2fa/verify` | Authenticated | `VerifyTwoFactorSetupCommand` | Enable 2FA & generate recovery codes |
| `POST /api/auth/2fa/disable` | Authenticated | `DisableTwoFactorCommand` | Password-verified 2FA disablement |
| `GET /api/auth/sessions` | Authenticated | `GetUserSessionsQuery` | List active/revoked browser sessions |
| `POST /api/auth/sessions/{id}/revoke` | Authenticated | `RevokeSessionCommand` | Terminate single session |
| `POST /api/auth/sessions/revoke-all` | Authenticated | `RevokeAllSessionsCommand` | Increment `SessionVersion` & revoke all sessions |
| `GET /api/auth/team-scope` | Authenticated | `GetTeamScopeQuery` | Resolve recursive direct/indirect report employee IDs |
| `GET /api/platform/tenants` | `platform.tenants.manage` | `GetPlatformTenantsQuery` | List all customer workspaces & usage stats |
| `POST /api/platform/tenants` | `platform.tenants.manage` | `ProvisionTenantCommand` | Provision isolated company workspace + starter data |
| `PATCH /api/platform/tenants/{id}` | `platform.tenants.manage` | `UpdateTenantCommand` | Update plan tier, `MaxEmployees`, `Status`, modules |
| `POST /api/platform/tenants/{id}/impersonate` | `platform.tenants.manage` | `ImpersonateTenantCommand` | Audited vendor support entry into tenant workspace |

---

## 4. Product Screenshots

### Sign-In Portal (`Vynqor` Monogram `VQ` & Auto-Discovery)
![Vynqor Sign-In Portal](../screenshots/01-platform-auth/login-screen.png)

### Account Profile, TOTP 2FA & Active Session Governance
![Account Security Settings Drawer](../screenshots/01-platform-auth/security-settings-drawer.png)

---

## 5. Playwright Capture Coverage

- Captured: `01-platform-auth/login-screen.png`, `01-platform-auth/security-settings-drawer.png` (`1440x920`, `@2x` DPI).
- Sign in to `platform` (`/tenants`) with Platform Super Admin credentials to capture Customer Workspaces & Provision Workspace Modal views.

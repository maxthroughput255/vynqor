# 11 · Employee Lifecycle Checklists, Document Vault & E-Sign Packets

## 1. Scope & Ownership

- **Routes**: `/lifecycle`, `/documents`
- **Tenant Module Gate**: Core
- **RBAC Permissions**: `employees.manage`, `team.manage`, `employees.view` (employees can inspect/sign their own tasks and documents)
- **Backend Controllers**: `LifecycleController` (`api/lifecycle`), `DocumentsController` (`api/documents`), `EmployeesController` (`api/employees/{id}/documents`, `api/employees/{id}/onboarding`)
- **Application Layer**:
  - [LifecycleFeatures.cs](../../api/src/Hrms.Application/Features/Lifecycle/LifecycleFeatures.cs)
  - [DocumentAndCompensationFeatures.cs](../../api/src/Hrms.Application/Features/Employees/DocumentAndCompensationFeatures.cs)
  - [IntranetAndWikiFeatures.cs](../../api/src/Hrms.Application/Features/Engagement/IntranetAndWikiFeatures.cs)
- **Domain Entities**: `OnboardingTask`, `EmployeeDocument`, `DocumentESignPacket`
- **Frontend**: [LifecycleWorkspace.tsx](../../ui/src/features/lifecycle/LifecycleWorkspace.tsx), [DocumentsWorkspace.tsx](../../ui/src/features/documents/DocumentsWorkspace.tsx), `DocumentPreviewModal` (`storybook/`)

---

## 2. Functional Capabilities & Business Rules

### 2.1 Onboarding & Exit Checklists (`/lifecycle`)
- Tracks milestone checklists across `Onboarding`, `IT Setup`, `Security`, `HR Orientation`, and `Offboarding Exit` (`GET /api/lifecycle/tasks`, `POST /api/lifecycle/tasks`).
- Toggles individual milestone completion (`POST /api/employees/{id}/onboarding/{taskId}/toggle`), generating timestamped completion markers.
- **Standardized Exit Flow**: Generates structured offboarding checklists via `POST /api/lifecycle/offboarding-checklist/{employeeId}` (equipment retrieval, access revocation, F&F payroll handoff).

### 2.2 Document Vault & E-Sign Center (`/documents` — 2 Sub-Tabs)
1. **Document Vault (`vault-files`)**:
   - Filterable vault by `Category` (`Offer Letter`, `Identity & Compliance`, `Tax & Payroll`, `Policy Agreement`, `Certifications`, `General`), `Verification Status` (`Pending Review`, `Verified`, `Needs Re-upload`), expiry horizon (`Expiring in 30 Days`, `Expired`), and `Employee`.
   - Uploads files (<= 10 MB PDF/DOC/DOCX/PNG/JPG/WebP/TXT/CSV) to Azurite under `{tenantSlug}/employees/{employeeId}/{guid}{ext}` (`POST /api/documents` / `POST /api/employees/{id}/documents`).
   - Inline visual document viewer (`DocumentPreviewModal` via `GET /api/documents/{documentId}/content`) and HR compliance review (`PUT /api/documents/{documentId}/review`) marking `Verified` or `Needs Re-upload` with audit & notification emission.
2. **E-Sign Packets (`esign-packets`)**:
   - Issues acknowledgment/signature envelopes (`Policy Agreement`, `Offer Letter`, `Compliance`, `Tax & Payroll`) assigned to employees (`POST /api/documents/esign`).
   - Recipients review terms and record typed digital consent timestamps (`POST /api/documents/esign/{id}/sign`).

---

## 3. Product Screenshots

### Onboarding & Offboarding Checklists (`/lifecycle`)
![Lifecycle Tasks](../screenshots/11-lifecycle-documents/lifecycle-tasks.png)

### Employee Document Vault (`/documents` → `vault-files`)
![Document Vault](../screenshots/11-lifecycle-documents/document-vault.png)

### Policy & Contract E-Sign Packets
![E-Sign Packets](../screenshots/11-lifecycle-documents/esign-packets.png)

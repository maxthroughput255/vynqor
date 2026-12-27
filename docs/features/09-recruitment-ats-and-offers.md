# 09 · Talent Acquisition (ATS), Scorecards, Offer Packages & BGV

## 1. Scope & Ownership

- **Route**: `/recruitment`
- **Tenant Module Gate**: `Recruitment`
- **RBAC Permissions**: `recruitment.manage`, `employees.manage`
- **Backend Controllers**: `RecruitmentController` (`api/recruitment`), `LettersController` (`api/letters/offer/{candidateId}`)
- **Application Layer**:
  - [RecruitmentFeatures.cs](../../api/src/Hrms.Application/Features/Recruitment/RecruitmentFeatures.cs)
  - [RecruitmentOpsFeatures.cs](../../api/src/Hrms.Application/Features/Recruitment/RecruitmentOpsFeatures.cs)
- **Domain Entities**: `JobRequisition`, `CandidateApplication`, `InterviewScorecard`, `CandidateOfferPackage`, `CandidateBgvCheck`, `Employee`
- **Frontend**: [RecruitmentWorkspace.tsx](../../ui/src/features/recruitment/RecruitmentWorkspace.tsx), `PipelineBoard`, `CandidateEvaluationCard` (`storybook/`)

---

## 2. Functional Capabilities & Business Rules

### 2.1 Requisitions & Multi-Stage Hiring Pipeline (`/recruitment` — `requisitions` & `pipeline` tabs)
- **Job Requisitions (`JobRequisitions`)**: Create openings specifying Title, Department, Location, Employment Type (`Full-Time`, `Contract`, `Part-Time`), Openings count, Target Salary Range, and Status (`Open` / `Closed`).
- **Candidate Pipeline (`PipelineBoard`)**: Tracks candidates across `Applied`, `Screening`, `Interview`, `Offer`, `Hired`, and `Rejected` stages (`PUT /api/recruitment/candidates/{id}/stage`), with optional Azurite resume attachment stored under `{tenantSlug}/candidates/{guid}{ext}` (`GET /api/recruitment/candidates/{id}/resume`).

### 2.2 Interview Scorecards, Offer Packages & Background Checks (`evaluations` tab)
- **Structured Interview Scorecards (`InterviewScorecards`)**: Capture interviewer scores (`TechnicalScore`, `CommunicationScore`, `CultureScore`), hiring recommendation (`Strong Hire`, `Hire`, `Hold`, `No Hire`), and notes (`POST /api/recruitment/scorecards`).
- **Compensation Offer Packages (`CandidateOfferPackages`)**: Compose Base Salary, Signing Bonus, Annual Variable Bonus, Equity Grant, Joining Date, and Expiry (`POST /api/recruitment/offers`), record candidate response (`Accepted` / `Declined` via `POST /api/recruitment/offers/{id}/respond`), and print/preview formatted Offer Letter (`GET /api/letters/offer/{candidateId}`).
- **Background Verification (`CandidateBgvChecks`)**: Initiate Identity, Employment, Criminal, or Education checks (`POST /api/recruitment/candidates/{id}/bgv/initiate`) and update `Clear` / `Pending` / `Flagged` statuses (`PATCH /api/recruitment/bgv/{id}`).
- **One-Click Convert Candidate → Employee (`ConvertCandidateToEmployeeCommandHandler`)**:
  - Checks `TenantEntitlementHelper.EnsureSeatCapacityAsync`, enforces RulesEngine (`EmployeeOnboarding`), prevents duplicate email/conversion, creates `Employee`, initial `SalaryRevision`, and 4 `OnboardingTask` milestones, and marks `CandidateApplication.Stage = Hired`.

---

## 3. Product Screenshots

### Candidate Hiring Pipeline (`/recruitment` → `pipeline`)
![Candidate Pipeline](../screenshots/09-recruitment/candidate-pipeline.png)

### Interview Scorecards, Offers & Background Verification
![Scorecards, Offers & BGV](../screenshots/09-recruitment/evaluations-offers-bgv.png)

### Job Requisitions
![Job Requisitions](../screenshots/09-recruitment/job-requisitions.png)

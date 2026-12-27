# 10 · Performance OKRs, Reviews, 1:1s, 360°, Merit Calibration, PIPs & 9-Box

## 1. Scope & Ownership

- **Route**: `/performance`
- **Tenant Module Gate**: `Performance`
- **RBAC Permissions**: `performance.manage`, `employees.manage`, `team.manage` (all staff with linked `employeeId` can view/submit their own OKRs, self-reviews, 1:1 notes, and 360 feedback)
- **Backend Controller**: `PerformanceController` (`api/performance`)
- **Application Layer**:
  - [PerformanceFeatures.cs](../../api/src/Hrms.Application/Features/Performance/PerformanceFeatures.cs)
  - [CoachingFeatures.cs](../../api/src/Hrms.Application/Features/Performance/CoachingFeatures.cs)
  - [MeritAndPipFeatures.cs](../../api/src/Hrms.Application/Features/Performance/MeritAndPipFeatures.cs)
  - [SuccessionFeatures.cs](../../api/src/Hrms.Application/Features/Performance/SuccessionFeatures.cs)
- **Domain Entities**: `PerformanceGoal`, `PerformanceReview`, `OneOnOneMeeting`, `Feedback360Entry`, `MeritCycleNomination`, `PerformanceImprovementPlan`, `SuccessionPlan`, `SalaryRevision`
- **Frontend**: [PerformanceWorkspace.tsx](../../ui/src/features/performance/PerformanceWorkspace.tsx), `NineBoxGrid`, `MeritAndPipCard` (`storybook/`)

---

## 2. Functional Capabilities & Business Rules (7 Sub-Tabs)

1. **OKR Goals (`goals`)**: Create weighted objectives/key results (`FY 2026 Q4`, `FY 2026 Annual`) per employee (`POST /api/performance/goals`) and update attainment percentage (`0–100%`) & status (`On Track`, `At Risk`, `Completed` via `PUT /api/performance/goals/{id}`).
2. **Performance Reviews (`reviews`)**: Start review cycles (`POST /api/performance/reviews`), capture employee self-assessment (`POST /api/performance/reviews/{id}/self-submit`), and finalize manager rating (`1–5`) + feedback (`POST /api/performance/reviews/{id}/complete`).
3. **Succession & 9-Box Grid (`succession`)**: Plot key talent onto the interactive 3×3 **Performance (`1–3`) × Potential (`1–3`)** `NineBoxGrid`, track readiness window (`Ready Now`, `6-12 Months`, `1-2 Years`), flight risk (`Low`/`Medium`/`High`), and named backup successor (`PUT /api/performance/succession`, `DELETE /api/performance/succession/{id}`).
4. **1-on-1 Coaching (`one-on-ones`)**: Schedule manager check-ins (`POST /api/performance/one-on-ones`) and log sentiment (`5-Energized` .. `1-Needs Support`) + shared action items upon completion (`PATCH /api/performance/one-on-ones/{id}/complete`). Recency feeds into Attrition Flight Risk scoring.
5. **360° Feedback (`feedback-360`)**: Collect structured multi-rater evaluations (`Peer`, `Cross-Functional Partner`, `Direct Report (Upward)`, `Manager`) via `POST /api/performance/feedback-360`.
6. **Merit Cycles (`merit-cycles`)**: Propose salary merit percentages (`MeritPercent`) + equity/bonus awards (`POST /api/performance/merit-cycles`), then apply calibrated hikes (`POST /api/performance/merit-cycles/{id}/apply`) which atomically adjust `Employee.BaseSalary` and append a `SalaryRevision`.
7. **PIP Workflows (`pip-workflows`)**: Track structured Performance Improvement Plans (`30`/`60`/`90 Days`), measurable deliverables, milestone reviews, and outcome transitions (`PATCH /api/performance/pips/{id}`).

---

## 3. Product Screenshots

### Performance Goals & OKRs (`/performance` → `goals`)
![Performance Goals](../screenshots/10-performance/performance-goals.png)

### Succession Planning & 9-Box Talent Calibration Grid
![9-Box Talent Grid](../screenshots/10-performance/nine-box-grid.png)

### Merit Cycles & Compensation Calibration
![Merit Cycles](../screenshots/10-performance/merit-cycles.png)

### Performance Improvement Plans (PIP Workflows)
![PIP Workflows](../screenshots/10-performance/pip-workflows.png)

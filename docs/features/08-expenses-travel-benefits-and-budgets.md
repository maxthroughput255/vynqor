# 08 · Expense Claims, Multi-Currency Travel, Benefits & Department Budgets

## 1. Scope & Ownership

- **Routes**: `/expenses`, `/benefits`, `/budgets`
- **Tenant Module Gate**: `/expenses` & `/benefits` are `Core`; `/budgets` requires `Payroll` module enabled
- **RBAC Permissions**: `expenses.submit`, `expenses.approve`, `benefits.manage`, `budgets.manage`, `payroll.view`, `payroll.run`, `departments.manage`
- **Backend Controllers**: `ExpensesController` (`api/expenses`), `TravelController` (`api/travel`), `BenefitsController` (`api/benefits`), `BudgetsController` (`api/budgets`)
- **Application Layer**:
  - [ExpenseFeatures.cs](../../api/src/Hrms.Application/Features/Expenses/ExpenseFeatures.cs)
  - [TravelFeatures.cs](../../api/src/Hrms.Application/Features/Travel/TravelFeatures.cs)
  - [BenefitFeatures.cs](../../api/src/Hrms.Application/Features/Benefits/BenefitFeatures.cs)
  - [BudgetFeatures.cs](../../api/src/Hrms.Application/Features/Budgets/BudgetFeatures.cs)
- **Domain Entities**: `ExpenseClaim`, `TravelRequest`, `BenefitPlan`, `BenefitEnrollment`, `SalaryRevision`, `DepartmentBudget`
- **Frontend**: [ExpensesWorkspace.tsx](../../ui/src/features/expenses/ExpensesWorkspace.tsx), [BenefitsWorkspace.tsx](../../ui/src/features/benefits/BenefitsWorkspace.tsx), [BudgetsWorkspace.tsx](../../ui/src/features/budgets/BudgetsWorkspace.tsx)

---

## 2. Functional Capabilities & Business Rules

### 2.1 Expense Claims & Azurite Receipts (`/expenses` — `claims` tab)
- Staff submit categorized claims (`Travel`, `Meals`, `Home Office`, `Software`, `Equipment`, amount `$0.01–$25,000`) with optional file receipt (<= 10 MB PDF/image/TXT/CSV) stored in Azurite under `{tenantSlug}/expenses/{employeeId}/{guid}{ext}`.
- Approval/Decline/Reimbursement transitions (`POST /api/expenses/{id}/decision`) feed approved claims into payroll (`ReimbursementPay`) and emit webhook event `expense.approved`.
- Signed-in preview downloads receipt streams via `GET /api/expenses/{id}/receipt`.

### 2.2 Multi-Currency Travel Requests & Per Diem Advances (`/expenses` — `travel` tab)
- Calculates per-diem allowances using FX conversion & destination city tiers (`GET /api/travel/rates` supporting INR/USD/EUR/GBP/SGD/AED estimates), total estimated trip cost, and optional cash advance requested (`POST /api/travel`).
- Manager/HR decision (`PATCH /api/travel/{id}/decision`) approves or rejects travel budgets and advance payouts.

### 2.3 Benefits Plans & Total Compensation Timeline (`/benefits` — 2 Sub-Tabs)
1. **Benefit Plans (`plans`)**: Configure Health, Dental, Vision, Retirement, Wellness, and Life Insurance plans with employer/employee monthly splits (`POST /api/benefits/plans`); staff enroll with Coverage Tier (`Employee Only`, `Employee & Spouse`, `Full Family` via `POST /api/benefits/enroll`).
2. **Compensation Timeline (`compensation`)**: Chronological salary progression and revision audit trail (`GET /api/benefits/compensation-timeline`).

### 2.4 Department Headcount Caps & Compensation Budgets (`/budgets`)
- Tracks per-department fiscal year (`FY 2025`–`FY 2027`) annual compensation envelopes and headcount ceilings against live SQL Server counts of active staff salaries (`CommittedAnnualPayroll`) and open `JobRequisitions` (`GET /api/budgets`, `PUT /api/budgets`). Visualizes variance via `BarChart` (`Annual Budget` vs `Committed Salaries`).

---

## 3. Product Screenshots

### Expense Claims (`/expenses` → `claims`)
![Expense Claims](../screenshots/08-expenses-benefits-budgets/expense-claims.png)

### Multi-Currency Travel & Per Diem
![Travel Requests](../screenshots/08-expenses-benefits-budgets/travel-requests.png)

### Benefits Plans & Total Compensation Timeline (`/benefits`)
![Benefit Plans](../screenshots/08-expenses-benefits-budgets/benefit-plans.png)
![Compensation Timeline](../screenshots/08-expenses-benefits-budgets/compensation-timeline.png)

### Department Budgets & Headcount Caps (`/budgets`)
![Department Budgets](../screenshots/08-expenses-benefits-budgets/department-budgets.png)

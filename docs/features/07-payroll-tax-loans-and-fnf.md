# 07 · Monthly Payroll Engine, Tax Regime Shields, Loans & Final Settlements

## 1. Scope & Ownership

- **Route**: `/payroll`
- **Tenant Module Gate**: `Payroll`
- **RBAC Permissions**: `payroll.view`, `payroll.run` (employees can also submit personal `TaxDeclarations` and `SalaryLoans` requests)
- **Backend Controller**: `PayrollController` (`api/payroll`)
- **Application Layer**:
  - [PayrollFeatures.cs](../../api/src/Hrms.Application/Features/Payroll/PayrollFeatures.cs)
  - [PayrollOperationsFeatures.cs](../../api/src/Hrms.Application/Features/Payroll/PayrollOperationsFeatures.cs)
  - [HrmsPolicyRulesService.cs](../../api/src/Hrms.Application/Features/Workspace/HrmsPolicyRulesService.cs)
- **Domain Entities**: `PayrollRecord`, `TaxDeclaration`, `SalaryLoan`, `FinalSettlement`, `ExpenseClaim`, `WorkShiftAssignment`, `OrganizationPolicy`
- **Frontend**: [PayrollWorkspace.tsx](../../ui/src/features/payroll/PayrollWorkspace.tsx), `PayslipCard`, `TaxDeclarationCard`, `LoanRecoveryCard` (`storybook/`)

---

## 2. Functional Capabilities & Business Rules

### 2.1 Integrated Monthly Payroll Calculation (`RunMonthlyPayrollCommandHandler`)
1. Queries all active tenant employees and evaluates RulesEngine **`PayrollDeductions`** per employee (`BaseSalary`, role, department, tenure, overtime hours) to resolve `TaxRatePercent`, `BenefitRatePercent`, `BonusAmount`, and `OvertimePay`.
2. **Tax Shield (Old vs New Regime)**: Reads verified `TaxDeclaration` records for the fiscal year; under **Old Regime (Exemptions)** applies `Section 80C` (capped), `80D`, `HRA`, and other declared exemptions divided monthly to shield taxable income.
3. **Earnings Add-Ons**: Includes approved/unsettled `ExpenseClaim` reimbursements (`ReimbursementPay`) and eligible monthly `WorkShiftAssignment` allowances.
4. **Loan EMI Recovery**: Automatically deducts active `SalaryLoan.MonthlyInstallment` (`LoanDeduction`) up to remaining principal and decrements `RemainingBalance` when payroll runs or disburses (`POST /api/payroll/{id}/disburse`, firing webhook `payroll.disbursed`).
5. Generates immutable `PayrollRecord` register rows (`Draft` → `Disbursed`) exportable as CSV (`GET /api/payroll/export`).

### 2.2 Tax Declarations, Salary Loans & Full & Final (F&F) Settlement
- **Tax Declarations (`TaxDeclarations`)**: Employees declare Regime (`Old Regime (Exemptions)` vs `New Regime (Flat Slab)`), Section 80C/80D/HRA amounts (`POST /api/payroll/tax-declarations`), and Payroll Specialists verify/reject declarations (`PATCH /api/payroll/tax-declarations/{id}/verify`).
- **Salary Loans (`SalaryLoans`)**: Staff request salary advances, relocation, medical, or education loans with tenure (`Months`) (`POST /api/payroll/loans`); Payroll approves (`PATCH /api/payroll/loans/{id}/decision`) with EMI computation.
- **Full & Final Exit Settlement (`FinalSettlements`)**: Calculates pro-rata salary, leave encashment payout, pending reimbursements, and loan/notice recoveries for exiting staff (`POST /api/payroll/fnf`, settled via `PATCH /api/payroll/fnf/{id}/status`).

---

## 3. Product Screenshots

### Monthly Payroll Register & Interactive Payslip (`/payroll`)
![Monthly Payroll Register](../screenshots/07-payroll/payroll-register.png)

### Tax Declarations (Old vs New Regime)
![Tax Declarations](../screenshots/07-payroll/tax-declarations.png)

### Employee Loans & EMI Recovery
![Loans & EMIs](../screenshots/07-payroll/loans-emis.png)

### Full & Final (F&F) Exit Settlements
![Final Settlements](../screenshots/07-payroll/final-settlements.png)

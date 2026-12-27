# 06 · Leave Approvals, Balance Governance, Rollover & Delegations

## 1. Scope & Ownership

- **Route**: `/leaves`
- **Tenant Module Gate**: `Leaves`
- **RBAC Permissions**: `leaves.submit`, `leaves.approve`, `team.manage` (Year-End Rollover requires `leaves.approve` or `policy.manage`)
- **Backend Controller**: `LeaveRequestsController` (`api/leaverequests`)
- **Application Layer**:
  - [LeaveRequestFeatures.cs](../../api/src/Hrms.Application/Features/LeaveRequests/LeaveRequestFeatures.cs)
  - [DelegationFeatures.cs](../../api/src/Hrms.Application/Features/LeaveRequests/DelegationFeatures.cs)
  - [HrmsPolicyRulesService.cs](../../api/src/Hrms.Application/Features/Workspace/HrmsPolicyRulesService.cs)
- **Domain Entities**: `LeaveRequest`, `ApprovalDelegation`, `Employee`, `OrganizationPolicy`
- **Frontend**: [LeavesWorkspace.tsx](../../ui/src/features/leaves/LeavesWorkspace.tsx), `TeamCalendar`, `LeaveApprovalCard` (`storybook/`)

---

## 2. Functional Capabilities & Business Rules

### 2.1 Leave Submission & Policy RulesEngine Integration (`LeaveRequests`)
- Supports leave types (`LeaveType`: `Annual`, `Sick`, `Remote`, `Parental` — stored as `nvarchar` via `.HasConversion<string>()`).
- **RulesEngine Guard (`LeaveApproval` & `LeaveEntitlements`)**:
  - Before creating a request (`SubmitLeaveRequestCommandHandler`), evaluates `LeaveApproval` workflow against role, department, tenure years, request days, and active employee status.
  - Supports automatic rule rejection (e.g., excessive consecutive days without exception) AND **auto-approval** for qualifying short sick/remote leave rules.
  - Validates sufficient `AnnualLeaveBalance` or `SickLeaveBalance` before submission.
- **Approval & Balance Deduction (`DecideLeaveRequestCommandHandler`)**:
  - Enforces that approver holds `leaves.approve`, manages the requester in `teamScope`, or holds an active `ApprovalDelegation` on behalf of an executive/manager.
  - Approval deducts `DaysCount` from `Employee.AnnualLeaveBalance` or `Employee.SickLeaveBalance`, updates employee attendance/status notes when applicable, writes audit trail, and triggers webhook event `leave.approved`.

### 2.2 Approval Delegations & Year-End Leave Rollover
- **Out-of-Office Approval Delegations (`ApprovalDelegations`)**:
  - Approvers delegate leave/expense/timesheet authority to a peer or deputy for a specified date window (`StartDate`..`EndDate`, scope, notes via `POST /api/leaverequests/delegations`), and can revoke active delegations immediately (`POST /api/leaverequests/delegations/{id}/revoke`).
- **Year-End Balance Rollover (`POST /api/leaverequests/year-end-rollover`)**:
  - Executes annual leave quota reset + configurable carry-forward cap across active staff, posting an audit log summary (`LeaveYearEndRolloverExecuted`).

---

## 3. API Endpoints Summary

- `GET /api/leaverequests`, `POST /api/leaverequests`, `POST /api/leaverequests/{id}/decision`
- `GET /api/leaverequests/delegations`, `POST /api/leaverequests/delegations`, `POST /api/leaverequests/delegations/{id}/revoke`
- `POST /api/leaverequests/year-end-rollover`

---

## 4. Product Screenshots

### Leave Requests & Shared Team Calendar (`/leaves`)
![Leave Approvals](../screenshots/06-leaves/leave-requests.png)

### Out-of-Office Approval Delegations
![Approval Delegations](../screenshots/06-leaves/leave-delegations.png)

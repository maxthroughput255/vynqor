# 05 · Attendance Register, Geo-Fenced Punches, Shift Rosters & Holidays

## 1. Scope & Ownership

- **Routes**: `/attendance`, `/shifts`, `/holidays`
- **Tenant Module Gate**: `Attendance` governs `/attendance` and `/shifts`; `/holidays` is Core
- **RBAC Permissions**: `employees.view`, `employees.manage`, `team.manage`, `shifts.manage` (all staff can clock in/out, submit punches, regularizations, comp-off claims, and shift swap requests)
- **Backend Controllers**: `AttendanceController` (`api/attendance`), `ShiftsController` (`api/shifts`), `HolidaysController` (`api/holidays`), `ReportsController` (`api/reports/attendance.csv`)
- **Application Layer**:
  - [AttendanceFeatures.cs](../../api/src/Hrms.Application/Features/Attendance/AttendanceFeatures.cs)
  - [AttendanceRegularizationFeatures.cs](../../api/src/Hrms.Application/Features/Attendance/AttendanceRegularizationFeatures.cs)
  - [PunchAndGeoFeatures.cs](../../api/src/Hrms.Application/Features/Attendance/PunchAndGeoFeatures.cs)
  - [ShiftFeatures.cs](../../api/src/Hrms.Application/Features/Scheduling/ShiftFeatures.cs)
  - [HolidayFeatures.cs](../../api/src/Hrms.Application/Features/Holidays/HolidayFeatures.cs)
- **Domain Entities**: `AttendanceLog`, `AttendanceRegularization`, `CompOffCredit`, `OfficeGeoZone`, `AttendancePunch`, `WorkShiftAssignment`, `ShiftSwapRequest`, `CompanyHoliday`
- **Frontend**: [AttendanceAndHolidaysWorkspaces.tsx](../../ui/src/features/attendance/AttendanceAndHolidaysWorkspaces.tsx), [ShiftsWorkspace.tsx](../../ui/src/features/shifts/ShiftsWorkspace.tsx), `PunchTimelineCard` (`storybook/`)

---

## 2. Functional Capabilities & Business Rules

### 2.1 Attendance Operations (`/attendance` — 4 Sub-Tabs)
1. **Attendance Register (`logs`)**:
   - Quick daily **Clock In** (`POST /api/attendance/clock-in`) and **Clock Out** (`POST /api/attendance/clock-out`) plus historical manual log (`POST /api/attendance/log`) with work modes (`Office`, `Remote`, `Half Day`). Computes worked hours and sets `Employee.AttendanceStatus` (`Present`, `Remote`, etc.).
2. **Regularizations (`regularizations`)**:
   - Staff request retrospective attendance correction for `Missed Punch`, `Late Check-In Exemption`, `Remote Network Sync`, or `Shift Window Adjustment` (`POST /api/attendance/regularizations`). Approved regularizations patch the underlying `AttendanceLog`.
3. **Comp-Off Credits (`compoff`)**:
   - Employees claim compensatory time-off days worked on weekends/holidays (`POST /api/attendance/comp-off`); Manager/HR approval credits `Employee.AnnualLeaveBalance` automatically (`PATCH /api/attendance/comp-off/{id}/decision`).
4. **Punches & Geo-Zones (`punches`)**:
   - Multi-punch timeline (`In` / `Out` breaks via `POST /api/attendance/punch`) paired with Haversine distance verification against configured office perimeters (`OfficeGeoZone`: `Latitude`, `Longitude`, `RadiusMeters`), flagging `IsWithinGeoFence` per punch and rendered via `PunchTimelineCard`. HR can register new office geo-zones (`POST /api/attendance/geo-zones`).

### 2.2 Shift Scheduling & Swap Approvals (`/shifts` — 3 Sub-Tabs)
1. **Shift Roster (`roster`)**: Assign `Morning`, `Day`, `Evening`, `Night`, or `On-Call` shift patterns to employees with shift allowances.
2. **Swap Requests (`swaps`)**: Staff initiate peer shift swaps (`POST /api/shifts/swaps`) routed for manager approval (`POST /api/shifts/swaps/{id}/decide`).
3. **Timezone Coverage (`timezone-overlap`)**: Interactive coverage heatmap across shift regions (`TimezoneCoverageMap`).

### 2.3 Company Holidays (`/holidays`)
- Calendar list of mandatory and optional public holidays by region (`HolidayDate`, `Region`, `IsOptional`), seeded automatically for newly provisioned tenants and surfaced across payroll/leave planning.

---

## 3. Product Screenshots

### Attendance Register (`/attendance`)
![Attendance Register](../screenshots/05-attendance-shifts/attendance-register.png)

### Geo-Fenced Multi-Punch Timeline
![Geo-Fenced Punches](../screenshots/05-attendance-shifts/attendance-punches.png)

### Shift Roster & Global Timezone Coverage (`/shifts`)
![Shift Roster](../screenshots/05-attendance-shifts/shifts-roster.png)
![Shift Timezone Coverage](../screenshots/05-attendance-shifts/shifts-timezone.png)

### Holidays Calendar (`/holidays`)
![Company Holidays](../screenshots/05-attendance-shifts/holidays.png)

---
name: react-rtk-ui
description: >-
  Enforce React 19, TypeScript, Redux Toolkit, RTK Query, and @oceanslate/ui
  composition standards in ui/. Use whenever creating or modifying HRMS screens,
  modals, drawers, API slices, or Redux state.
---

# React + Redux Toolkit + `@oceanslate/ui` Frontend Standards (`ui/`)

Follow these rules for all frontend code inside `ui/src/`.

## 1. Component Reuse First

- Compose screens strictly from `@oceanslate/ui` primitives (`Navbar`, `SidebarNav`, `PageHeader`, `DataGrid`, `OrgChart`, `Drawer`, `Modal`, `ConfirmDialog`, `StatCard`, `BarChart`, `DonutChart`, `Toast`, etc.).
- If a reusable widget does not exist yet in `@oceanslate/ui`, build and export it in `storybook/` first rather than writing custom one-off HTML/CSS controls inside `ui/`.

## 2. State & Data Fetching Architecture

- **Server State (`ui/src/store/hrmsApi.ts`)**:
  - All HTTP reads and writes go through `hrmsApi` RTK Query endpoints (`builder.query` / `builder.mutation`). Never call raw `fetch` or `axios` inside components.
  - Define explicit `providesTags` and `invalidatesTags` (`Dashboard`, `Departments`, `Employees`, `OrgHierarchy`, `LeaveRequests`, `Payroll`) so mutations refresh affected views automatically.
  - Extract user-friendly error messages via `getApiErrorMessage(err, fallback)`.
- **Client UI State (`ui/src/store/uiSlice.ts`)**:
  - Keep navigation (`section`), theme (`theme`), typography (`fontKey`), active drawer selection (`inspectedEmployeeId`), and notifications (`toast`) in Redux Toolkit slices using typed `useAppDispatch` and `useAppSelector`.

## 3. Consistent App Shell Structure

- Dock `<Navbar flush onMenuClick={...} />` in `<header className="sticky-top">`.
- Render `<SidebarNav flush />` inside `d-none lg:d-flex` on desktop and inside a `<Drawer placement="start">` on `< lg` screens, sharing `sidebarSections` and `sidebarFooter` without duplication.
- Render `<PageHeader />` at the top of `<main>` for every module screen with breadcrumb trail, consistent `h4` title, subtitle, and right-aligned primary actions above a `p-3 md:p-4` workspace container.

## 4. Verification

Before finishing any `ui/` change:
1. Run `npm run typecheck` in `c:\Projects\Personal\vynqor`.
2. Run `npm run build:ui` and confirm Vite builds with zero TypeScript or bundling errors.

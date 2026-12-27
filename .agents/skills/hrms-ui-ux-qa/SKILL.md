---
name: hrms-ui-ux-qa
description: >-
  Audit and polish HRMS UI copy, visual hierarchy, edge-to-edge alignment,
  theme contrast, and mobile responsiveness across ui/ and storybook/. Use
  whenever finalizing UI screens, reviewing layouts, or fixing visual bugs.
---

# HRMS UI/UX & Copy Quality Assurance

Run this checklist on every UI feature or visual polish pass before handing work back to the user.

## 1. Business-Only UI Copy (Zero Tech Leakage)

Business screens must read like a polished HR product, never like developer documentation.

- **Forbidden in all user-visible text** (navbar badges, page headers, KPI deltas, chart subtitles, table titles, empty states, loading labels, modal subtitles, error alerts, and toasts):
  - Database/environment names: `SQL Server`, `TestDB`, `localhost`, `port 5022`
  - Architecture/libraries: `EF Core`, `Dapper`, `CQRS`, `Redux`, `RTK Query`, `AG Grid`, `Bootstrap`, `Storybook`
  - Code symbols: command/query/handler names (e.g. `UpdateEmployeeCommand`), endpoint paths, or stack traces.
- Write concise domain language instead (e.g., `"Active staff across departments"`, `"Review pending requests and update employee leave balances"`).

## 2. Shell Alignment & Visual Hierarchy

- **No floating chrome gaps**: Use `flush` on `Navbar` and `SidebarNav` in the main workspace so navigation bars dock edge-to-edge with crisp `1px` dividers (`border-bottom`, `border-right`).
- **Uniform Screen Headers**: Every module screen must start with `<PageHeader />` separated from `<div className="p-3 md:p-4 ...">` content, using compact `size="sm"` breadcrumbs aligned flush above the title.
- **No double-heading clutter**: Keep card/grid titles inside the workspace brief when `PageHeader` already establishes the screen title.

## 3. Mobile Responsiveness (`320px` – `1440px`)

- Top `Navbar` must never overflow horizontally: collapse links (`onMenuClick`), move secondary controls (`FontPicker`) out of the narrow navbar below `md` (`d-none md:d-block`) into the mobile navigation `<Drawer>`, and open `SidebarNav` from the hamburger trigger.
- Use `.ocean-search-input` on toolbar search inputs so toolbars wrap cleanly on `< 576px` viewports.
- Confirm both `[data-bs-theme="light"]` and `[data-bs-theme="dark"]` maintain readable contrast.

## 4. Verification Commands

Run in `c:\Projects\Personal\vynqor`:
1. Technical-copy check:
   `Select-String -Path "ui\src\App.tsx" -Pattern "sql server|rtk|redux|dapper|ef core|testdb|cqrs|ag grid|5022|command" -CaseSensitive:$false` -> 0 matches.
2. Bootstrap 5 class check across `ui/` and `storybook/` -> 0 matches.
3. `npm run typecheck` and `npm run build:ui`.

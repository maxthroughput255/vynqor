# `@oceanslate/ui` — Bootstrap 6.0 Design System & Component Library

> Visual component library powering **Vynqor**, built with **Bootstrap 6.0** (`bootstrap@6.0.0-alpha.2`), **React 19**, **TypeScript**, **Lucide Icons**, **AG Grid Community v37**, **Recharts / D3 Geo + TopoJSON**, and **15 Google Fonts / 8 Color Hunt Palettes**.

[Full Visual Component Showcase (73 Screenshots)](../docs/storybook/README.md) · [Interactive Storybook Server (`:6006`)](http://127.0.0.1:6006)

---

## Visual Highlights

| Curated Color Palettes | Workforce AG DataGrid | Global Workforce Choropleth |
| :---: | :---: | :---: |
| ![Color Palette Picker](../docs/screenshots/storybook/01-foundations/color-palette-picker.png) | ![AG DataGrid](../docs/screenshots/storybook/04-data-viz/ag-datagrid.png) | ![World Map](../docs/screenshots/storybook/04-data-viz/world-map.png) |

| 9-Box Talent Calibration Grid | Visual RulesEngine Policy Builder | Organization Hierarchy Chart |
| :---: | :---: | :---: |
| ![9-Box Grid](../docs/screenshots/storybook/06-talent-ops/nine-box-grid.png) | ![Policy Rule Builder](../docs/screenshots/storybook/05-hrms-core/policy-rule-builder.png) | ![Org Chart](../docs/screenshots/storybook/05-hrms-core/org-chart.png) |

---

## Component Catalog (`6` Visual Guides)

1. [Foundations, Colors, Fonts & Text Scale](../docs/storybook/01-foundations-and-theming.md)
2. [Primitives, Form Controls & Feedback States](../docs/storybook/02-primitives-forms-and-feedback.md)
3. [Layout Shell, Navigation, Auth Patterns & Overlays](../docs/storybook/03-layout-navigation-and-overlays.md)
4. [Data Grids, Tables, Lists, Charts & Geo Maps](../docs/storybook/04-data-charts-and-maps.md)
5. [HRMS Core Operations, Time, Travel & Payroll Cards](../docs/storybook/05-hrms-core-and-payroll-components.md)
6. [Talent Acquisition, Performance, Resource Pool & Enterprise Ops](../docs/storybook/06-talent-performance-and-enterprise-ops.md)

---

## Authoring Rules

- **Strict Bootstrap 6.0 Breakpoints**: Always use colon prefixes (`sm:col-6`, `md:px-4`, `lg:flex-row`, `xl:col-4`), never Bootstrap 5 hyphens (`col-sm-6`).
- **Dark Mode First**: Target semantic CSS variables (`--bg-body`, `--bg-1..3`, `--fg-1..3`, `--border-color`, `--ds-primary`) so every component switches cleanly under `[data-bs-theme="dark"]`.
- **Commands**:
  ```powershell
  npm run dev:storybook       # Launch live Storybook at http://127.0.0.1:6006
  npm run build:storybook     # Build static catalog into storybook/storybook-static
  npm --workspace=storybook run test
  ```

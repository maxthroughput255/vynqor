# 14 · `@oceanslate/ui` Design System, Themes, Typography & Responsive Shell

## 1. Scope & Ownership

- **Routes**: `/appearance` (`ui/`), Storybook Catalog (`http://127.0.0.1:6006`)
- **Workspaces**: `storybook/` (`@oceanslate/ui`), `ui/` ([App.tsx](../../ui/src/App.tsx), [AppearanceWorkspace.tsx](../../ui/src/features/appearance/AppearanceWorkspace.tsx), [uiSlice.ts](../../ui/src/store/uiSlice.ts))
- **Typography & Theme Registries**: `storybook/src/utils/fonts.ts`, `storybook/src/utils/palettes.ts`, `storybook/src/utils/textSizes.ts`, `storybook/src/styles/design-system.scss`

---

## 2. Capabilities & Design System Standards

### 2.1 Bootstrap 6.0 Grid & Responsive Rules
- Uses strict **Bootstrap 6.0 colon responsive prefixes** (`sm:col-6`, `md:col-4`, `xl:col-3`, `lg:d-flex`, `md:p-4`) compiled in `storybook/dist/design-system.css`.
- Mobile navigation (`< 992px`) switches cleanly to slide-out navigation drawer (`Drawer`), with full edge-to-edge `<Navbar flush />`, collapsible desktop icon sidebar (`<SidebarNav flush collapsed={...} />`), and `<PageHeader />` breadcrumbed page headers.
- Global Keyboard Quick Search (**Command Palette**, `Ctrl+K` / `Cmd+K`) indexes all accessible navigation sections and quick actions (`Add Employee`, `Bulk Import`, `Request Time Off`).

### 2.2 Workspace Personalization (`/appearance`)
- **Color Mode**: Instant Dark / Light mode toggle (`data-bs-theme`, synced across Redux `uiSlice` & `localStorage`), including AG Grid dark-mode compliance (`ag-theme-quartz` / `--ag-*` tokens) and Storybook CSS variables (`--bg-body`, `--fg-1..3`, `--border-color`).
- **Color Hunt Palettes (`ColorPalettePicker`)**: Switchable curated palettes harmonized with Vynqor oceanic blues (`OceanSlate` + 7 companion palettes) that dynamically update CSS `--ds-primary` / accent tokens.
- **Seasonal Top Navbar Header Themes (`NavbarThemePicker`)**: Outlook-style header banner gallery (`Brand Solid`, `Winter Holiday`, `Festival of Lights`, `Midnight Celebration`, `Northern Aurora`, `Autumn Canopy`, `Spring Blossom`, `Geometric Blueprint`, plus custom banner image upload/URL with auto contrast scrim).
- **Typography Picker (`FontPicker`)**: 15 curated SaaS fonts (`AlbertSans`, `Inter`, `Roboto`, `Teachers`, `Ubuntu`, `Urbanist`, `Pacifico`, `Manrope`, `SpaceGrotesk`, `Questrial`, `Orbitron`, `Honk`, `Mulish`, `Outfit`, `GoogleSansFlex`) defaulted to `Inter`.
- **SaaS Readability Scale (`TextSizePicker`)**: 3 calibrated readability sizes (`Compact`, `Standard`, `Comfortable`) updating root body & heading typography cleanly.

### 2.3 Component Catalog (`50` Component Families in `storybook/src/components/`)
- **Layout & Navigation**: `Navbar`, `SidebarNav`, `PageHeader`, `Drawer`, `Modal`, `Tabs`, `Accordion`, `CommandPalette`, `FilterBar`.
- **Data & Visualization**: `DataGrid` (AG Grid Enterprise-styled wrapper with dark mode + pagination), `DataTable`, `ListView`, `StatCard`, `DetailList`, `OrgChart`, `PipelineBoard`, `Timeline`, `BarChart`, `DonutChart`, `LineChart`, `HeatmapChart`, `RadialGauge`, `Sparkline`, `WorldMap`, `GeoDistributionCard`, `TimezoneCoverageMap`.
- **HRMS Domain Cards**: `EmployeeCard`, `UserProfileCard`, `LoginCard`, `TenantCard`, `NotificationCenter`, `LeaveApprovalAndPayslip`, `AttendanceRequestCard`, `PunchTimelineCard`, `TaxAndLoanCards`, `CandidateEvaluationCard`, `MeritAndPipCard`, `FlightRiskCard`, `NineBoxGrid`, `ProjectTimesheetCard`, `ResourceAllocationCard`, `TravelRequestCard`, `EnterpriseOperations`, `SocialAndWikiCard`, `PolicyRuleBuilder`, `BulkImportModal`, `DocumentPreviewModal`, `ChangePasswordModal`.

---

## 3. Product Screenshots

### Appearance, Typography & Palettes — Light vs Dark Mode (`/appearance`)
![Appearance Light Mode](../screenshots/14-design-system/appearance-light.png)
![Appearance Dark Mode](../screenshots/14-design-system/appearance-dark.png)

### Seasonal Top Navbar Header Vibe (`/appearance` → `Winter Holiday`)
![Seasonal Header Navbar](../screenshots/14-design-system/seasonal-navbar-christmas.png)

### Global Command Palette (`Ctrl+K`)
![Command Palette](../screenshots/14-design-system/command-palette.png)

### Mobile Responsive Viewport (`390x844`)
![Mobile Responsive Shell](../screenshots/14-design-system/mobile-shell.png)

### `@oceanslate/ui` Storybook Component Catalog (`:6006`)
![Storybook Catalog](../screenshots/14-design-system/storybook-catalog.png)

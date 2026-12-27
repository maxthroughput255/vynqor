---
summary: Monorepo coding standards for vynqor (storybook/, api/, ui/)
---

# vynqor Coding Standards

Always follow these baseline rules across all three workspaces (`storybook/`, `api/`, `ui/`):

1. **Design System First (`storybook/` — `@oceanslate/ui`)**:
   - Build reusable primitives in `storybook/src/components/` first, export them in `storybook/src/index.ts`, and add `.stories.tsx`.
   - Use **Bootstrap 6.0 colon breakpoint prefixes** (`sm:col-4`, `md:px-4`, `lg:flex-row`, `lg:d-flex`, `xl:col-7`) — never Bootstrap 5 hyphen prefixes (`col-sm-4`, `flex-lg-row`, `d-lg-flex`), and verify new responsive classes exist in `storybook/dist/design-system.css`.
   - Keep UI mobile-responsive (`< 992px` mobile drawer navigation, `.ocean-search-input` toolbars, no horizontal overflow).

2. **Backend CQRS (`api/` — .NET 10)**:
   - Writes use `ICommand` / `IHrmsWriteDbContext` (EF Core with `BusinessRuleException` / `NotFoundException`).
   - Reads use `IQuery` / `IDbConnectionFactory` (Dapper parameterized SQL returning parameterless-constructor `class` DTOs).
   - Controllers inject `ISender` only. Test all changes with `dotnet test api/HrmsApi.slnx`.

3. **Frontend & UX Copy (`ui/`)**:
   - Use Redux Toolkit (`uiSlice.ts`) for UI state and RTK Query (`hrmsApi.ts`) for all API calls.
   - Use `<Navbar flush />`, `<SidebarNav flush />`, and `<PageHeader />` consistently on every module screen.
   - **Never display technical stack details in business UI copy** (no `SQL Server`, `TestDB`, `EF Core`, `Dapper`, `CQRS`, `RTK Query`, `AG Grid`, handler names, or ports).

4. **Specialized Skills (Activate by Task)**:
   - `hrms-feature-workflow`: End-to-end feature sequencing (`storybook` -> `api` -> `ui`).
   - `bootstrap6-design-system`: Bootstrap 6 tokens, components, and Storybook authoring.
   - `dotnet-cqrs-api`: .NET 10 Clean Architecture, EF Core/Dapper CQRS, and xUnit standards.
   - `react-rtk-ui`: React 19, Redux Toolkit, RTK Query, and `@oceanslate/ui` screens.
   - `hrms-ui-ux-qa`: Business-only copy, shell alignment, and mobile responsiveness QA.

---
name: hrms-feature-workflow
description: >-
  End-to-end feature development workflow for the vynqor monorepo
  (storybook/, api/, ui/). Use whenever the user asks to add a new feature,
  screen, module, or workflow to the HRMS application.
---

# HRMS End-to-End Feature Workflow (`storybook` -> `api` -> `ui`)

Follow this strict sequence for every new HRMS feature in `vynqor` so the design system, .NET CQRS backend, and React Redux Toolkit frontend stay synchronized.

> **Companion Standards Skills**: Also follow `bootstrap6-design-system` (for `storybook/`), `dotnet-cqrs-api` (for `api/`), `react-rtk-ui` (for `ui/`), and `hrms-ui-ux-qa` (for copy, alignment, and mobile responsiveness before finishing).

## 1. Design System First (`storybook/` — `@oceanslate/ui`)

1. Inspect `storybook/src/index.ts` to verify whether all required UI components already exist.
2. If any component is missing or needs a new reusable variant:
   - Implement it in `storybook/src/components/<ComponentName>/<ComponentName>.tsx` using Bootstrap 6.0 tokens (`--primary-*`, `--secondary-*`, `--bg-*`, `--fg-*`, `var(--body-font-family)`).
   - Add interactive stories in `storybook/src/components/<ComponentName>/<ComponentName>.stories.tsx`.
   - Export the component and its TypeScript types from `storybook/src/index.ts`.
3. Never build one-off UI widgets directly inside `ui/` if they are reusable design system primitives.
4. **Bootstrap 6 Responsive Classes**: Use Bootstrap 6.0 colon breakpoint prefixes (`sm:col-6`, `md:col-4`, `lg:flex-row`, `xl:col-7`) — NOT Bootstrap 5 hyphen prefixes (`col-sm-6`, `flex-lg-row`).

## 2. Backend CQRS Feature (`api/` — .NET 10 + EF Core Writes + Dapper Reads)

1. **Domain (`Hrms.Domain`)**: Add or update entities/enums if new persistence fields or tables are required.
2. **Commands — EF Core Writes (`Hrms.Application`)**:
   - Create `ICommand<TResult>` and `ICommandHandler<TCommand, TResult>` injecting `IHrmsWriteDbContext`.
   - Enforce domain validations using `BusinessRuleException` and `NotFoundException`.
3. **Queries — Dapper Reads (`Hrms.Application`)**:
   - Create `IQuery<TResult>` and `IQueryHandler<TQuery, TResult>` injecting `IDbConnectionFactory`.
   - Use Dapper-friendly DTO `class`es with parameterless constructors and `{ get; init; }` properties.
4. **API Controller (`Hrms.Api/Controllers/`)**:
   - Inject `ISender` and expose clean REST endpoints (`[HttpGet]`, `[HttpPost]`, `[HttpPut]`, `[HttpDelete]`).
5. **Tests (`Hrms.Application.Tests`)**:
   - Add xUnit tests covering both EF Core write logic and Dapper SQL read queries, then run `dotnet test api/HrmsApi.slnx`.

## 3. Frontend Feature (`ui/` — Redux Toolkit + RTK Query + `@oceanslate/ui`)

1. **RTK Query API (`ui/src/store/hrmsApi.ts`)**:
   - Add typed `builder.query` / `builder.mutation` endpoints with `providesTags` and `invalidatesTags` for automatic cache invalidation.
2. **Redux UI State (`ui/src/store/uiSlice.ts`)**:
   - Keep global UI state (active section, theme, font family, selected IDs, toast notifications) in Redux Toolkit slices using `useAppDispatch` and `useAppSelector`.
3. **UI Screens (`ui/src/`)**:
   - Compose screens strictly from `@oceanslate/ui` components (never raw `fetch` calls or unstyled duplicate components).
   - **Business-Only UI Copy (Strict Rule)**: Never display technical implementation details anywhere in business screens—including subtitles, navbar badges, KPI card deltas, chart descriptions, table titles, modal subtitles, empty states, loading text, error alerts, or toast notifications. Do NOT mention database names (`SQL Server`, `TestDB`), ORMs/libraries (`EF Core`, `Dapper`, `CQRS`, `Redux Toolkit`, `RTK Query`, `AG Grid`), backend commands/endpoints, or port numbers; always write clear, domain-focused HR/business copy instead.

## 4. Verification Checklist

Run and confirm all pass before finishing:
- `dotnet test api/HrmsApi.slnx`
- `npm run typecheck` (checks both `storybook` and `ui`)
- `npm run build:ui`
- `npm run build:storybook`

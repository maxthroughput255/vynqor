# Contributing to Vynqor

Thank you for helping build **Vynqor**! This repository is structured as a synchronized three-workspace monorepo (`storybook/` -> `api/` -> `ui/`). Please follow the standards below so changes stay consistent across the design system, backend API, and frontend UI.

---

## Development Setup

### Option A · Local Dev (SQL Server / LocalDB + Azurite + Node + .NET 10)
1. **Install dependencies**:
   ```powershell
   npm install
   ```
2. **Start local Azurite Blob Storage** (`127.0.0.1:10000`):
   ```powershell
   docker compose -f docker-compose.azurite.yml up -d
   ```
3. **Run `.NET 10` API (`http://localhost:5022`)**:
   ```powershell
   cd api
   dotnet run --project src/Hrms.Api --launch-profile http
   ```
4. **Run React UI (`http://localhost:5173`) & Storybook (`http://127.0.0.1:6006`)**:
   ```powershell
   npm run dev:ui
   npm run dev:storybook
   ```

### Option B · Full Docker Compose Stack
```powershell
cp .env.example .env
# Edit .env and set MSSQL_SA_PASSWORD and AUTH_SIGNING_KEY
docker compose up --build
```

---

## Engineering Conventions

See [AGENTS.md](AGENTS.md) for the complete architectural ruleset:

1. **Design System First (`storybook/` — `@oceanslate/ui`)**:
   - Build reusable primitives in `storybook/src/components/` with `.stories.tsx` and export them in `storybook/src/index.ts`.
   - Use **Bootstrap 6.0 colon breakpoints** (`sm:col-6`, `md:p-4`, `lg:flex-row`)—never Bootstrap 5 hyphen classes (`col-sm-6`).
   - Support both light and `[data-bs-theme="dark"]` color tokens.
2. **Backend CQRS & Multi-Tenancy (`api/` — `.NET 10`)**:
   - Commands (`ICommand`) write via EF Core (`IHrmsWriteDbContext`) and validate domain rules with `BusinessRuleException` / `NotFoundException`.
   - Queries (`IQuery`) read via Dapper (`IDbConnectionFactory`) returning parameterless-constructor `class` DTOs.
   - Keep tenant entities scoped with `ITenantScoped` and respect `SESSION_CONTEXT('TenantId')` RLS.
3. **Frontend (`ui/`)**:
   - Use Redux Toolkit (`uiSlice.ts`, `authSlice.ts`) and RTK Query (`hrmsApi.ts`).
   - Keep UI copy purely business-facing (no `SQL Server`, `EF Core`, `Dapper`, `CQRS`, `RTK Query`, or internal implementation details in UI labels).

---

## Pre-PR Verification Checklist

Before opening a pull request, ensure all checks pass:

```powershell
# Backend tests
dotnet test api/HrmsApi.slnx --configuration Release

# Frontend typechecks, Vitest suites, & builds
npm run typecheck
npm test
npm run build:ui
npm run build:storybook
```

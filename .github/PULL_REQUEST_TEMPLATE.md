## Summary

<!-- Briefly describe the feature, fix, or improvement -->

## Workspaces Changed

- [ ] `storybook/` (`@oceanslate/ui` design system + stories)
- [ ] `api/` (`.NET 10` CQRS + EF Core / Dapper + xUnit)
- [ ] `ui/` (React 19 + RTK Query + TypeScript)
- [ ] `docs/` (Feature markdown & screenshots)

## Verification Checklist

- [ ] `dotnet test api/HrmsApi.slnx --configuration Release` passes
- [ ] `npm run typecheck` passes
- [ ] `npm test` passes
- [ ] `npm run build:ui` and `npm run build:storybook` pass
- [ ] Zero Bootstrap 5 hyphen classes (`col-sm-*`, `d-md-*`, etc.)
- [ ] Zero technical stack copy inside `ui/` business screens

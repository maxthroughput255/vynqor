---
name: dotnet-cqrs-api
description: >-
  Enforce .NET 10 Clean Architecture, CQRS (EF Core writes and Dapper reads),
  SQL Server TestDB conventions, and xUnit test standards in api/. Use whenever
  modifying Hrms.Domain, Hrms.Application, Hrms.Infrastructure, Hrms.Api, or
  Hrms.Application.Tests.
---

# .NET 10 CQRS API Standards (`api/`)

Maintain strict separation between write commands (EF Core) and read queries (Dapper) across `api/src/`.

## 1. Layer & CQRS Boundaries

- **Domain (`Hrms.Domain`)**: Keep entities, enums, and domain invariants persistence-agnostic. Do not reference EF Core or ASP.NET types here.
- **Commands — Writes Only (`Hrms.Application`)**:
  - Implement `ICommand<TResult>` and `ICommandHandler<TCommand, TResult>`.
  - Inject `IHrmsWriteDbContext` (EF Core) for all inserts, updates, deletes, and transactional state changes.
  - Validate business rules explicitly and throw `BusinessRuleException` (400/422) or `NotFoundException` (404).
- **Queries — Reads Only (`Hrms.Application`)**:
  - Implement `IQuery<TResult>` and `IQueryHandler<TQuery, TResult>`.
  - Inject `IDbConnectionFactory` and query SQL Server (`TestDB`) with **Dapper** parameterized SQL (`new { ... }`).
  - Define Dapper DTOs as `class`es with parameterless constructors and `{ get; init; }` properties (avoid positional `record` constructors that break Dapper column materialization when columns are nullable/reordered).
- **Controllers (`Hrms.Api/Controllers/`)**:
  - Keep controllers thin: inject `ISender` only, send the command/query, and return standard HTTP responses (`Ok`, `CreatedAtAction`, `NoContent`). Never inject `DbContext` or `IDbConnectionFactory` directly into controllers.

## 2. Database & Security Hygiene

- Use Windows Authentication (`Integrated Security=True` / `Trusted_Connection=True`) for local `TestDB` configuration; never commit passwords or connection strings containing secrets.
- Always parameterize Dapper SQL queries; never concatenate user input into SQL strings.
- Keep migration scripts or seed data idempotent so API startup never fails on an already-seeded `TestDB`.

## 3. Testing & Verification

1. Add or update xUnit tests in `api/tests/Hrms.Application.Tests/` covering both EF Core command business rules and Dapper SQL read projections.
2. Run `dotnet test api/HrmsApi.slnx` and confirm zero failures before finishing.

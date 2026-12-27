# HRMS API (.NET 10 + CQRS + EF Core Writes + Dapper Reads)

Clean Architecture ASP.NET Core Web API implementing **CQRS** with:
- **Commands (Writes)**: Entity Framework Core (`HrmsWriteDbContext`) with SQL Server (`Microsoft.EntityFrameworkCore.SqlServer`)
- **Queries (Reads)**: Dapper (`IDbConnectionFactory` + `Microsoft.Data.SqlClient`) for fast projection & analytical queries
- **CQRS Dispatcher**: Lightweight zero-dependency `ISender` (`ICommand<T>`, `IQuery<T>`)

## Solution Structure
- `src/Hrms.Domain` — Entities (`Department`, `Employee`, `LeaveRequest`, `PayrollRecord`) and enums
- `src/Hrms.Application` — CQRS abstractions, EF Core write command handlers, Dapper read query handlers
- `src/Hrms.Infrastructure` — `HrmsWriteDbContext`, EF configurations, `SqlConnectionFactory`, `DatabaseInitializer`
- `src/Hrms.Api` — Controllers (`Departments`, `Employees`, `LeaveRequests`, `Analytics`), Swagger UI, exception middleware
- `tests/Hrms.Application.Tests` — xUnit tests for EF Core command handlers and Dapper query handlers

## Run Locally
1. Configured for SQL Server `localhost` (`TestDB`) with Windows Authentication (`Integrated Security=True;Trusted_Connection=True`) in `src/Hrms.Api/appsettings.json`.
2. Run tests:
   ```powershell
   dotnet test
   ```
3. Run the API & open Swagger UI (`/swagger`):
   ```powershell
   dotnet run --project src/Hrms.Api
   ```

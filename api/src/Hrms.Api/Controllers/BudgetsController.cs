using Hrms.Api.Security;
using Hrms.Application.Abstractions.CQRS;
using Hrms.Application.Features.Budgets;
using Microsoft.AspNetCore.Mvc;

namespace Hrms.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[RequirePermission("budgets.manage", "payroll.view", "payroll.run", "departments.manage")]
public sealed class BudgetsController(ISender sender) : ControllerBase
{
    [HttpGet]
    [ProducesResponseType(typeof(IReadOnlyList<DepartmentBudgetOverviewDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetAll([FromQuery] int fiscalYear = 2026, CancellationToken ct = default)
    {
        var rows = await sender.QueryAsync(new GetDepartmentBudgetsQuery(fiscalYear), ct);
        return Ok(rows);
    }

    [HttpPut]
    [RequirePermission("budgets.manage", "payroll.run", "departments.manage")]
    [ProducesResponseType(typeof(object), StatusCodes.Status200OK)]
    public async Task<IActionResult> Upsert([FromBody] UpsertDepartmentBudgetRequest body, CancellationToken ct)
    {
        var id = await sender.SendAsync(
            new UpsertDepartmentBudgetCommand(
                body.DepartmentId,
                body.FiscalYear,
                body.HeadcountCap,
                body.AnnualCompensationBudget,
                body.Notes),
            ct);
        return Ok(new { id });
    }
}

public sealed record UpsertDepartmentBudgetRequest(
    Guid DepartmentId,
    int FiscalYear,
    int HeadcountCap,
    decimal AnnualCompensationBudget,
    string? Notes);

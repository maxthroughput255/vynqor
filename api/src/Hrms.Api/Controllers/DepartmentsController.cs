using Hrms.Api.Security;
using Hrms.Application.Abstractions.CQRS;
using Hrms.Application.Features.Departments;
using Hrms.Application.Features.Organization;
using Microsoft.AspNetCore.Mvc;

namespace Hrms.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public sealed class DepartmentsController(ISender sender) : ControllerBase
{
    [HttpGet]
    [RequirePermission("employees.view", "employees.manage", "departments.manage")]
    [ProducesResponseType(typeof(IReadOnlyList<DepartmentDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetAll(CancellationToken ct)
    {
        var departments = await sender.QueryAsync(new GetDepartmentsQuery(), ct);
        return Ok(departments);
    }

    [HttpPost]
    [RequirePermission("departments.manage")]
    [ProducesResponseType(typeof(object), StatusCodes.Status201Created)]
    public async Task<IActionResult> Create([FromBody] CreateDepartmentCommand command, CancellationToken ct)
    {
        var id = await sender.SendAsync(command, ct);
        return CreatedAtAction(nameof(GetAll), new { id }, new { id });
    }

    [HttpPut("{id:guid}")]
    [RequirePermission("departments.manage")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> Update(Guid id, [FromBody] UpdateDepartmentRequest body, CancellationToken ct)
    {
        await sender.SendAsync(new UpdateDepartmentCommand(id, body.Name, body.Code, body.Description), ct);
        return NoContent();
    }

    [HttpGet("legal-entities")]
    [RequirePermission("employees.view", "employees.manage", "departments.manage")]
    [ProducesResponseType(typeof(IReadOnlyList<LegalEntityDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetLegalEntities(CancellationToken ct)
        => Ok(await sender.QueryAsync(new GetLegalEntitiesQuery(), ct));

    [HttpPost("legal-entities")]
    [RequirePermission("departments.manage")]
    [ProducesResponseType(typeof(object), StatusCodes.Status201Created)]
    public async Task<IActionResult> CreateLegalEntity([FromBody] CreateLegalEntityRequest body, CancellationToken ct)
    {
        var id = await sender.SendAsync(
            new CreateLegalEntityCommand(
                body.Code,
                body.Name,
                body.Country,
                body.Currency,
                body.CostCenterCode,
                body.TaxRegistrationId ?? string.Empty),
            ct);
        return CreatedAtAction(nameof(GetLegalEntities), new { id }, new { id });
    }

    [HttpGet("contractors")]
    [RequirePermission("employees.view", "employees.manage", "departments.manage")]
    [ProducesResponseType(typeof(IReadOnlyList<ContingentContractorDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetContractors(CancellationToken ct)
        => Ok(await sender.QueryAsync(new GetContingentContractorsQuery(), ct));

    [HttpPost("contractors")]
    [RequirePermission("employees.manage", "departments.manage")]
    [ProducesResponseType(typeof(object), StatusCodes.Status201Created)]
    public async Task<IActionResult> CreateContractor([FromBody] CreateContractorRequest body, CancellationToken ct)
    {
        var id = await sender.SendAsync(
            new CreateContingentContractorCommand(
                body.ContractorCode,
                body.FullName,
                body.AgencyName,
                body.Email,
                body.SpecialtyRole,
                body.DepartmentId,
                body.HourlyOrDailyRate,
                body.RateUnit,
                body.StartDate,
                body.ContractEndDate),
            ct);
        return CreatedAtAction(nameof(GetContractors), new { id }, new { id });
    }

    [HttpPatch("contractors/{id:guid}")]
    [RequirePermission("employees.manage", "departments.manage")]
    [ProducesResponseType(typeof(object), StatusCodes.Status200OK)]
    public async Task<IActionResult> UpdateContractorStatus(Guid id, [FromBody] UpdateContractorStatusRequest body, CancellationToken ct)
    {
        var status = await sender.SendAsync(new UpdateContractorStatusCommand(id, body.Status ?? "Active", body.ExtendDays), ct);
        return Ok(new { id, status });
    }
}

public sealed record UpdateDepartmentRequest(string Name, string Code, string? Description);

public sealed record CreateLegalEntityRequest(
    string Code,
    string Name,
    string Country,
    string Currency,
    string CostCenterCode,
    string? TaxRegistrationId = null);

public sealed record CreateContractorRequest(
    string ContractorCode,
    string FullName,
    string AgencyName,
    string Email,
    string SpecialtyRole,
    Guid? DepartmentId,
    decimal HourlyOrDailyRate,
    string RateUnit,
    DateOnly StartDate,
    DateOnly ContractEndDate);

public sealed record UpdateContractorStatusRequest(string? Status = null, int ExtendDays = 0);

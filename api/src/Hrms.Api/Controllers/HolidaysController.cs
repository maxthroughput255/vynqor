using Hrms.Api.Security;
using Hrms.Application.Abstractions.CQRS;
using Hrms.Application.Features.Holidays;
using Microsoft.AspNetCore.Mvc;

namespace Hrms.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[RequirePermission]
public sealed class HolidaysController(ISender sender) : ControllerBase
{
    [HttpGet]
    [ProducesResponseType(typeof(IReadOnlyList<CompanyHolidayDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetAll(CancellationToken ct)
    {
        var holidays = await sender.QueryAsync(new GetCompanyHolidaysQuery(), ct);
        return Ok(holidays);
    }

    [HttpPost]
    [RequirePermission("departments.manage", "policy.manage")]
    [ProducesResponseType(typeof(object), StatusCodes.Status201Created)]
    public async Task<IActionResult> Create([FromBody] CreateCompanyHolidayCommand command, CancellationToken ct)
    {
        var id = await sender.SendAsync(command, ct);
        return CreatedAtAction(nameof(GetAll), new { id }, new { id });
    }

    [HttpDelete("{id:guid}")]
    [RequirePermission("departments.manage", "policy.manage")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> Delete(Guid id, CancellationToken ct)
    {
        await sender.SendAsync(new DeleteCompanyHolidayCommand(id), ct);
        return NoContent();
    }
}

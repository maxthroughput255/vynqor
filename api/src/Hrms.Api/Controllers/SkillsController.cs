using Hrms.Api.Security;
using Hrms.Application.Abstractions.CQRS;
using Hrms.Application.Features.Skills;
using Microsoft.AspNetCore.Mvc;

namespace Hrms.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[RequirePermission]
public sealed class SkillsController(ISender sender) : ControllerBase
{
    [HttpGet]
    [ProducesResponseType(typeof(IReadOnlyList<EmployeeSkillDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetSkills(
        [FromQuery] Guid? employeeId,
        [FromQuery] string? category,
        [FromQuery] string? search,
        CancellationToken ct)
    {
        var rows = await sender.QueryAsync(new GetEmployeeSkillsQuery(employeeId, category, search), ct);
        return Ok(rows);
    }

    [HttpGet("match")]
    [ProducesResponseType(typeof(IReadOnlyList<BenchSkillMatchDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> MatchBenchSkills(
        [FromQuery] string? requiredSkills,
        [FromQuery] int minProficiency = 1,
        [FromQuery] string? department = null,
        [FromQuery] bool onlyWithCapacity = false,
        CancellationToken ct = default)
    {
        var rows = await sender.QueryAsync(
            new GetBenchSkillMatchesQuery(requiredSkills, minProficiency, department, onlyWithCapacity),
            ct);
        return Ok(rows);
    }

    [HttpPut]
    [ProducesResponseType(typeof(object), StatusCodes.Status200OK)]
    public async Task<IActionResult> UpsertSkill([FromBody] UpsertSkillRequest body, CancellationToken ct)
    {
        var id = await sender.SendAsync(
            new UpsertEmployeeSkillCommand(
                body.EmployeeId,
                body.SkillName,
                body.Category,
                body.ProficiencyLevel,
                body.YearsExperience,
                body.CertificationName),
            ct);
        return Ok(new { id });
    }

    [HttpPatch("{id:guid}/verify")]
    [RequirePermission("projects.manage", "team.manage", "employees.manage")]
    [ProducesResponseType(typeof(object), StatusCodes.Status200OK)]
    public async Task<IActionResult> VerifySkill(Guid id, [FromBody] VerifySkillRequest body, CancellationToken ct)
    {
        var verified = await sender.SendAsync(
            new VerifyEmployeeSkillCommand(id, body.IsVerified, body.VerifiedBy),
            ct);
        return Ok(new { id, isVerified = verified });
    }

    [HttpDelete("{id:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> DeleteSkill(Guid id, CancellationToken ct)
    {
        await sender.SendAsync(new DeleteEmployeeSkillCommand(id), ct);
        return NoContent();
    }
}

public sealed record UpsertSkillRequest(
    Guid EmployeeId,
    string SkillName,
    string Category,
    int ProficiencyLevel,
    decimal YearsExperience,
    string? CertificationName);

public sealed record VerifySkillRequest(bool IsVerified, string? VerifiedBy);

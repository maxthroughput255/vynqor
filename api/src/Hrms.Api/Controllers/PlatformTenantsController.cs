using Hrms.Api.Security;
using Hrms.Application.Abstractions.CQRS;
using Hrms.Application.Features.Platform;
using Hrms.Application.Features.Security;
using Microsoft.AspNetCore.Mvc;

namespace Hrms.Api.Controllers;

[ApiController]
[Route("api/platform/tenants")]
[RequirePermission("platform.tenants.manage")]
public sealed class PlatformTenantsController(ISender sender) : ControllerBase
{
    [HttpGet]
    [ProducesResponseType(typeof(IReadOnlyList<PlatformTenantDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetTenants(CancellationToken ct)
        => Ok(await sender.QueryAsync(new GetPlatformTenantsQuery(), ct));

    [HttpPost]
    [ProducesResponseType(typeof(object), StatusCodes.Status201Created)]
    public async Task<IActionResult> ProvisionTenant([FromBody] ProvisionTenantRequest body, CancellationToken ct)
    {
        var id = await sender.SendAsync(
            new ProvisionTenantCommand(
                body.Name,
                body.Slug,
                body.PrimaryDomain,
                body.PlanTier,
                body.MaxEmployees,
                body.EnabledModules ?? ["Core HR", "Payroll", "Recruitment", "Performance", "Attendance", "Leaves"],
                body.AdminFullName,
                body.AdminUsername,
                body.AdminEmail,
                body.AdminPassword),
            ct);
        return CreatedAtAction(nameof(GetTenants), new { id }, new { id });
    }

    [HttpPatch("{id:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> UpdateTenant(Guid id, [FromBody] UpdateTenantRequest body, CancellationToken ct)
    {
        await sender.SendAsync(
            new UpdateTenantCommand(id, body.PlanTier, body.MaxEmployees, body.Status, body.EnabledModules),
            ct);
        return NoContent();
    }

    [HttpPost("{id:guid}/impersonate")]
    [ProducesResponseType(typeof(LoginResultDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> Impersonate(Guid id, CancellationToken ct)
    {
        var currentUser = await RequirePermissionAttribute.ResolveAuthenticatedUserAsync(HttpContext);
        var result = await sender.SendAsync(new ImpersonateTenantCommand(id, currentUser.DisplayName), ct);
        return Ok(result);
    }
}

public sealed record ProvisionTenantRequest(
    string Name,
    string Slug,
    string? PrimaryDomain,
    string PlanTier,
    int MaxEmployees,
    IReadOnlyList<string>? EnabledModules,
    string AdminFullName,
    string AdminUsername,
    string AdminEmail,
    string AdminPassword);

public sealed record UpdateTenantRequest(
    string? PlanTier = null,
    int? MaxEmployees = null,
    string? Status = null,
    IReadOnlyList<string>? EnabledModules = null);

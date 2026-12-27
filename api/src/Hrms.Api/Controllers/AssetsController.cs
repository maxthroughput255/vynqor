using Hrms.Api.Security;
using Hrms.Application.Abstractions.CQRS;
using Hrms.Application.Features.Assets;
using Hrms.Domain.Enums;
using Microsoft.AspNetCore.Mvc;

namespace Hrms.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[RequirePermission]
public sealed class AssetsController(ISender sender) : ControllerBase
{
    [HttpGet]
    [ProducesResponseType(typeof(IReadOnlyList<CompanyAssetDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetAll([FromQuery] Guid? employeeId = null, CancellationToken ct = default)
    {
        var currentUser = await RequirePermissionAttribute.ResolveAuthenticatedUserAsync(HttpContext);
        var canManageAll = currentUser.Permissions.Contains("assets.manage", StringComparer.OrdinalIgnoreCase)
            || currentUser.Permissions.Contains("employees.manage", StringComparer.OrdinalIgnoreCase);

        if (!canManageAll)
        {
            if (!currentUser.EmployeeId.HasValue) return Ok(Array.Empty<CompanyAssetDto>());
            employeeId = currentUser.EmployeeId.Value;
        }

        var rows = await sender.QueryAsync(new GetAssetsQuery(employeeId), ct);
        return Ok(rows);
    }

    [HttpPost]
    [RequirePermission("assets.manage", "employees.manage")]
    [ProducesResponseType(typeof(object), StatusCodes.Status201Created)]
    public async Task<IActionResult> Create([FromBody] CreateAssetRequest body, CancellationToken ct)
    {
        var id = await sender.SendAsync(
            new CreateAssetCommand(
                body.AssetTag,
                body.Name,
                body.Category,
                body.SerialNumber,
                body.PurchaseDate,
                body.WarrantyExpiryDate,
                body.Notes),
            ct);
        return CreatedAtAction(nameof(GetAll), new { id }, new { id });
    }

    [HttpPost("{id:guid}/assign")]
    [RequirePermission("assets.manage", "employees.manage")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> Assign(Guid id, [FromBody] AssignAssetRequest body, CancellationToken ct)
    {
        var currentUser = await RequirePermissionAttribute.ResolveAuthenticatedUserAsync(HttpContext);
        await sender.SendAsync(
            new AssignAssetCommand(id, body.EmployeeId, currentUser.DisplayName, currentUser.RoleName),
            ct);
        return NoContent();
    }

    [HttpPost("{id:guid}/return")]
    [RequirePermission("assets.manage", "employees.manage")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> Return(Guid id, [FromBody] ReturnAssetRequest? body, CancellationToken ct)
    {
        var currentUser = await RequirePermissionAttribute.ResolveAuthenticatedUserAsync(HttpContext);
        await sender.SendAsync(
            new ReturnAssetCommand(id, body?.NeedsMaintenance ?? false, currentUser.DisplayName, currentUser.RoleName),
            ct);
        return NoContent();
    }

    [HttpPut("{id:guid}/status")]
    [RequirePermission("assets.manage", "employees.manage")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> UpdateStatus(Guid id, [FromBody] UpdateAssetStatusRequest body, CancellationToken ct)
    {
        if (!Enum.TryParse<AssetStatus>(body.Status, true, out var parsed))
        {
            return BadRequest(new { detail = "Status must be Available, Assigned, Maintenance, or Retired." });
        }

        await sender.SendAsync(new UpdateAssetStatusCommand(id, parsed, body.Notes), ct);
        return NoContent();
    }
}

public sealed record CreateAssetRequest(
    string AssetTag,
    string Name,
    string Category,
    string SerialNumber,
    DateOnly PurchaseDate,
    DateOnly? WarrantyExpiryDate,
    string? Notes);

public sealed record AssignAssetRequest(Guid EmployeeId);

public sealed record ReturnAssetRequest(bool NeedsMaintenance = false);

public sealed record UpdateAssetStatusRequest(string Status, string? Notes);

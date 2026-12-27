using Hrms.Api.Security;
using Hrms.Application.Abstractions.CQRS;
using Hrms.Application.Features.Security;
using Microsoft.AspNetCore.Mvc;

namespace Hrms.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public sealed class RolesController(ISender sender) : ControllerBase
{
    [HttpGet]
    [RequirePermission("roles.manage", "users.manage")]
    [ProducesResponseType(typeof(IReadOnlyList<RoleDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetAll(CancellationToken ct)
    {
        var roles = await sender.QueryAsync(new GetRolesQuery(), ct);
        return Ok(roles);
    }

    [HttpGet("permissions")]
    [RequirePermission("roles.manage")]
    [ProducesResponseType(typeof(IReadOnlyList<PermissionDefinitionDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetPermissions(CancellationToken ct)
    {
        var permissions = await sender.QueryAsync(new GetPermissionsQuery(), ct);
        return Ok(permissions);
    }

    [HttpPost]
    [RequirePermission("roles.manage")]
    [ProducesResponseType(typeof(object), StatusCodes.Status201Created)]
    public async Task<IActionResult> Create([FromBody] CreateRoleCommand command, CancellationToken ct)
    {
        var id = await sender.SendAsync(command, ct);
        await this.RecordAuditAsync(
            sender,
            "Security",
            "RoleCreated",
            "AppRole",
            id.ToString(),
            $"{command.Name} ({command.Code})",
            $"Created role '{command.Name}' ({command.Code}) with {command.Permissions.Count} permission(s).",
            "Warning",
            afterState: new { command.Name, command.Code, command.Permissions },
            ct: ct);
        return CreatedAtAction(nameof(GetAll), new { id }, new { id });
    }

    [HttpPut("{id:guid}")]
    [RequirePermission("roles.manage")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> Update(Guid id, [FromBody] UpdateRoleRequest body, CancellationToken ct)
    {
        await sender.SendAsync(new UpdateRoleCommand(id, body.Name, body.Description, body.Permissions), ct);
        await this.RecordAuditAsync(
            sender,
            "Security",
            "RolePermissionsUpdated",
            "AppRole",
            id.ToString(),
            body.Name,
            $"Updated role '{body.Name}' permissions ({body.Permissions.Count} granted).",
            "Critical",
            afterState: new { body.Name, body.Permissions },
            ct: ct);
        return NoContent();
    }

    [HttpDelete("{id:guid}")]
    [RequirePermission("roles.manage")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> Delete(Guid id, CancellationToken ct)
    {
        await sender.SendAsync(new DeleteRoleCommand(id), ct);
        await this.RecordAuditAsync(
            sender,
            "Security",
            "RoleDeleted",
            "AppRole",
            id.ToString(),
            null,
            $"Deleted custom role '{id}'.",
            "Critical",
            ct: ct);
        return NoContent();
    }
}

public sealed record UpdateRoleRequest(
    string Name,
    string? Description,
    IReadOnlyList<string> Permissions);

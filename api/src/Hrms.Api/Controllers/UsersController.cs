using Hrms.Api.Security;
using Hrms.Application.Abstractions.CQRS;
using Hrms.Application.Features.Security;
using Microsoft.AspNetCore.Mvc;

namespace Hrms.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[RequirePermission("users.manage")]
public sealed class UsersController(ISender sender) : ControllerBase
{
    [HttpGet]
    [ProducesResponseType(typeof(IReadOnlyList<UserAccountDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetAll(CancellationToken ct)
    {
        var users = await sender.QueryAsync(new GetUsersQuery(), ct);
        return Ok(users);
    }

    [HttpPost]
    [ProducesResponseType(typeof(object), StatusCodes.Status201Created)]
    public async Task<IActionResult> Create([FromBody] CreateUserCommand command, CancellationToken ct)
    {
        var id = await sender.SendAsync(command, ct);
        await this.RecordAuditAsync(
            sender,
            "Security",
            "UserAccountCreated",
            "UserAccount",
            id.ToString(),
            command.Username,
            $"Created user account '{command.Username}' ({command.DisplayName}).",
            afterState: new { command.Username, command.Email, command.RoleId, command.EmployeeId },
            ct: ct);
        return CreatedAtAction(nameof(GetAll), new { id }, new { id });
    }

    [HttpPut("{id:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> Update(Guid id, [FromBody] UpdateUserRequest body, CancellationToken ct)
    {
        await sender.SendAsync(
            new UpdateUserCommand(id, body.Email, body.DisplayName, body.RoleId, body.EmployeeId, body.IsActive, body.NewPassword),
            ct);
        await this.RecordAuditAsync(
            sender,
            "Security",
            "UserAccountUpdated",
            "UserAccount",
            id.ToString(),
            body.DisplayName,
            $"Updated user '{body.DisplayName}' (Active={body.IsActive}{(string.IsNullOrWhiteSpace(body.NewPassword) ? "" : ", password reset")}).",
            !body.IsActive || !string.IsNullOrWhiteSpace(body.NewPassword) ? "Warning" : "Info",
            ct: ct);
        return NoContent();
    }

    [HttpPost("{id:guid}/toggle-status")]
    [ProducesResponseType(typeof(object), StatusCodes.Status200OK)]
    public async Task<IActionResult> ToggleStatus(Guid id, CancellationToken ct)
    {
        var isActive = await sender.SendAsync(new ToggleUserStatusCommand(id), ct);
        await this.RecordAuditAsync(
            sender,
            "Security",
            isActive ? "UserActivated" : "UserSuspended",
            "UserAccount",
            id.ToString(),
            null,
            isActive ? $"Activated user account '{id}'." : $"Suspended user account '{id}'.",
            isActive ? "Info" : "Critical",
            ct: ct);
        return Ok(new { isActive });
    }

    [HttpDelete("{id:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> Delete(Guid id, CancellationToken ct)
    {
        await sender.SendAsync(new DeleteUserCommand(id), ct);
        await this.RecordAuditAsync(
            sender,
            "Security",
            "UserAccountDeleted",
            "UserAccount",
            id.ToString(),
            null,
            $"Deleted user account '{id}'.",
            "Critical",
            ct: ct);
        return NoContent();
    }
}

public sealed record UpdateUserRequest(
    string Email,
    string DisplayName,
    Guid RoleId,
    Guid? EmployeeId,
    bool IsActive,
    string? NewPassword = null);

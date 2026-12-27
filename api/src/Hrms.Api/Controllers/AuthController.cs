using Hrms.Api.Security;
using Hrms.Application.Abstractions.CQRS;
using Hrms.Application.Abstractions.Security;
using Hrms.Application.Common;
using Hrms.Application.Features.Employees.Queries;
using Hrms.Application.Features.Security;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace Hrms.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public sealed class AuthController(
    ISender sender,
    IAuthTokenService tokenService) : ControllerBase
{
    [HttpPost("login")]
    [EnableRateLimiting("login")]
    [ProducesResponseType(typeof(LoginResultDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status429TooManyRequests)]
    public async Task<IActionResult> Login([FromBody] LoginRequest body, CancellationToken ct)
    {
        var userAgent = Request.Headers.UserAgent.ToString();
        var ipAddress = HttpContext.Connection.RemoteIpAddress?.ToString() ?? "127.0.0.1";
        var deviceLabel = string.IsNullOrWhiteSpace(body.DeviceLabel)
            ? (string.IsNullOrWhiteSpace(userAgent) ? "Web Browser" : userAgent[..Math.Min(120, userAgent.Length)])
            : body.DeviceLabel;

        var result = await sender.SendAsync(
            new LoginCommand(
                body.Identifier,
                body.Password,
                body.RememberMe,
                body.TwoFactorCode,
                deviceLabel,
                ipAddress,
                body.WorkspaceSlug),
            ct);
        return Ok(result);
    }

    [HttpPost("discover-tenant")]
    [ProducesResponseType(typeof(TenantDiscoveryDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> DiscoverTenant([FromBody] DiscoverTenantRequest body, CancellationToken ct)
    {
        var dto = await sender.QueryAsync(new DiscoverTenantQuery(body.Input), ct);
        return dto is null ? NotFound(new { detail = "No matching organization workspace found." }) : Ok(dto);
    }

    [HttpGet("me")]
    [ProducesResponseType(typeof(AuthUserDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<IActionResult> Me(CancellationToken ct)
    {
        var user = await RequirePermissionAttribute.ResolveAuthenticatedUserAsync(HttpContext);
        return Ok(user);
    }

    [HttpPost("logout")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> Logout(CancellationToken ct)
    {
        var authHeader = Request.Headers.Authorization.ToString();
        if (authHeader.StartsWith("Bearer ", StringComparison.OrdinalIgnoreCase))
        {
            var token = authHeader["Bearer ".Length..].Trim();
            var claims = tokenService.ValidateToken(token);
            if (claims?.SessionId is Guid sid)
            {
                try
                {
                    await sender.SendAsync(new RevokeSessionCommand(claims.UserId, sid), ct);
                }
                catch
                {
                    // Ignore missing/already revoked session during sign out
                }
            }
        }
        return NoContent();
    }

    [HttpPost("change-password")]
    [RequirePermission]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> ChangePassword([FromBody] ChangePasswordRequest body, CancellationToken ct)
    {
        var currentUser = await RequirePermissionAttribute.ResolveAuthenticatedUserAsync(HttpContext);
        await sender.SendAsync(new ChangePasswordCommand(currentUser.Id, body.CurrentPassword, body.NewPassword), ct);
        return NoContent();
    }

    [HttpPost("2fa/setup")]
    [RequirePermission]
    [ProducesResponseType(typeof(TwoFactorSetupDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> BeginTwoFactorSetup(CancellationToken ct)
    {
        var currentUser = await RequirePermissionAttribute.ResolveAuthenticatedUserAsync(HttpContext);
        var dto = await sender.SendAsync(new BeginTwoFactorSetupCommand(currentUser.Id), ct);
        return Ok(dto);
    }

    [HttpPost("2fa/verify")]
    [RequirePermission]
    [ProducesResponseType(typeof(object), StatusCodes.Status200OK)]
    public async Task<IActionResult> VerifyTwoFactorSetup([FromBody] VerifyTwoFactorRequest body, CancellationToken ct)
    {
        var currentUser = await RequirePermissionAttribute.ResolveAuthenticatedUserAsync(HttpContext);
        var recoveryCodes = await sender.SendAsync(new VerifyTwoFactorSetupCommand(currentUser.Id, body.Code), ct);
        return Ok(new { recoveryCodes });
    }

    [HttpPost("2fa/disable")]
    [RequirePermission]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> DisableTwoFactor([FromBody] DisableTwoFactorRequest body, CancellationToken ct)
    {
        var currentUser = await RequirePermissionAttribute.ResolveAuthenticatedUserAsync(HttpContext);
        await sender.SendAsync(new DisableTwoFactorCommand(currentUser.Id, body.Password), ct);
        return NoContent();
    }

    [HttpGet("sessions")]
    [RequirePermission]
    [ProducesResponseType(typeof(IReadOnlyList<UserSessionDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetSessions(CancellationToken ct)
    {
        var currentUser = await RequirePermissionAttribute.ResolveAuthenticatedUserAsync(HttpContext);
        var rows = await sender.QueryAsync(new GetUserSessionsQuery(currentUser.Id), ct);
        return Ok(rows);
    }

    [HttpPost("sessions/{id:guid}/revoke")]
    [RequirePermission]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> RevokeSession(Guid id, CancellationToken ct)
    {
        var currentUser = await RequirePermissionAttribute.ResolveAuthenticatedUserAsync(HttpContext);
        await sender.SendAsync(new RevokeSessionCommand(currentUser.Id, id), ct);
        return NoContent();
    }

    [HttpPost("sessions/revoke-all")]
    [RequirePermission]
    [ProducesResponseType(typeof(object), StatusCodes.Status200OK)]
    public async Task<IActionResult> RevokeAllSessions(CancellationToken ct)
    {
        var currentUser = await RequirePermissionAttribute.ResolveAuthenticatedUserAsync(HttpContext);
        var revokedCount = await sender.SendAsync(new RevokeAllSessionsCommand(currentUser.Id), ct);
        return Ok(new { revokedCount });
    }

    [HttpGet("team-scope")]
    [RequirePermission]
    [ProducesResponseType(typeof(object), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetTeamScope(CancellationToken ct)
    {
        var currentUser = await RequirePermissionAttribute.ResolveAuthenticatedUserAsync(HttpContext);
        if (!currentUser.EmployeeId.HasValue)
        {
            return Ok(new { teamEmployeeIds = Array.Empty<Guid>() });
        }

        var teamIds = await sender.QueryAsync(new GetSubordinateEmployeeIdsQuery(currentUser.EmployeeId.Value), ct);
        return Ok(new { teamEmployeeIds = teamIds });
    }
}

public sealed record LoginRequest(
    string Identifier,
    string Password,
    bool RememberMe = false,
    string? TwoFactorCode = null,
    string? DeviceLabel = null,
    string? WorkspaceSlug = null);

public sealed record DiscoverTenantRequest(string Input);

public sealed record ChangePasswordRequest(
    string CurrentPassword,
    string NewPassword);

public sealed record VerifyTwoFactorRequest(string Code);

public sealed record DisableTwoFactorRequest(string Password);

using Hrms.Application.Abstractions.CQRS;
using Hrms.Application.Abstractions.Security;
using Hrms.Application.Common;
using Hrms.Application.Features.Security;
using Hrms.Domain.Common;
using Microsoft.AspNetCore.Mvc.Filters;

namespace Hrms.Api.Security;

[AttributeUsage(AttributeTargets.Class | AttributeTargets.Method, AllowMultiple = true)]
public sealed class RequirePermissionAttribute(params string[] permissions)
    : Attribute, IAsyncActionFilter
{
    public const string CurrentUserItemKey = "__HrmsCurrentUser";

    public string[] Permissions { get; } = permissions;

    public string? AllowSelfRouteParam { get; init; }

    public async Task OnActionExecutionAsync(ActionExecutingContext context, ActionExecutionDelegate next)
    {
        var user = await ResolveAuthenticatedUserAsync(context.HttpContext);
        context.HttpContext.Items[CurrentUserItemKey] = user;

        var isSelfAllowed = false;
        if (!string.IsNullOrWhiteSpace(AllowSelfRouteParam) &&
            user.EmployeeId.HasValue &&
            context.ActionArguments.TryGetValue(AllowSelfRouteParam, out var argVal) &&
            argVal is Guid routeEmpId &&
            routeEmpId == user.EmployeeId.Value)
        {
            isSelfAllowed = true;
        }

        if (!isSelfAllowed && Permissions.Length > 0)
        {
            var hasAny = Permissions.Any(req =>
                user.Permissions.Contains(req, StringComparer.OrdinalIgnoreCase));
            if (!hasAny)
            {
                throw new ForbiddenException(
                    $"Your role '{user.RoleName}' does not have permission to perform this action.");
            }
        }

        await next();
    }

    public static async Task<AuthUserDto> ResolveAuthenticatedUserAsync(HttpContext httpContext)
    {
        if (httpContext.Items.TryGetValue(CurrentUserItemKey, out var cached) && cached is AuthUserDto existing)
        {
            return existing;
        }

        var authHeader = httpContext.Request.Headers.Authorization.ToString();
        if (!authHeader.StartsWith("Bearer ", StringComparison.OrdinalIgnoreCase))
        {
            throw new AuthenticationFailedException("Authentication token is required.");
        }

        var token = authHeader["Bearer ".Length..].Trim();
        var tokenService = httpContext.RequestServices.GetRequiredService<IAuthTokenService>();
        var claims = tokenService.ValidateToken(token)
            ?? throw new AuthenticationFailedException("Your session has expired. Please sign in again.");

        // Authoritatively bind TenantContext from the cryptographically verified token BEFORE querying the DB
        var tenantContext = httpContext.RequestServices.GetService<ITenantContext>();
        if (tenantContext is not null)
        {
            if (claims.IsPlatformAdmin)
            {
                tenantContext.SetPlatformAdmin();
            }
            else if (claims.TenantId is Guid tid)
            {
                tenantContext.SetTenant(tid, claims.TenantSlug ?? TenantConstants.DefaultTenantSlug);
            }
        }

        var sender = httpContext.RequestServices.GetRequiredService<ISender>();
        var user = await sender.QueryAsync(new GetCurrentUserQuery(claims.UserId), httpContext.RequestAborted);
        if (user is null || !user.IsActive || user.SessionVersion != claims.SessionVersion)
        {
            throw new AuthenticationFailedException("User session is no longer active.");
        }

        if (!user.IsPlatformAdmin && !string.Equals(user.TenantStatus, "Active", StringComparison.OrdinalIgnoreCase))
        {
            throw new AuthenticationFailedException(
                $"Workspace '{user.TenantName}' is suspended. Contact SaaS Platform Support.");
        }

        if (claims.TenantId.HasValue && claims.TenantId.Value != user.TenantId)
        {
            throw new AuthenticationFailedException("Token tenant scope mismatch.");
        }

        if (claims.SessionId.HasValue)
        {
            var sessionValid = await sender.QueryAsync(
                new ValidateSessionQuery(claims.UserId, claims.SessionId.Value),
                httpContext.RequestAborted);
            if (!sessionValid)
            {
                throw new AuthenticationFailedException("Your session has been revoked. Please sign in again.");
            }
        }

        httpContext.Items[CurrentUserItemKey] = user;
        return user;
    }
}

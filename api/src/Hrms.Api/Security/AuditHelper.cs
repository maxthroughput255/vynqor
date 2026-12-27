using Hrms.Application.Abstractions.CQRS;
using Hrms.Application.Features.Audit;
using Microsoft.AspNetCore.Mvc;

namespace Hrms.Api.Security;

internal static class ControllerAuditExtensions
{
    public static async Task RecordAuditAsync(
        this ControllerBase controller,
        ISender sender,
        string category,
        string action,
        string targetType,
        string? targetId,
        string? targetLabel,
        string summary,
        string severity = "Info",
        object? beforeState = null,
        object? afterState = null,
        CancellationToken ct = default)
    {
        var actor = await RequirePermissionAttribute.ResolveAuthenticatedUserAsync(controller.HttpContext);
        await sender.SendAsync(
            new RecordAuditLogCommand(
                actor.Id,
                actor.DisplayName,
                actor.RoleName,
                category,
                action,
                targetType,
                targetId,
                targetLabel,
                summary,
                severity,
                beforeState,
                afterState),
            ct);
    }
}

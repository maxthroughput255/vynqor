using Hrms.Application.Abstractions.Realtime;
using Hrms.Application.Abstractions.Security;
using Microsoft.AspNetCore.SignalR;

namespace Hrms.Api.Hubs;

public sealed class HrmsNotificationsHub(IAuthTokenService tokenService) : Hub
{
    public override async Task OnConnectedAsync()
    {
        var token = Context.GetHttpContext()?.Request.Query["access_token"].FirstOrDefault();
        var claims = !string.IsNullOrWhiteSpace(token) ? tokenService.ValidateToken(token) : null;
        if (claims?.TenantId is Guid tid)
        {
            await Groups.AddToGroupAsync(Context.ConnectionId, $"tenant:{tid}");
        }
        await base.OnConnectedAsync();
    }
}

public sealed class SignalRRealtimeNotifier(
    IHubContext<HrmsNotificationsHub> hubContext,
    IHttpContextAccessor httpContextAccessor) : IRealtimeNotifier
{
    public Task PublishWorkspaceEventAsync(
        string topic,
        string title,
        string message,
        CancellationToken cancellationToken = default)
    {
        var tenantContext = httpContextAccessor.HttpContext?.RequestServices.GetService<ITenantContext>();
        var targetGroup = tenantContext is not null && !tenantContext.IsPlatformAdmin
            ? hubContext.Clients.Group($"tenant:{tenantContext.CurrentTenantId}")
            : hubContext.Clients.All;

        return targetGroup.SendAsync(
            "WorkspaceEvent",
            new { topic, title, message, timestampUtc = DateTime.UtcNow },
            cancellationToken);
    }
}

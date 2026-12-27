namespace Hrms.Application.Abstractions.Realtime;

public interface IRealtimeNotifier
{
    Task PublishWorkspaceEventAsync(string topic, string title, string message, CancellationToken cancellationToken = default);
}

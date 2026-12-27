import { useEffect } from 'react';
import { HubConnectionBuilder, HubConnectionState, LogLevel } from '@microsoft/signalr';
import { useAppDispatch } from '../store/hooks';
import { hrmsApi } from '../store/hrmsApi';
import { showToast } from '../store/uiSlice';

interface WorkspaceEventPayload {
  topic: string;
  title: string;
  message: string;
}

export function useRealtimeNotifications(enabled: boolean) {
  const dispatch = useAppDispatch();

  useEffect(() => {
    if (!enabled || typeof window === 'undefined') return undefined;

    const connection = new HubConnectionBuilder()
      .withUrl('/hubs/notifications')
      .withAutomaticReconnect()
      .configureLogging(LogLevel.Warning)
      .build();

    connection.on('WorkspaceEvent', (payload: WorkspaceEventPayload) => {
      const tags: Array<'Notifications' | 'Helpdesk' | 'LeaveRequests' | 'Expenses' | 'Shifts'> = [
        'Notifications',
      ];
      if (payload.topic === 'helpdesk' || payload.topic === 'announcements') {
        tags.push('Helpdesk');
      } else if (payload.topic === 'leaves') {
        tags.push('LeaveRequests');
      } else if (payload.topic === 'expenses') {
        tags.push('Expenses');
      } else if (payload.topic === 'shifts') {
        tags.push('Shifts');
      }

      dispatch(hrmsApi.util.invalidateTags(tags));
      dispatch(
        showToast({
          title: payload.title,
          body: payload.message,
          tone: 'primary',
        })
      );
    });

    void connection.start().catch(() => {
      // Realtime hub falls back silently when proxy/hub is offline
    });

    return () => {
      if (connection.state !== HubConnectionState.Disconnected) {
        void connection.stop().catch(() => {});
      }
    };
  }, [enabled, dispatch]);
}

import React, { useMemo, useState } from 'react';
import type { ThemeTone } from '../../tokens/tokens';
import { Badge } from '../Badge/Badge';
import { Button } from '../Button/Button';
import { Drawer } from '../Drawer/Drawer';
import { EmptyState } from '../Feedback/EmptyAndSkeleton';

export interface NotificationFeedItem {
  id: string;
  title: string;
  message: string;
  category: string;
  severity: 'Info' | 'Warning' | 'Critical' | string;
  targetSection?: string | null;
  targetEntityId?: string | null;
  isRead: boolean;
  createdAtUtc: string;
}

export interface NotificationCenterDrawerProps {
  open: boolean;
  onClose: () => void;
  items: NotificationFeedItem[];
  unreadCount: number;
  loading?: boolean;
  scanning?: boolean;
  canRunComplianceSweep?: boolean;
  onRunComplianceSweep?: () => void;
  onMarkRead?: (id: string) => void;
  onMarkAllRead?: () => void;
  onDismiss?: (id: string) => void;
  onNavigateTarget?: (item: NotificationFeedItem) => void;
}

function getSeverityTone(severity: string): ThemeTone {
  if (severity === 'Critical') return 'danger';
  if (severity === 'Warning') return 'info';
  return 'primary';
}

function formatTimeAgo(isoUtc: string): string {
  const dt = new Date(isoUtc);
  if (Number.isNaN(dt.getTime())) return '';
  const diffMin = Math.floor((Date.now() - dt.getTime()) / 60000);
  if (diffMin < 1) return 'Just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  return `${diffDay}d ago`;
}

export const NotificationCenterDrawer: React.FC<NotificationCenterDrawerProps> = ({
  open,
  onClose,
  items,
  unreadCount,
  loading = false,
  scanning = false,
  canRunComplianceSweep = false,
  onRunComplianceSweep,
  onMarkRead,
  onMarkAllRead,
  onDismiss,
  onNavigateTarget,
}) => {
  const [filter, setFilter] = useState<'all' | 'unread' | 'Compliance' | 'Leave' | 'Documents'>('all');

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      if (filter === 'unread') return !item.isRead;
      if (filter === 'Compliance' || filter === 'Leave' || filter === 'Documents') {
        return item.category === filter;
      }
      return true;
    });
  }, [items, filter]);

  return (
    <Drawer
      open={open}
      onClose={onClose}
      placement="end"
      width="440px"
      title="Notifications & Compliance"
      subtitle={
        unreadCount > 0
          ? `${unreadCount} unread alert${unreadCount === 1 ? '' : 's'} requiring attention`
          : 'All workspace notifications caught up'
      }
      footer={
        <div className="d-flex flex-wrap align-items-center justify-content-between w-100 gap-2">
          {canRunComplianceSweep && onRunComplianceSweep ? (
            <Button
              size="sm"
              variant="outline"
              tone="primary"
              loading={scanning}
              onClick={onRunComplianceSweep}
            >
              Run Compliance Scan
            </Button>
          ) : (
            <span />
          )}
          <Button size="sm" variant="subtle" tone="secondary" onClick={onClose}>
            Close
          </Button>
        </div>
      }
    >
      <div className="d-flex flex-column gap-3">
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
          <div className="d-flex flex-wrap gap-1">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'unread', label: `Unread (${unreadCount})` },
                { id: 'Compliance', label: 'Compliance' },
                { id: 'Documents', label: 'Documents' },
                { id: 'Leave', label: 'Leave' },
              ] as const
            ).map((tab) => (
              <Button
                key={tab.id}
                size="xs"
                variant={filter === tab.id ? 'solid' : 'outline'}
                tone={filter === tab.id ? 'primary' : 'secondary'}
                onClick={() => setFilter(tab.id)}
              >
                {tab.label}
              </Button>
            ))}
          </div>

          {unreadCount > 0 && onMarkAllRead && (
            <Button size="xs" variant="subtle" tone="secondary" onClick={onMarkAllRead}>
              Mark all read
            </Button>
          )}
        </div>

        {loading && items.length === 0 ? (
          <div className="py-5 text-center small" style={{ color: 'var(--fg-3)' }}>
            Loading notifications...
          </div>
        ) : filteredItems.length === 0 ? (
          <EmptyState
            title={filter === 'unread' ? 'No unread alerts' : 'No notifications'}
            description="Compliance expiration warnings, leave approvals, and payroll updates will appear here."
          />
        ) : (
          <div className="d-flex flex-column gap-2">
            {filteredItems.map((item) => {
              const tone = getSeverityTone(item.severity);
              return (
                <div
                  key={item.id}
                  className="p-3 rounded-2 d-flex flex-column gap-2"
                  style={{
                    backgroundColor: item.isRead ? 'var(--bg-1)' : 'var(--bg-2)',
                    border: `1px solid ${
                      !item.isRead && item.severity === 'Critical'
                        ? 'var(--danger-border)'
                        : !item.isRead
                          ? 'var(--primary-border)'
                          : 'var(--border-color)'
                    }`,
                    opacity: item.isRead ? 0.82 : 1,
                  }}
                >
                  <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
                    <div className="d-flex align-items-center gap-2 flex-wrap">
                      <Badge variant="subtle" tone={tone} pill dot={!item.isRead}>
                        {item.category}
                      </Badge>
                      {!item.isRead && (
                        <Badge variant="subtle" tone="primary" pill>
                          New
                        </Badge>
                      )}
                    </div>
                    <span className="small" style={{ color: 'var(--fg-3)' }}>
                      {formatTimeAgo(item.createdAtUtc)}
                    </span>
                  </div>

                  <div>
                    <div className="fw-semibold small" style={{ color: 'var(--fg-1)' }}>
                      {item.title}
                    </div>
                    <div className="small mt-1" style={{ color: 'var(--fg-2)' }}>
                      {item.message}
                    </div>
                  </div>

                  <div className="d-flex flex-wrap align-items-center justify-content-end gap-2">
                    {item.targetSection && onNavigateTarget && (
                      <Button
                        size="xs"
                        variant="outline"
                        tone="primary"
                        onClick={() => onNavigateTarget(item)}
                      >
                        Open
                      </Button>
                    )}
                    {!item.isRead && onMarkRead && (
                      <Button
                        size="xs"
                        variant="subtle"
                        tone="secondary"
                        onClick={() => onMarkRead(item.id)}
                      >
                        Mark read
                      </Button>
                    )}
                    {onDismiss && (
                      <Button
                        size="xs"
                        variant="subtle"
                        tone="danger"
                        onClick={() => onDismiss(item.id)}
                      >
                        Dismiss
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </Drawer>
  );
};

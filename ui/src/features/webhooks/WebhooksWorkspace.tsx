import { useMemo, useState } from 'react';
import { CheckCircle2, Play, Plus, Trash2, Webhook, XCircle } from 'lucide-react';
import {
  Alert,
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  Modal,
  SelectField,
  StatCard,
  Switch,
  Tabs,
  TextField,
} from '@oceanslate/ui';
import {
  getApiErrorMessage,
  useCreateWebhookSubscriptionMutation,
  useDeleteWebhookSubscriptionMutation,
  useGetWebhookDeliveriesQuery,
  useGetWebhookSubscriptionsQuery,
  useSendTestWebhookMutation,
  useToggleWebhookSubscriptionMutation,
  type WebhookDeliveryLogDto,
  type WebhookSubscriptionDto,
} from '../../store/hrmsApi';
import { useAppDispatch } from '../../store/hooks';
import { showToast } from '../../store/uiSlice';

const EVENT_OPTIONS = [
  { value: '*', label: 'All Workspace Events (*)' },
  { value: 'employee.onboarded', label: 'Employee Onboarded (employee.onboarded)' },
  { value: 'employee.offboarded', label: 'Employee Offboarded (employee.offboarded)' },
  { value: 'payroll.disbursed', label: 'Payroll Disbursed (payroll.disbursed)' },
  { value: 'leave.approved', label: 'Leave Approved (leave.approved)' },
  { value: 'expense.approved', label: 'Expense Approved (expense.approved)' },
  { value: 'webhook.ping', label: 'Health Ping Only (webhook.ping)' },
];

export function WebhooksWorkspace() {
  const dispatch = useAppDispatch();
  const [createOpen, setCreateOpen] = useState(false);
  const [newSecretReveal, setNewSecretReveal] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<WebhookSubscriptionDto | null>(null);
  const [inspectedDelivery, setInspectedDelivery] = useState<WebhookDeliveryLogDto | null>(null);
  const [form, setForm] = useState({
    name: '',
    targetUrl: '',
    eventType: 'payroll.disbursed',
    secretKey: '',
  });

  const { data: subscriptions = [] } = useGetWebhookSubscriptionsQuery();
  const { data: deliveries = [] } = useGetWebhookDeliveriesQuery(undefined);
  const [createWebhook, { isLoading: creating }] = useCreateWebhookSubscriptionMutation();
  const [toggleWebhook] = useToggleWebhookSubscriptionMutation();
  const [deleteWebhook, { isLoading: deleting }] = useDeleteWebhookSubscriptionMutation();
  const [sendTest, { isLoading: testing }] = useSendTestWebhookMutation();

  const stats = useMemo(() => {
    const active = subscriptions.filter((s) => s.isActive).length;
    const totalDeliveries = deliveries.length;
    const succeeded = deliveries.filter((d) => d.isSuccess).length;
    const successRate = totalDeliveries > 0 ? Math.round((succeeded / totalDeliveries) * 100) : 100;
    return { active, totalDeliveries, successRate };
  }, [subscriptions, deliveries]);

  const handleCreate = async () => {
    try {
      const res = await createWebhook({
        name: form.name.trim(),
        targetUrl: form.targetUrl.trim(),
        eventType: form.eventType,
        secretKey: form.secretKey.trim() || undefined,
      }).unwrap();
      setCreateOpen(false);
      setForm({ name: '', targetUrl: '', eventType: 'payroll.disbursed', secretKey: '' });
      setNewSecretReveal(res.secretKey);
      dispatch(
        showToast({
          title: 'Webhook Registered',
          body: 'Copy the signing secret now to verify incoming signatures on your receiver.',
          tone: 'success',
        })
      );
    } catch (err) {
      dispatch(
        showToast({
          title: 'Registration Failed',
          body: getApiErrorMessage(err, 'Unable to register webhook endpoint.'),
          tone: 'danger',
        })
      );
    }
  };

  const handleToggle = async (sub: WebhookSubscriptionDto) => {
    try {
      await toggleWebhook({ id: sub.id, isActive: !sub.isActive }).unwrap();
      dispatch(
        showToast({
          title: sub.isActive ? 'Webhook Paused' : 'Webhook Activated',
          body: `${sub.name} is now ${sub.isActive ? 'paused' : 'active'}.`,
          tone: 'primary',
        })
      );
    } catch (err) {
      dispatch(
        showToast({
          title: 'Update Failed',
          body: getApiErrorMessage(err),
          tone: 'danger',
        })
      );
    }
  };

  const handleSendTest = async (sub: WebhookSubscriptionDto) => {
    try {
      const log = await sendTest({ subscriptionId: sub.id }).unwrap();
      dispatch(
        showToast({
          title: log.isSuccess ? 'Test Delivery Succeeded' : 'Test Delivery Failed',
          body: log.isSuccess
            ? `Endpoint responded with HTTP ${log.responseStatusCode ?? 200}.`
            : log.responseSummary,
          tone: log.isSuccess ? 'success' : 'danger',
        })
      );
    } catch (err) {
      dispatch(
        showToast({
          title: 'Test Dispatch Error',
          body: getApiErrorMessage(err),
          tone: 'danger',
        })
      );
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteWebhook(deleteTarget.id).unwrap();
      setDeleteTarget(null);
      dispatch(
        showToast({
          title: 'Webhook Removed',
          body: 'Subscription and delivery history deleted.',
          tone: 'primary',
        })
      );
    } catch (err) {
      dispatch(
        showToast({
          title: 'Delete Failed',
          body: getApiErrorMessage(err),
          tone: 'danger',
        })
      );
    }
  };

  return (
    <div className="d-flex flex-column gap-4">
      {newSecretReveal && (
        <Alert
          tone="success"
          title="Save your webhook signing secret"
          dismissible
          onClose={() => setNewSecretReveal(null)}
        >
          Every outbound request includes an <code>X-OceanHR-Signature</code> HMAC-SHA256 header
          signed with: <code className="fw-semibold">{newSecretReveal}</code>
        </Alert>
      )}

      <div className="d-flex flex-column sm:flex-row justify-content-between align-items-start sm:align-items-center gap-3">
        <div className="d-flex align-items-center gap-2">
          <Webhook size={18} strokeWidth={1.75} style={{ color: 'var(--primary-500)' }} />
          <span className="fw-semibold">Signed Outbound Event Subscriptions</span>
        </div>
        <Button size="sm" onClick={() => setCreateOpen(true)}>
          <Plus size={15} className="me-1" />
          Add Webhook Endpoint
        </Button>
      </div>

      <div className="row g-3">
        <div className="col-12 md:col-4">
          <StatCard
            label="Active Endpoints"
            value={`${stats.active} / ${subscriptions.length}`}
            delta="Subscribed receivers"
            deltaDirection="neutral"
            tone="primary"
          />
        </div>
        <div className="col-12 md:col-4">
          <StatCard
            label="Recent Deliveries"
            value={stats.totalDeliveries}
            delta="Latest 50 dispatches"
            deltaDirection="neutral"
            tone="secondary"
          />
        </div>
        <div className="col-12 md:col-4">
          <StatCard
            label="Delivery Success Rate"
            value={`${stats.successRate}%`}
            delta="HTTP 2xx acknowledgments"
            deltaDirection={stats.successRate >= 90 ? 'up' : 'down'}
            tone="info"
          />
        </div>
      </div>

      <Tabs
        variant="underline"
        items={[
          {
            id: 'endpoints',
            label: `Subscriptions (${subscriptions.length})`,
            content: (
              <div className="d-flex flex-column gap-3 pt-3">
                {subscriptions.length === 0 ? (
                  <EmptyState
                    title="No webhook endpoints configured"
                    description="Register external ERP, Slack, or identity endpoints to receive real-time signed HRMS events."
                    icon={<Webhook size={24} />}
                    actions={
                      <Button size="sm" onClick={() => setCreateOpen(true)}>
                        Add First Endpoint
                      </Button>
                    }
                  />
                ) : (
                  <div className="row g-3">
                    {subscriptions.map((sub) => (
                      <div key={sub.id} className="col-12 lg:col-6">
                        <Card
                          title={sub.name}
                          subtitle={sub.targetUrl}
                          className="h-100"
                          header={
                            <div className="d-flex justify-content-between align-items-center w-100">
                              <span className="small fw-semibold">{sub.eventType}</span>
                              <Switch
                                label={sub.isActive ? 'Active' : 'Paused'}
                                checked={sub.isActive}
                                onChange={() => void handleToggle(sub)}
                              />
                            </div>
                          }
                        >
                          <div className="d-flex flex-column gap-3">
                            <div className="d-flex flex-wrap gap-2">
                              <Badge variant="subtle" tone="primary" pill>
                                {sub.eventType}
                              </Badge>
                              <Badge variant="subtle" tone="secondary" pill>
                                Secret: {sub.maskedSecret}
                              </Badge>
                              <Badge variant="subtle" tone="info" pill>
                                {sub.deliveryCount} deliveries
                              </Badge>
                            </div>
                            <div
                              className="small"
                              style={{ color: 'var(--fg-3)' }}
                            >
                              Last triggered:{' '}
                              {sub.lastTriggeredAtUtc
                                ? new Date(sub.lastTriggeredAtUtc).toLocaleString()
                                : 'Never dispatched'}
                            </div>
                            <div className="d-flex justify-content-end gap-2">
                              <Button
                                size="xs"
                                variant="outline"
                                tone="primary"
                                disabled={!sub.isActive || testing}
                                onClick={() => void handleSendTest(sub)}
                              >
                                <Play size={13} className="me-1" />
                                Send Test Ping
                              </Button>
                              <Button
                                size="xs"
                                variant="outline"
                                tone="danger"
                                onClick={() => setDeleteTarget(sub)}
                              >
                                <Trash2 size={13} className="me-1" />
                                Remove
                              </Button>
                            </div>
                          </div>
                        </Card>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ),
          },
          {
            id: 'deliveries',
            label: `Delivery Log (${deliveries.length})`,
            content: (
              <div className="d-flex flex-column gap-3 pt-3">
                {deliveries.length === 0 ? (
                  <EmptyState
                    title="No webhook deliveries recorded"
                    description="Trigger a test ping or workspace event to inspect signed delivery attempts."
                    icon={<Webhook size={24} />}
                  />
                ) : (
                  deliveries.map((log) => (
                    <Card key={log.id}>
                      <div className="d-flex flex-column md:flex-row justify-content-between align-items-start md:align-items-center gap-2">
                        <div className="d-flex align-items-center gap-2 flex-wrap">
                          {log.isSuccess ? (
                            <CheckCircle2 size={16} className="text-success" />
                          ) : (
                            <XCircle size={16} className="text-danger" />
                          )}
                          <span className="fw-semibold">{log.subscriptionName}</span>
                          <Badge variant="subtle" tone="primary" pill>
                            {log.eventType}
                          </Badge>
                          <Badge
                            variant="subtle"
                            tone={log.isSuccess ? 'primary' : 'danger'}
                            pill
                          >
                            {log.responseStatusCode
                              ? `HTTP ${log.responseStatusCode}`
                              : 'Network Error'}
                          </Badge>
                        </div>
                        <div className="d-flex align-items-center gap-2">
                          <span className="small" style={{ color: 'var(--fg-3)' }}>
                            {new Date(log.deliveredAtUtc).toLocaleString()}
                          </span>
                          <Button
                            size="xs"
                            variant="outline"
                            tone="secondary"
                            onClick={() => setInspectedDelivery(log)}
                          >
                            Inspect Payload
                          </Button>
                        </div>
                      </div>
                      <div className="small mt-2" style={{ color: 'var(--fg-2)' }}>
                        {log.responseSummary}
                      </div>
                    </Card>
                  ))
                )}
              </div>
            ),
          },
        ]}
      />

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Register Outbound Webhook"
        subtitle="Deliver signed event notifications to an external workflow or integration endpoint"
        footer={
          <>
            <Button variant="outline" tone="secondary" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button
              loading={creating}
              disabled={!form.name.trim() || !form.targetUrl.trim()}
              onClick={() => void handleCreate()}
            >
              Create Endpoint
            </Button>
          </>
        }
      >
        <div className="d-flex flex-column gap-3">
          <TextField
            label="Integration Name"
            value={form.name}
            onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
            placeholder="e.g., NetSuite Payroll Sync"
          />
          <TextField
            label="Destination URL"
            type="url"
            value={form.targetUrl}
            onChange={(e) => setForm((p) => ({ ...p, targetUrl: e.target.value }))}
            placeholder="https://integrations.example.com/webhooks/hrms"
          />
          <SelectField
            label="Subscribed Event"
            value={form.eventType}
            onChange={(e) => setForm((p) => ({ ...p, eventType: e.target.value }))}
            options={EVENT_OPTIONS}
          />
          <TextField
            label="Custom Signing Secret (Optional)"
            value={form.secretKey}
            onChange={(e) => setForm((p) => ({ ...p, secretKey: e.target.value }))}
            placeholder="Leave blank to auto-generate a secure signing secret"
          />
        </div>
      </Modal>

      <Modal
        open={Boolean(inspectedDelivery)}
        onClose={() => setInspectedDelivery(null)}
        title="Webhook Delivery Payload"
        subtitle={
          inspectedDelivery
            ? `${inspectedDelivery.subscriptionName} · ${inspectedDelivery.eventType}`
            : ''
        }
      >
        {inspectedDelivery && (
          <div className="d-flex flex-column gap-3">
            <div className="small" style={{ color: 'var(--fg-3)' }}>
              Response: {inspectedDelivery.responseSummary}
            </div>
            <pre
              className="p-3 rounded-3 small mb-0 overflow-auto"
              style={{
                backgroundColor: 'var(--bg-muted)',
                border: '1px solid var(--border-subtle)',
                maxHeight: 300,
              }}
            >
              {inspectedDelivery.payloadJson}
            </pre>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => void handleDelete()}
        title="Remove Webhook Subscription?"
        description={`Stop delivering events to "${deleteTarget?.name ?? ''}" and clear its delivery logs.`}
        confirmLabel="Remove Endpoint"
        tone="danger"
        loading={deleting}
      />
    </div>
  );
}

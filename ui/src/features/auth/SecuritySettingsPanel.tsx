import { useState } from 'react';
import { KeyRound, ShieldCheck } from 'lucide-react';
import { Alert, Badge, Button, Card, TextField } from '@oceanslate/ui';
import {
  getApiErrorMessage,
  useBeginTwoFactorSetupMutation,
  useDisableTwoFactorMutation,
  useGetSessionsQuery,
  useRevokeAllSessionsMutation,
  useRevokeSessionMutation,
  useVerifyTwoFactorSetupMutation,
} from '../../store/hrmsApi';
import { useAppDispatch } from '../../store/hooks';
import { clearAuth } from '../../store/authSlice';
import { showToast } from '../../store/uiSlice';

interface SecuritySettingsPanelProps {
  twoFactorEnabled?: boolean;
}

export function SecuritySettingsPanel({ twoFactorEnabled = false }: SecuritySettingsPanelProps) {
  const dispatch = useAppDispatch();
  const [setupData, setSetupData] = useState<{ secret: string; otpAuthUri: string } | null>(null);
  const [verifyCode, setVerifyCode] = useState('');
  const [recoveryCodes, setRecoveryCodes] = useState<string[] | null>(null);
  const [disablePassword, setDisablePassword] = useState('');
  const [showDisableForm, setShowDisableForm] = useState(false);

  const { data: sessions = [] } = useGetSessionsQuery();
  const [beginSetup, { isLoading: startingSetup }] = useBeginTwoFactorSetupMutation();
  const [verifySetup, { isLoading: verifyingSetup }] = useVerifyTwoFactorSetupMutation();
  const [disableTwoFactor, { isLoading: disabling }] = useDisableTwoFactorMutation();
  const [revokeSession] = useRevokeSessionMutation();
  const [revokeAllSessions, { isLoading: revokingAll }] = useRevokeAllSessionsMutation();

  const handleStart2Fa = async () => {
    try {
      const res = await beginSetup().unwrap();
      setSetupData(res);
      setRecoveryCodes(null);
    } catch (err) {
      dispatch(showToast({ title: '2FA Setup Failed', body: getApiErrorMessage(err), tone: 'danger' }));
    }
  };

  const handleVerify2Fa = async () => {
    try {
      const res = await verifySetup({ code: verifyCode.trim() }).unwrap();
      setSetupData(null);
      setVerifyCode('');
      setRecoveryCodes(res.recoveryCodes);
      dispatch(
        showToast({
          title: 'Two-Factor Authentication Enabled',
          body: 'Save your recovery backup codes in a secure location.',
          tone: 'success',
        })
      );
    } catch (err) {
      dispatch(showToast({ title: 'Invalid Code', body: getApiErrorMessage(err), tone: 'danger' }));
    }
  };

  const handleDisable2Fa = async () => {
    try {
      await disableTwoFactor({ password: disablePassword }).unwrap();
      setDisablePassword('');
      setShowDisableForm(false);
      setRecoveryCodes(null);
      dispatch(
        showToast({
          title: '2FA Disabled',
          body: 'Two-factor authentication has been turned off for your account.',
          tone: 'primary',
        })
      );
    } catch (err) {
      dispatch(showToast({ title: 'Unable to Disable 2FA', body: getApiErrorMessage(err), tone: 'danger' }));
    }
  };

  const handleRevokeAll = async () => {
    try {
      await revokeAllSessions().unwrap();
      dispatch(clearAuth());
      dispatch(
        showToast({
          title: 'All Sessions Signed Out',
          body: 'All active tokens have been revoked. Sign in again to continue.',
          tone: 'primary',
        })
      );
    } catch (err) {
      dispatch(showToast({ title: 'Action Failed', body: getApiErrorMessage(err), tone: 'danger' }));
    }
  };

  return (
    <div className="d-flex flex-column gap-3">
      <Card variant="subtle">
        <div className="d-flex align-items-center justify-content-between gap-2 mb-2">
          <div className="d-inline-flex align-items-center gap-2 fw-semibold">
            <ShieldCheck size={16} strokeWidth={1.75} />
            <span>Two-Factor Authentication (TOTP)</span>
          </div>
          <Badge variant="subtle" tone={twoFactorEnabled ? 'success' : 'secondary'} pill>
            {twoFactorEnabled ? 'Enabled' : 'Off'}
          </Badge>
        </div>

        {!twoFactorEnabled && !setupData && (
          <div className="d-flex flex-column gap-2">
            <div className="small" style={{ color: 'var(--fg-2)' }}>
              Protect your account with a time-based 6-digit code from an authenticator app.
            </div>
            <div>
              <Button size="xs" variant="solid" tone="primary" loading={startingSetup} onClick={() => void handleStart2Fa()}>
                Enable 2FA
              </Button>
            </div>
          </div>
        )}

        {setupData && (
          <div className="d-flex flex-column gap-2 mt-2">
            <div className="small" style={{ color: 'var(--fg-2)' }}>
              Add this setup key to your authenticator app, then enter the 6-digit code below:
            </div>
            <div
              className="rounded-2 p-2 font-monospace small text-break"
              style={{ backgroundColor: 'var(--bg-body)', border: '1px solid var(--border-color)' }}
            >
              <div>
                <strong>Secret:</strong> {setupData.secret}
              </div>
              <div className="mt-1" style={{ color: 'var(--fg-3)' }}>
                {setupData.otpAuthUri}
              </div>
            </div>
            <div className="d-flex gap-2 align-items-end">
              <div className="flex-grow-1">
                <TextField
                  controlSize="sm"
                  label="6-Digit Verification Code"
                  placeholder="000000"
                  value={verifyCode}
                  onChange={(e) => setVerifyCode(e.target.value)}
                />
              </div>
              <Button size="sm" loading={verifyingSetup} onClick={() => void handleVerify2Fa()}>
                Verify
              </Button>
            </div>
          </div>
        )}

        {recoveryCodes && (
          <Alert tone="warning" title="One-Time Recovery Codes" className="mt-2">
            <div className="small mb-1">Save these codes now—each can be used once if you lose your authenticator:</div>
            <div className="font-monospace small">{recoveryCodes.join('  ·  ')}</div>
          </Alert>
        )}

        {twoFactorEnabled && (
          <div className="mt-2">
            {!showDisableForm ? (
              <Button size="xs" variant="outline" tone="danger" onClick={() => setShowDisableForm(true)}>
                Disable 2FA
              </Button>
            ) : (
              <div className="d-flex flex-column gap-2">
                <TextField
                  controlSize="sm"
                  type="password"
                  label="Confirm Password to Disable"
                  value={disablePassword}
                  onChange={(e) => setDisablePassword(e.target.value)}
                />
                <div className="d-flex gap-2">
                  <Button size="xs" variant="subtle" tone="secondary" onClick={() => setShowDisableForm(false)}>
                    Cancel
                  </Button>
                  <Button size="xs" tone="danger" loading={disabling} onClick={() => void handleDisable2Fa()}>
                    Confirm Disable
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}
      </Card>

      <Card variant="subtle">
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2">
          <div className="d-inline-flex align-items-center gap-2 fw-semibold">
            <KeyRound size={16} strokeWidth={1.75} />
            <span>Active Sessions ({sessions.filter((s) => !s.isRevoked).length})</span>
          </div>
          <Button size="xs" variant="outline" tone="danger" loading={revokingAll} onClick={() => void handleRevokeAll()}>
            Sign Out Everywhere
          </Button>
        </div>
        <div className="d-flex flex-column gap-2">
          {sessions.slice(0, 5).map((s) => (
            <div
              key={s.id}
              className="d-flex align-items-center justify-content-between gap-2 rounded-2 px-2 py-2 small"
              style={{ backgroundColor: 'var(--bg-body)', border: '1px solid var(--border-color)' }}
            >
              <div className="min-w-0 lh-sm">
                <div className="fw-medium text-truncate">{s.deviceLabel}</div>
                <div style={{ color: 'var(--fg-3)' }}>
                  {s.ipAddress} · {new Date(s.createdAtUtc).toLocaleDateString()}
                </div>
              </div>
              {s.isRevoked ? (
                <Badge variant="subtle" tone="secondary" pill>
                  Revoked
                </Badge>
              ) : (
                <Button size="xs" variant="subtle" tone="danger" onClick={() => void revokeSession(s.id)}>
                  Revoke
                </Button>
              )}
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

import React, { useId, useState } from 'react';
import { cn } from '../../utils/cn';
import { Alert } from '../Alert/Alert';
import { Badge } from '../Badge/Badge';
import { Button } from '../Button/Button';
import { Card } from '../Card/Card';
import { Checkbox, TextField } from '../Form/FormControls';

export interface LoginCredentials {
  workspaceSlug?: string;
  identifier: string;
  password: string;
  rememberMe: boolean;
  twoFactorCode?: string;
}

export interface QuickLoginAccount {
  label: string;
  role: string;
  workspaceSlug?: string;
  identifier: string;
  password?: string;
}

export interface LoginCardProps {
  /** Workspace or product name displayed in header */
  brandTitle?: React.ReactNode;
  /** Optional subtitle below brandTitle */
  brandSubtitle?: React.ReactNode;
  /** Main form heading */
  title?: React.ReactNode;
  /** Supporting prompt text */
  subtitle?: React.ReactNode;
  /** Show multi-tenant Company / Workspace code input */
  showWorkspaceField?: boolean;
  workspaceLabel?: string;
  workspacePlaceholder?: string;
  defaultWorkspaceSlug?: string;
  /** Optional resolver returning discovered workspace slug from email or company input */
  onAutoDetectWorkspace?: (identifier: string) => Promise<string | null>;
  /** Identifier input label */
  identifierLabel?: string;
  identifierPlaceholder?: string;
  /** Password input label */
  passwordLabel?: string;
  passwordPlaceholder?: string;
  /** Submit button label */
  submitLabel?: string;
  /** Initial or controlled username/email value */
  defaultIdentifier?: string;
  /** Loading / submitting flag */
  loading?: boolean;
  /** Authentication error message */
  error?: string | null;
  /** Show "Keep me signed in" toggle */
  showRememberMe?: boolean;
  /** Prompt for 6-digit TOTP or recovery code after primary password check */
  twoFactorRequired?: boolean;
  twoFactorHint?: string | null;
  onCancelTwoFactor?: () => void;
  /** Optional quick-fill account presets */
  quickAccounts?: QuickLoginAccount[];
  /** Form submit handler */
  onSubmit: (credentials: LoginCredentials) => void | Promise<void>;
  /** Optional footer slot */
  footer?: React.ReactNode;
  className?: string;
}

export const LoginCard: React.FC<LoginCardProps> = ({
  brandTitle = 'Vynqor',
  brandSubtitle = 'Workforce & People Operations',
  title = 'Sign in to your account',
  subtitle = 'Enter your work credentials to continue to your workspace.',
  showWorkspaceField = false,
  workspaceLabel = 'Company Workspace / Portal',
  workspacePlaceholder = 'e.g. oceanslate, apex, or platform',
  defaultWorkspaceSlug = 'oceanslate',
  onAutoDetectWorkspace,
  identifierLabel = 'Username or Work Email',
  identifierPlaceholder = 'e.g. elena.rostova or elena@oceanslate.io',
  passwordLabel = 'Password',
  passwordPlaceholder = 'Enter your password',
  submitLabel = 'Sign In',
  defaultIdentifier = '',
  loading = false,
  error = null,
  showRememberMe = true,
  twoFactorRequired = false,
  twoFactorHint = null,
  onCancelTwoFactor,
  quickAccounts,
  onSubmit,
  footer,
  className,
}) => {
  const [workspaceSlug, setWorkspaceSlug] = useState(defaultWorkspaceSlug);
  const [identifier, setIdentifier] = useState(defaultIdentifier);
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [twoFactorCode, setTwoFactorCode] = useState('');
  const passwordInputId = useId();

  const handleFormSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!identifier.trim() || !password) return;
    if (twoFactorRequired && !twoFactorCode.trim()) return;
    void onSubmit({
      workspaceSlug: showWorkspaceField ? workspaceSlug.trim() || undefined : undefined,
      identifier: identifier.trim(),
      password,
      rememberMe,
      twoFactorCode: twoFactorRequired ? twoFactorCode.trim() : undefined,
    });
  };

  return (
    <Card
      className={cn('shadow-sm border', className)}
      style={{
        maxWidth: '28rem',
        width: '100%',
        backgroundColor: 'var(--bg-body)',
        borderColor: 'var(--border-color)',
      }}
    >
      <div className="d-flex flex-column gap-4 p-1 sm:p-2">
        <div className="d-flex align-items-center justify-content-between gap-2">
          <div className="d-flex align-items-center gap-2">
            <span
              className="d-inline-flex align-items-center justify-content-center rounded-3 fw-bold flex-shrink-0"
              style={{
                width: '2.375rem',
                height: '2.375rem',
                backgroundColor: 'var(--ds-primary, #0F4C75)',
                color: '#FFFFFF',
                fontSize: '0.95rem',
                letterSpacing: '-0.02em',
              }}
              aria-hidden="true"
            >
              VQ
            </span>
            <div className="lh-sm">
              <div className="fw-bold">{brandTitle}</div>
              {brandSubtitle && (
                <div className="small" style={{ color: 'var(--fg-3)' }}>
                  {brandSubtitle}
                </div>
              )}
            </div>
          </div>
          <Badge variant="subtle" tone="primary" pill>
            Workspace
          </Badge>
        </div>

        <div>
          <h4 className="fw-bold mb-1">{title}</h4>
          {subtitle && (
            <p className="small mb-0" style={{ color: 'var(--fg-3)' }}>
              {subtitle}
            </p>
          )}
        </div>

        {error && (
          <Alert tone="danger" title="Sign-in Failed">
            {error}
          </Alert>
        )}

        <form onSubmit={handleFormSubmit} className="d-flex flex-column gap-3" noValidate>
          {!twoFactorRequired ? (
            <>
              {showWorkspaceField && (
                <TextField
                  label={workspaceLabel}
                  value={workspaceSlug}
                  onChange={(e) => setWorkspaceSlug(e.target.value)}
                  placeholder={workspacePlaceholder}
                  disabled={loading}
                />
              )}

              <TextField
                label={identifierLabel}
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                onBlur={() => {
                  const val = identifier.trim();
                  if (showWorkspaceField && onAutoDetectWorkspace && (val.includes('@') || val.toLowerCase() === 'platform')) {
                    void onAutoDetectWorkspace(val).then((detected) => {
                      if (detected) setWorkspaceSlug(detected);
                    });
                  }
                }}
                placeholder={identifierPlaceholder}
                autoComplete="username"
                required
                disabled={loading}
              />

              <div className="form-field">
                <label className="form-label fw-medium" htmlFor={passwordInputId}>
                  {passwordLabel}
                </label>
                <div className="d-flex align-items-center gap-2">
                  <input
                    id={passwordInputId}
                    type={showPassword ? 'text' : 'password'}
                    className="form-control"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={passwordPlaceholder}
                    autoComplete="current-password"
                    required
                    disabled={loading}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    tone="secondary"
                    size="sm"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    style={{ minWidth: '4.25rem', height: '2.375rem' }}
                  >
                    {showPassword ? 'Hide' : 'Show'}
                  </Button>
                </div>
              </div>

              {showRememberMe && (
                <div className="d-flex align-items-center justify-content-between">
                  <Checkbox
                    label="Keep me signed in on this browser"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    disabled={loading}
                  />
                </div>
              )}
            </>
          ) : (
            <div className="d-flex flex-column gap-2">
              <Alert tone="info" title="Two-Factor Verification Required">
                {twoFactorHint || 'Enter the 6-digit code from your authenticator app or a recovery code.'}
              </Alert>
              <TextField
                label="Authenticator or Recovery Code"
                placeholder="123456 or ABCD-1234"
                value={twoFactorCode}
                onChange={(e) => setTwoFactorCode(e.target.value)}
                autoComplete="one-time-code"
                required
                disabled={loading}
              />
            </div>
          )}

          <div className="d-flex gap-2 mt-1">
            {twoFactorRequired && onCancelTwoFactor && (
              <Button
                type="button"
                variant="outline"
                tone="secondary"
                disabled={loading}
                onClick={() => {
                  setTwoFactorCode('');
                  onCancelTwoFactor();
                }}
              >
                Back
              </Button>
            )}
            <Button
              type="submit"
              tone="primary"
              styled
              loading={loading}
              disabled={!identifier.trim() || !password || (twoFactorRequired && !twoFactorCode.trim()) || loading}
              className="flex-grow-1"
            >
              {loading ? 'Signing in...' : twoFactorRequired ? 'Verify & Sign In' : submitLabel}
            </Button>
          </div>
        </form>

        {quickAccounts && quickAccounts.length > 0 && (
          <div
            className="pt-3 d-flex flex-column gap-2"
            style={{ borderTop: '1px solid var(--border-color)' }}
          >
            <div className="small fw-semibold" style={{ color: 'var(--fg-2)' }}>
              Quick Sign-In Profiles
            </div>
            <div className="d-flex flex-column gap-2">
              {quickAccounts.map((acc) => (
                <button
                  key={`${acc.workspaceSlug ?? 'default'}-${acc.identifier}`}
                  type="button"
                  disabled={loading}
                  onClick={() => {
                    if (acc.workspaceSlug !== undefined) {
                      setWorkspaceSlug(acc.workspaceSlug);
                    }
                    setIdentifier(acc.identifier);
                    if (acc.password) {
                      setPassword(acc.password);
                    }
                  }}
                  className="btn btn-sm text-start d-flex align-items-center justify-content-between gap-2 px-3 py-2"
                  style={{
                    backgroundColor: 'var(--bg-1)',
                    border: '1px solid var(--border-color)',
                    color: 'var(--fg-body)',
                  }}
                >
                  <div className="min-w-0">
                    <div className="fw-semibold text-truncate">{acc.label}</div>
                    <div className="small text-truncate" style={{ color: 'var(--fg-3)' }}>
                      {acc.workspaceSlug ? `${acc.workspaceSlug} · ${acc.identifier}` : acc.identifier}
                    </div>
                  </div>
                  <Badge variant="subtle" tone="info" pill className="flex-shrink-0">
                    {acc.role}
                  </Badge>
                </button>
              ))}
            </div>
          </div>
        )}

        {footer && (
          <div className="small" style={{ color: 'var(--fg-3)' }}>
            {footer}
          </div>
        )}
      </div>
    </Card>
  );
};

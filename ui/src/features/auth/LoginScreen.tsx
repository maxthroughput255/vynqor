import { Badge, LoginCard, Spinner, Switch, Toast, type LoginCredentials } from '@oceanslate/ui';
import { useAppDispatch } from '../../store/hooks';
import { clearToast, toggleTheme, type ToastNotification } from '../../store/uiSlice';

interface LoginScreenProps {
  brandTitle: string;
  theme: 'light' | 'dark';
  hasAccessToken: boolean;
  verifyingSession: boolean;
  loggingIn: boolean;
  loginError: string | null;
  twoFactorRequired?: boolean;
  twoFactorHint?: string | null;
  onCancelTwoFactor?: () => void;
  toast: ToastNotification | null;
  onLogin: (creds: LoginCredentials) => Promise<void>;
  onAutoDetectWorkspace?: (identifier: string) => Promise<string | null>;
}

export function LoginScreen({
  brandTitle,
  theme,
  hasAccessToken,
  verifyingSession,
  loggingIn,
  loginError,
  twoFactorRequired = false,
  twoFactorHint = null,
  onCancelTwoFactor,
  toast,
  onLogin,
  onAutoDetectWorkspace,
}: LoginScreenProps) {
  const dispatch = useAppDispatch();

  return (
    <div
      className="min-vh-100 d-flex flex-column justify-content-between p-3 md:p-4"
      style={{ backgroundColor: 'var(--bg-body)' }}
    >
      <div className="d-flex align-items-center justify-content-end gap-2">
        <Switch
          controlSize="sm"
          tone="info"
          label="Dark Mode"
          checked={theme === 'dark'}
          onChange={() => dispatch(toggleTheme())}
        />
        <Badge variant="subtle" tone="info" pill>
          {theme === 'dark' ? 'Dark' : 'Light'}
        </Badge>
      </div>

      <div className="d-flex align-items-center justify-content-center py-4 flex-grow-1">
        {hasAccessToken && verifyingSession ? (
          <div className="d-flex align-items-center gap-3">
            <Spinner tone="primary" />
            <span className="fw-semibold">Restoring your workspace session...</span>
          </div>
        ) : (
          <LoginCard
            brandTitle={brandTitle}
            brandSubtitle="Workforce & People Operations"
            showWorkspaceField
            workspaceLabel="Organization / Company Code"
            workspacePlaceholder="e.g. oceanslate or apex"
            defaultWorkspaceSlug="oceanslate"
            loading={loggingIn}
            error={loginError}
            twoFactorRequired={twoFactorRequired}
            twoFactorHint={twoFactorHint}
            onCancelTwoFactor={onCancelTwoFactor}
            onSubmit={onLogin}
            onAutoDetectWorkspace={onAutoDetectWorkspace}
            footer="Need help signing in? Contact your HR or Workspace Administrator."
          />
        )}
      </div>

      <div className="text-center small" style={{ color: 'var(--fg-3)' }}>
        Sign in with your organization account to access people operations
      </div>

      {toast && (
        <div style={{ position: 'fixed', bottom: '1.25rem', right: '1.25rem', zIndex: 1080 }}>
          <Toast
            open
            onClose={() => dispatch(clearToast())}
            title={toast.title}
            meta="Just now"
            tone={toast.tone}
          >
            {toast.body}
          </Toast>
        </div>
      )}
    </div>
  );
}

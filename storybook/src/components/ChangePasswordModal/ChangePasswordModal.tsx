import React, { useMemo, useState } from 'react';
import { Alert } from '../Alert/Alert';
import { Badge } from '../Badge/Badge';
import { Button } from '../Button/Button';
import { TextField } from '../Form/FormControls';
import { Modal } from '../Modal/Modal';

export interface ChangePasswordModalProps {
  open: boolean;
  onClose: () => void;
  loading?: boolean;
  error?: string | null;
  userName?: string;
  onSubmit: (payload: { currentPassword: string; newPassword: string }) => void | Promise<void>;
}

export const ChangePasswordModal: React.FC<ChangePasswordModalProps> = ({
  open,
  onClose,
  loading = false,
  error,
  userName,
  onSubmit,
}) => {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const checks = useMemo(
    () => ({
      minLength: newPassword.length >= 8,
      hasUpper: /[A-Z]/.test(newPassword),
      hasLower: /[a-z]/.test(newPassword),
      hasDigitOrSymbol: /[0-9!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(newPassword),
      different: Boolean(newPassword && newPassword !== currentPassword),
      matches: Boolean(newPassword && confirmPassword === newPassword),
    }),
    [currentPassword, newPassword, confirmPassword]
  );

  const isValid =
    Boolean(currentPassword) &&
    checks.minLength &&
    checks.hasUpper &&
    checks.hasLower &&
    checks.hasDigitOrSymbol &&
    checks.different &&
    checks.matches;

  const handleClose = () => {
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    onClose();
  };

  const handleSubmit = async () => {
    if (!isValid) return;
    await onSubmit({ currentPassword, newPassword });
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
  };

  return (
    <Modal
      open={open}
      onClose={handleClose}
      size="md"
      headerTone="primary"
      title="Change Account Password"
      subtitle={userName ? `Update credentials for ${userName}` : 'Update your sign-in credentials'}
      footer={
        <>
          <Button size="sm" variant="subtle" tone="secondary" onClick={handleClose}>
            Cancel
          </Button>
          <Button
            size="sm"
            tone="primary"
            loading={loading}
            disabled={!isValid}
            onClick={() => void handleSubmit()}
          >
            Update Password
          </Button>
        </>
      }
    >
      <div className="d-flex flex-column gap-3">
        {error && (
          <Alert tone="danger" title="Password Update Failed">
            {error}
          </Alert>
        )}

        <TextField
          type="password"
          label="Current Password"
          value={currentPassword}
          onChange={(e) => setCurrentPassword(e.target.value)}
          placeholder="Enter your current password"
        />

        <TextField
          type="password"
          label="New Password"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          placeholder="At least 8 characters with mixed case and number"
        />

        <TextField
          type="password"
          label="Confirm New Password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          placeholder="Re-enter your new password"
          validationState={
            confirmPassword.length > 0 ? (checks.matches ? 'valid' : 'invalid') : undefined
          }
          feedback={
            confirmPassword.length > 0 && !checks.matches
              ? 'New password and confirmation do not match.'
              : undefined
          }
        />

        <div
          className="p-2 px-3 rounded-2 d-flex flex-wrap gap-2"
          style={{
            backgroundColor: 'var(--bg-2)',
            border: '1px solid var(--border-color)',
          }}
        >
          <Badge variant="subtle" tone={checks.minLength ? 'success' : 'secondary'} pill>
            8+ chars
          </Badge>
          <Badge variant="subtle" tone={checks.hasUpper && checks.hasLower ? 'success' : 'secondary'} pill>
            Upper & lowercase
          </Badge>
          <Badge variant="subtle" tone={checks.hasDigitOrSymbol ? 'success' : 'secondary'} pill>
            Number or symbol
          </Badge>
          <Badge variant="subtle" tone={checks.different ? 'success' : 'secondary'} pill>
            Differs from current
          </Badge>
        </div>
      </div>
    </Modal>
  );
};

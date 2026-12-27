import React, { useState } from 'react';
import type { ThemeTone } from '../../tokens/tokens';
import { Alert } from '../Alert/Alert';
import { Badge } from '../Badge/Badge';
import { Button } from '../Button/Button';
import { Spinner } from '../Feedback/Feedback';
import { TextField } from '../Form/FormControls';
import { Modal } from '../Modal/Modal';

export interface DocumentPreviewModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  fileName: string;
  contentType: string;
  sizeBytes?: number;
  category?: string;
  employeeName?: string;
  statusBadge?: { label: string; tone: ThemeTone };
  expiresOn?: string | null;
  notes?: string | null;
  rejectionReason?: string | null;
  previewUrl: string | null;
  textPreview?: string | null;
  loading?: boolean;
  error?: string | null;
  onDownload?: () => void;
  canReview?: boolean;
  reviewing?: boolean;
  onVerify?: () => void;
  onReject?: (reason: string) => void;
}

function formatSize(bytes?: number): string {
  if (!bytes || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${Math.max(1, Math.round(kb))} KB`;
  return `${(kb / 1024).toFixed(1)} MB`;
}

export const DocumentPreviewModal: React.FC<DocumentPreviewModalProps> = ({
  open,
  onClose,
  title,
  fileName,
  contentType,
  sizeBytes,
  category,
  employeeName,
  statusBadge,
  expiresOn,
  notes,
  rejectionReason,
  previewUrl,
  textPreview,
  loading = false,
  error,
  onDownload,
  canReview = false,
  reviewing = false,
  onVerify,
  onReject,
}) => {
  const [rejectMode, setRejectMode] = useState(false);
  const [rejectText, setRejectText] = useState('');

  const lowerType = (contentType || '').toLowerCase();
  const lowerName = (fileName || '').toLowerCase();
  const isImage = lowerType.startsWith('image/') || /\.(png|jpe?g|webp|gif)$/.test(lowerName);
  const isPdf = lowerType === 'application/pdf' || lowerName.endsWith('.pdf');
  const isText =
    textPreview !== null &&
    textPreview !== undefined &&
    (lowerType.startsWith('text/') || /\.(txt|csv)$/.test(lowerName));

  const handleClose = () => {
    setRejectMode(false);
    setRejectText('');
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={handleClose}
      size="xl"
      scrollable
      headerTone="primary"
      title={title}
      subtitle={`${fileName} · ${formatSize(sizeBytes)}`}
      footer={
        <div className="d-flex flex-wrap align-items-center justify-content-between w-100 gap-2">
          <div className="d-flex align-items-center gap-2">
            {onDownload && (
              <Button size="sm" variant="outline" tone="primary" onClick={onDownload}>
                Download File
              </Button>
            )}
          </div>

          <div className="d-flex flex-wrap align-items-center gap-2">
            {canReview && !rejectMode && onReject && (
              <Button
                size="sm"
                variant="subtle"
                tone="danger"
                disabled={reviewing}
                onClick={() => setRejectMode(true)}
              >
                Request Re-upload
              </Button>
            )}
            {canReview && rejectMode && onReject && (
              <>
                <Button
                  size="sm"
                  variant="subtle"
                  tone="secondary"
                  disabled={reviewing}
                  onClick={() => setRejectMode(false)}
                >
                  Cancel Reject
                </Button>
                <Button
                  size="sm"
                  tone="danger"
                  loading={reviewing}
                  disabled={!rejectText.trim()}
                  onClick={() => {
                    onReject(rejectText.trim());
                    setRejectMode(false);
                    setRejectText('');
                  }}
                >
                  Confirm Rejection
                </Button>
              </>
            )}
            {canReview && !rejectMode && onVerify && (
              <Button size="sm" tone="success" loading={reviewing} onClick={onVerify}>
                Verify Document
              </Button>
            )}
            <Button size="sm" variant="subtle" tone="secondary" onClick={handleClose}>
              Close
            </Button>
          </div>
        </div>
      }
    >
      <div className="d-flex flex-column gap-3">
        {/* Metadata Strip */}
        <div
          className="p-2 px-3 rounded-2 d-flex flex-wrap align-items-center justify-content-between gap-2"
          style={{
            backgroundColor: 'var(--bg-2)',
            border: '1px solid var(--border-color)',
          }}
        >
          <div className="d-flex flex-wrap align-items-center gap-2">
            {employeeName && (
              <Badge variant="subtle" tone="secondary" pill>
                Employee: {employeeName}
              </Badge>
            )}
            {category && (
              <Badge variant="subtle" tone="info" pill>
                {category}
              </Badge>
            )}
            {expiresOn && (
              <Badge variant="subtle" tone="warning" pill>
                Expires {expiresOn}
              </Badge>
            )}
          </div>
          {statusBadge && (
            <Badge variant="subtle" tone={statusBadge.tone} pill dot>
              {statusBadge.label}
            </Badge>
          )}
        </div>

        {notes && (
          <div className="small px-1" style={{ color: 'var(--fg-2)' }}>
            <span className="fw-semibold">Notes: </span>
            {notes}
          </div>
        )}

        {rejectionReason && (
          <Alert tone="danger" title="Revision Requested">
            {rejectionReason}
          </Alert>
        )}

        {rejectMode && (
          <div
            className="p-3 rounded-2"
            style={{
              backgroundColor: 'var(--bg-2)',
              border: '1px solid var(--danger-border)',
            }}
          >
            <TextField
              controlSize="sm"
              label="Reason for Rejection / Re-upload"
              placeholder="e.g. Signature page is missing or scan is blurry"
              value={rejectText}
              onChange={(e) => setRejectText(e.target.value)}
            />
          </div>
        )}

        {/* Preview Body */}
        {loading ? (
          <div className="d-flex flex-column align-items-center justify-content-center py-5 gap-3">
            <Spinner tone="primary" />
            <span className="small fw-semibold" style={{ color: 'var(--fg-3)' }}>
              Loading document preview...
            </span>
          </div>
        ) : error ? (
          <Alert tone="danger" title="Preview Unavailable">
            {error}
          </Alert>
        ) : isImage && previewUrl ? (
          <div
            className="p-3 rounded-2 d-flex align-items-center justify-content-center"
            style={{
              backgroundColor: 'var(--bg-2)',
              border: '1px solid var(--border-color)',
            }}
          >
            <img
              src={previewUrl}
              alt={title}
              style={{
                maxWidth: '100%',
                maxHeight: '58vh',
                objectFit: 'contain',
                borderRadius: '0.375rem',
              }}
            />
          </div>
        ) : isPdf && previewUrl ? (
          <div
            className="rounded-2 overflow-hidden"
            style={{
              border: '1px solid var(--border-color)',
              backgroundColor: 'var(--bg-2)',
            }}
          >
            <iframe
              src={previewUrl}
              title={title}
              style={{ width: '100%', height: '58vh', border: 'none', display: 'block' }}
            />
          </div>
        ) : isText ? (
          <pre
            className="p-3 rounded-2 font-monospace small mb-0 overflow-auto"
            style={{
              backgroundColor: 'var(--bg-2)',
              border: '1px solid var(--border-color)',
              color: 'var(--fg-1)',
              maxHeight: '52vh',
              whiteSpace: 'pre-wrap',
            }}
          >
            {textPreview}
          </pre>
        ) : (
          <div
            className="p-5 rounded-2 text-center d-flex flex-column align-items-center gap-2"
            style={{
              backgroundColor: 'var(--bg-2)',
              border: '1px solid var(--border-color)',
            }}
          >
            <div className="fw-semibold" style={{ color: 'var(--fg-1)' }}>
              Inline preview is not supported for this file format
            </div>
            <div className="small" style={{ color: 'var(--fg-3)' }}>
              Download <strong>{fileName}</strong> to open it locally.
            </div>
            {onDownload && (
              <div className="pt-2">
                <Button size="sm" tone="primary" onClick={onDownload}>
                  Download Document
                </Button>
              </div>
            )}
          </div>
        )}
      </div>
    </Modal>
  );
};

import React, { useId, useRef, useState } from 'react';
import { cn } from '../../utils/cn';
import { Badge } from '../Badge/Badge';
import { Button } from '../Button/Button';

export interface FileDropzoneProps {
  /** Field label above the dropzone */
  label?: string;
  /** Helper description of allowed formats and max file size */
  hint?: string;
  /** HTML accept filter string (e.g. ".pdf,.png,.jpg") */
  accept?: string;
  /** Maximum file size in bytes (defaults to 10 MB) */
  maxSizeBytes?: number;
  /** Currently selected file */
  file: File | null;
  /** Callback when a file is chosen, dropped, or cleared */
  onFileChange: (file: File | null) => void;
  /** Optional external validation error */
  error?: string | null;
  disabled?: boolean;
  loading?: boolean;
  compact?: boolean;
  browseLabel?: string;
  className?: string;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${Math.max(1, Math.round(kb))} KB`;
  return `${(kb / 1024).toFixed(1)} MB`;
}

export const FileDropzone: React.FC<FileDropzoneProps> = ({
  label,
  hint = 'PDF, DOCX, PNG, JPG, WebP, TXT, or CSV up to 10 MB',
  accept,
  maxSizeBytes = 10 * 1024 * 1024,
  file,
  onFileChange,
  error,
  disabled = false,
  loading = false,
  compact = false,
  browseLabel = 'Choose File',
  className,
}) => {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const effectiveError = error || localError;

  const validateAndEmit = (candidate: File | null) => {
    if (!candidate) {
      setLocalError(null);
      onFileChange(null);
      return;
    }

    if (candidate.size <= 0) {
      setLocalError('Selected file is empty.');
      return;
    }

    if (candidate.size > maxSizeBytes) {
      setLocalError(`File exceeds the ${formatFileSize(maxSizeBytes)} limit.`);
      return;
    }

    if (accept) {
      const tokens = accept
        .split(',')
        .map((t) => t.trim().toLowerCase())
        .filter(Boolean);
      const lowerName = candidate.name.toLowerCase();
      const lowerType = (candidate.type || '').toLowerCase();
      const allowed = tokens.some((token) => {
        if (token.startsWith('.')) return lowerName.endsWith(token);
        if (token.endsWith('/*')) return lowerType.startsWith(token.slice(0, -1));
        return lowerType === token;
      });
      if (!allowed) {
        setLocalError('This file format is not supported.');
        return;
      }
    }

    setLocalError(null);
    onFileChange(candidate);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (disabled || loading) return;
    const dropped = e.dataTransfer.files?.[0] ?? null;
    validateAndEmit(dropped);
  };

  const ext = file?.name.includes('.')
    ? file.name.split('.').pop()?.toUpperCase() ?? 'FILE'
    : 'FILE';

  return (
    <div className={cn('d-flex flex-column gap-1', className)}>
      {label && (
        <label htmlFor={inputId} className="form-label fw-semibold small mb-1">
          {label}
        </label>
      )}

      <input
        id={inputId}
        ref={inputRef}
        type="file"
        accept={accept}
        disabled={disabled || loading}
        className="d-none"
        onChange={(e) => {
          const picked = e.target.files?.[0] ?? null;
          e.target.value = '';
          validateAndEmit(picked);
        }}
      />

      <div
        role="button"
        tabIndex={disabled ? -1 : 0}
        onClick={() => {
          if (!disabled && !loading) inputRef.current?.click();
        }}
        onKeyDown={(e) => {
          if ((e.key === 'Enter' || e.key === ' ') && !disabled && !loading) {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragEnter={(e) => {
          e.preventDefault();
          if (!disabled && !loading) setIsDragging(true);
        }}
        onDragOver={(e) => {
          e.preventDefault();
          if (!disabled && !loading) setIsDragging(true);
        }}
        onDragLeave={(e) => {
          e.preventDefault();
          setIsDragging(false);
        }}
        onDrop={handleDrop}
        className={cn('rounded-2 d-flex flex-column justify-content-center', compact ? 'p-3' : 'p-4')}
        style={{
          border: `1.5px dashed ${
            effectiveError
              ? 'var(--danger-border)'
              : isDragging
                ? 'var(--primary-color)'
                : 'var(--border-emphasized)'
          }`,
          backgroundColor: isDragging ? 'var(--primary-subtle)' : 'var(--bg-2)',
          cursor: disabled || loading ? 'not-allowed' : 'pointer',
          opacity: disabled ? 0.65 : 1,
          transition: 'border-color 140ms ease, background-color 140ms ease',
        }}
      >
        {!file ? (
          <div className="d-flex flex-wrap align-items-center justify-content-between gap-3">
            <div className="d-flex flex-column gap-1 min-w-0">
              <div className="fw-semibold small" style={{ color: 'var(--fg-1)' }}>
                {isDragging ? 'Drop file here to attach' : 'Drag & drop a document, or click to browse'}
              </div>
              <div className="small" style={{ color: 'var(--fg-3)' }}>
                {hint}
              </div>
            </div>
            <Button
              size="xs"
              variant="outline"
              tone="primary"
              loading={loading}
              disabled={disabled}
              onClick={(e) => {
                e.stopPropagation();
                inputRef.current?.click();
              }}
            >
              {browseLabel}
            </Button>
          </div>
        ) : (
          <div
            className="d-flex flex-wrap align-items-center justify-content-between gap-2"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="d-flex align-items-center gap-2 min-w-0">
              <Badge variant="subtle" tone="primary" pill>
                {ext}
              </Badge>
              <div className="min-w-0">
                <div className="fw-semibold small text-truncate" style={{ color: 'var(--fg-1)' }}>
                  {file.name}
                </div>
                <div className="small" style={{ color: 'var(--fg-3)' }}>
                  {formatFileSize(file.size)}
                </div>
              </div>
            </div>

            <div className="d-flex align-items-center gap-2">
              <Button
                size="xs"
                variant="outline"
                tone="secondary"
                disabled={disabled || loading}
                onClick={() => inputRef.current?.click()}
              >
                Replace
              </Button>
              <Button
                size="xs"
                variant="subtle"
                tone="danger"
                disabled={disabled || loading}
                onClick={() => {
                  setLocalError(null);
                  onFileChange(null);
                }}
              >
                Clear
              </Button>
            </div>
          </div>
        )}
      </div>

      {effectiveError && (
        <div className="small fw-medium" style={{ color: 'var(--danger-color)' }}>
          {effectiveError}
        </div>
      )}
    </div>
  );
};

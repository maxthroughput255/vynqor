import React from 'react';
import { Alert } from '../Alert/Alert';
import { Badge } from '../Badge/Badge';
import { Button } from '../Button/Button';
import { FileDropzone } from '../FileDropzone/FileDropzone';
import { Modal } from '../Modal/Modal';

export interface BulkImportRowError {
  rowNumber: number;
  identifier: string;
  errorMessage: string;
}

export interface BulkImportPreviewResult {
  dryRun: boolean;
  totalRows: number;
  validRows: number;
  importedCount: number;
  errors: BulkImportRowError[];
}

export interface BulkImportModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  file: File | null;
  onFileChange: (file: File | null) => void;
  previewResult: BulkImportPreviewResult | null;
  validating?: boolean;
  importing?: boolean;
  onDownloadTemplate?: () => void;
  onValidateDryRun: () => void;
  onCommitImport: () => void;
}

export const BulkImportModal: React.FC<BulkImportModalProps> = ({
  open,
  onClose,
  title = 'Bulk Import Employees (CSV)',
  subtitle = 'Validate rows in dry-run mode before adding employee records to the directory.',
  file,
  onFileChange,
  previewResult,
  validating = false,
  importing = false,
  onDownloadTemplate,
  onValidateDryRun,
  onCommitImport,
}) => {
  const canCommit =
    Boolean(file) &&
    Boolean(previewResult) &&
    previewResult!.validRows > 0 &&
    previewResult!.errors.length === 0;

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      scrollable
      headerTone="primary"
      title={title}
      subtitle={subtitle}
      footer={
        <div className="d-flex flex-wrap align-items-center justify-content-between w-100 gap-2">
          <div>
            {onDownloadTemplate && (
              <Button size="sm" variant="outline" tone="secondary" onClick={onDownloadTemplate}>
                Download CSV Template
              </Button>
            )}
          </div>
          <div className="d-flex flex-wrap gap-2">
            <Button size="sm" variant="subtle" tone="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button
              size="sm"
              variant="outline"
              tone="primary"
              loading={validating}
              disabled={!file || importing}
              onClick={onValidateDryRun}
            >
              Validate CSV (Dry Run)
            </Button>
            <Button
              size="sm"
              tone="success"
              loading={importing}
              disabled={!canCommit}
              onClick={onCommitImport}
            >
              Commit Import ({previewResult?.validRows ?? 0})
            </Button>
          </div>
        </div>
      }
    >
      <div className="d-flex flex-column gap-3">
        <div
          className="p-2 px-3 rounded-2 small"
          style={{
            backgroundColor: 'var(--bg-2)',
            border: '1px solid var(--border-color)',
            color: 'var(--fg-2)',
          }}
        >
          Expected columns:{' '}
          <code>
            EmployeeCode,FirstName,MiddleName,LastName,Email,Role,Location,BaseSalary,HireDate,DepartmentCode
          </code>
        </div>

        <FileDropzone
          compact
          label="CSV Roster File"
          hint="UTF-8 CSV file up to 10 MB"
          accept=".csv,text/csv"
          file={file}
          onFileChange={onFileChange}
          loading={validating || importing}
        />

        {previewResult && (
          <div className="d-flex flex-column gap-2">
            <div className="d-flex flex-wrap gap-2 align-items-center">
              <Badge variant="subtle" tone="primary" pill>
                {previewResult.totalRows} Total Rows
              </Badge>
              <Badge variant="subtle" tone="success" pill>
                {previewResult.validRows} Valid
              </Badge>
              <Badge
                variant="subtle"
                tone={previewResult.errors.length > 0 ? 'danger' : 'secondary'}
                pill
              >
                {previewResult.errors.length} Error(s)
              </Badge>
            </div>

            {previewResult.errors.length === 0 ? (
              <Alert tone="success" title="Dry Run Passed">
                All {previewResult.validRows} row(s) passed validation and workspace policies. Click{' '}
                <strong>Commit Import</strong> to onboard them.
              </Alert>
            ) : (
              <div
                className="rounded-2 overflow-auto"
                style={{
                  border: '1px solid var(--danger-border)',
                  maxHeight: '14rem',
                }}
              >
                <table className="table table-sm mb-0 small">
                  <thead>
                    <tr>
                      <th>Row</th>
                      <th>Identifier</th>
                      <th>Validation Issue</th>
                    </tr>
                  </thead>
                  <tbody>
                    {previewResult.errors.map((err) => (
                      <tr key={`${err.rowNumber}-${err.identifier}`}>
                        <td className="fw-semibold">{err.rowNumber}</td>
                        <td className="font-monospace">{err.identifier || '—'}</td>
                        <td style={{ color: 'var(--danger-fg)' }}>{err.errorMessage}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>
    </Modal>
  );
};

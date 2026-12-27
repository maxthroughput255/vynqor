import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { Button } from '../Button/Button';
import { BulkImportModal, type BulkImportPreviewResult } from './BulkImportModal';

const meta: Meta<typeof BulkImportModal> = {
  title: 'HRMS & Workflows/BulkImportModal',
  component: BulkImportModal,
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof BulkImportModal>;

export const WithValidationErrors: Story = {
  render: () => {
    const [open, setOpen] = useState(true);
    const [file, setFile] = useState<File | null>(null);
    const preview: BulkImportPreviewResult = {
      dryRun: true,
      totalRows: 3,
      validRows: 2,
      importedCount: 0,
      errors: [
        {
          rowNumber: 3,
          identifier: 'EMP-9902',
          errorMessage: 'Unknown DepartmentCode "OPS".',
        },
      ],
    };

    return (
      <>
        <Button onClick={() => setOpen(true)}>Open Bulk Import</Button>
        <BulkImportModal
          open={open}
          onClose={() => setOpen(false)}
          file={file}
          onFileChange={setFile}
          previewResult={preview}
          onValidateDryRun={() => undefined}
          onCommitImport={() => setOpen(false)}
          onDownloadTemplate={() => undefined}
        />
      </>
    );
  },
};

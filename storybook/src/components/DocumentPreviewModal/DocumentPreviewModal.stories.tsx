import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { Button } from '../Button/Button';
import { DocumentPreviewModal } from './DocumentPreviewModal';

const meta: Meta<typeof DocumentPreviewModal> = {
  title: 'HRMS & Workflows/DocumentPreviewModal',
  component: DocumentPreviewModal,
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof DocumentPreviewModal>;

export const TextAndReviewFlow: Story = {
  render: () => {
    const [open, setOpen] = useState(true);
    const [verified, setVerified] = useState(false);

    return (
      <>
        <Button onClick={() => setOpen(true)}>Open Document Preview</Button>
        <DocumentPreviewModal
          open={open}
          onClose={() => setOpen(false)}
          title="Signed Offer Letter"
          fileName="offer-letter-summary.txt"
          contentType="text/plain"
          sizeBytes={2480}
          category="Offer Letter"
          employeeName="Aarav Mehta"
          expiresOn="2027-06-30"
          notes="Countersigned employment terms for Senior Frontend Engineer."
          statusBadge={
            verified
              ? { label: 'Verified', tone: 'success' }
              : { label: 'Pending Review', tone: 'warning' }
          }
          previewUrl={null}
          textPreview={
            'OceanSlate People Operations\nEmployment Offer Summary\n\nCandidate: Aarav Mehta\nRole: Senior Software Engineer\nStart Date: 2024-03-11\nLocation: Bengaluru\n\nSigned electronically by candidate and HR Director.'
          }
          canReview={!verified}
          onVerify={() => setVerified(true)}
          onReject={() => setVerified(false)}
          onDownload={() => undefined}
        />
      </>
    );
  },
};

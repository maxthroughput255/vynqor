import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { FileDropzone } from './FileDropzone';

const meta: Meta<typeof FileDropzone> = {
  title: 'Forms & Inputs/FileDropzone',
  component: FileDropzone,
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof FileDropzone>;

export const Interactive: Story = {
  render: () => {
    const [file, setFile] = useState<File | null>(null);
    return (
      <div style={{ maxWidth: 540 }}>
        <FileDropzone
          label="Upload Employment Document"
          accept=".pdf,.doc,.docx,.png,.jpg,.jpeg,.webp,.txt,.csv"
          file={file}
          onFileChange={setFile}
        />
      </div>
    );
  },
};

export const CompactWithError: Story = {
  render: () => {
    const [file, setFile] = useState<File | null>(null);
    return (
      <div style={{ maxWidth: 460 }}>
        <FileDropzone
          compact
          label="Compliance Certificate"
          file={file}
          onFileChange={setFile}
          error="Please attach a signed PDF before submitting."
        />
      </div>
    );
  },
};

import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { PipelineBoard, type PipelineCandidateCard } from './PipelineBoard';

const meta: Meta<typeof PipelineBoard> = {
  title: 'HRMS & Workflows/PipelineBoard',
  component: PipelineBoard,
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof PipelineBoard>;

const INITIAL: PipelineCandidateCard[] = [
  {
    id: '1',
    fullName: 'Nadia Benali',
    email: 'nadia@example.com',
    requisitionTitle: 'Senior Backend Engineer',
    departmentName: 'Engineering',
    stage: 'Interview',
    rating: 5,
    hasResume: true,
    notes: 'Strong distributed systems interview',
  },
  {
    id: '2',
    fullName: 'Liam Chen',
    email: 'liam@example.com',
    requisitionTitle: 'Product Designer',
    departmentName: 'Design',
    stage: 'Hired',
    rating: 5,
    notes: 'Offer accepted for Jan start',
  },
];

export const Interactive: Story = {
  render: () => {
    const [items, setItems] = useState(INITIAL);
    return (
      <PipelineBoard
        candidates={items}
        onMoveStage={(id, stage) =>
          setItems((prev) => prev.map((c) => (c.id === id ? { ...c, stage } : c)))
        }
        onConvertToEmployee={(cand) =>
          setItems((prev) =>
            prev.map((c) => (c.id === cand.id ? { ...c, convertedEmployeeId: 'emp-new' } : c))
          )
        }
      />
    );
  },
};

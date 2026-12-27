import type { Meta, StoryObj } from '@storybook/react-vite';
import { EmptyState, Skeleton, TableSkeleton } from './EmptyAndSkeleton';
import { Button } from '../Button/Button';

const meta: Meta<typeof EmptyState> = {
  title: 'Components/Empty & Loading States',
  component: EmptyState,
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof EmptyState>;

export const SkeletonAndEmptyState: Story = {
  render: () => (
    <div className="d-flex flex-column gap-4">
      <div>
        <div className="small fw-semibold mb-2">Table Loading Skeleton</div>
        <TableSkeleton rows={3} columns={4} />
      </div>

      <div className="d-flex align-items-center gap-3">
        <Skeleton width="3rem" circle />
        <div className="flex-grow-1 d-flex flex-column gap-2" style={{ maxWidth: '16rem' }}>
          <Skeleton size="sm" width="75%" animation="wave" />
          <Skeleton size="xs" width="50%" animation="wave" />
        </div>
      </div>

      <EmptyState
        title="No Pending Leave Requests"
        description="Your team is all caught up. Any new PTO or remote work requests submitted by direct reports will appear here."
        actions={
          <>
            <Button variant="solid" tone="primary">View Team Calendar</Button>
            <Button variant="outline" tone="secondary">Adjust Filters</Button>
          </>
        }
      />
    </div>
  ),
};

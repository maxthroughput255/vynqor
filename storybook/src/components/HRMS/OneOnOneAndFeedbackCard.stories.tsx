import type { Meta, StoryObj } from '@storybook/react';
import { OneOnOneAndFeedbackCard } from './OneOnOneAndFeedbackCard';

const meta: Meta<typeof OneOnOneAndFeedbackCard> = {
  title: 'HRMS/OneOnOneAndFeedbackCard',
  component: OneOnOneAndFeedbackCard,
  parameters: {
    docs: {
      description: {
        component:
          'Coaching 1-on-1 meeting notes card and 360-degree peer/upward feedback card.',
      },
    },
  },
};

export default meta;
type Story = StoryObj<typeof OneOnOneAndFeedbackCard>;

export const ManagerOneOnOne: Story = {
  args: {
    kind: 'OneOnOne',
    primaryName: 'Aarav Mehta',
    secondaryName: 'Kenji Sato',
    badgeText: 'Bi-weekly 1:1',
    dateOrCycle: '2026-12-29',
    rating: 4,
    headline: 'Agenda: Q1 Staff Engineer Roadmap & Architecture Mentorship',
    details: 'Action items: Finalize SSO RFC and pair on observability rollout.',
    status: 'Scheduled',
    onComplete: () => {},
  },
};

export const ConfidentialPeer360: Story = {
  args: {
    kind: 'Peer360',
    primaryName: 'Priya Nair',
    secondaryName: 'Nadia Khan',
    badgeText: 'Peer',
    dateOrCycle: 'FY 2026 Q4 · Peer',
    rating: 5,
    headline: 'Strengths: Crisp design system handoffs and rapid prototyping',
    details: 'Growth area: Share early Figma exploration workshops with backend API owners.',
    isAnonymous: true,
  },
};

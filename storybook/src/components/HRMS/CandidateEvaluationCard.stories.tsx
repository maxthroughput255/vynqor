import type { Meta, StoryObj } from '@storybook/react';
import { CandidateEvaluationCard } from './CandidateEvaluationCard';

const meta: Meta<typeof CandidateEvaluationCard> = {
  title: 'HRMS/CandidateEvaluationCard',
  component: CandidateEvaluationCard,
  parameters: {
    docs: {
      description: {
        component:
          'Unified ATS evaluation card for structured interview scorecards, CTC compensation offer breakup & e-acceptance, pre-boarding progress, and BGV verification tracking.',
      },
    },
  },
};

export default meta;
type Story = StoryObj<typeof CandidateEvaluationCard>;

export const FullOfferAndBgvPacket: Story = {
  args: {
    candidateName: 'Claire Dubois',
    roleTitle: 'Staff Product Designer',
    departmentName: 'Design',
    stage: 'Offer',
    scorecards: [
      {
        id: 'sc-1',
        roundName: 'Portfolio & Systems Deep Dive',
        interviewerName: 'Priya Nair',
        technicalScore: 5,
        communicationScore: 5,
        problemSolvingScore: 5,
        overallRating: 5,
        recommendation: 'Strong Hire',
        notes: 'Outstanding design systems craft and stakeholder clarity.',
      },
    ],
    offer: {
      id: 'off-1',
      annualCtc: 162000,
      baseSalary: 140000,
      variablePay: 14000,
      signingBonus: 8000,
      proposedJoiningDate: '2027-01-18',
      status: 'Sent',
      preBoardingProgressPercent: 60,
    },
    bgvChecks: [
      {
        id: 'bgv-1',
        checkType: 'Identity Verification',
        vendorName: 'Checkr Enterprise',
        status: 'Cleared',
        remarks: 'Passport matched',
      },
      {
        id: 'bgv-2',
        checkType: 'Prior Employment',
        vendorName: 'Checkr Enterprise',
        status: 'InProgress',
        remarks: 'Awaiting HR confirmation',
      },
    ],
  },
};

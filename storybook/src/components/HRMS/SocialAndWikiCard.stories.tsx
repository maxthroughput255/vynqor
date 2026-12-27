import type { Meta, StoryObj } from '@storybook/react';
import { SocialAndWikiCard } from './SocialAndWikiCard';

const meta: Meta<typeof SocialAndWikiCard> = {
  title: 'HRMS/SocialAndWikiCard',
  component: SocialAndWikiCard,
  parameters: {
    docs: {
      description: {
        component:
          'Multi-purpose card for social intranet milestones & reactions, HR knowledge base wiki articles, and document e-signature packets.',
      },
    },
  },
};

export default meta;
type Story = StoryObj<typeof SocialAndWikiCard>;

export const WorkAnniversaryPost: Story = {
  args: {
    kind: 'SocialPost',
    title: 'Aarav Mehta celebrates 3 Years at OceanSlate!',
    category: 'Work Anniversary',
    authorOrMeta: 'Engineering · Austin / Bengaluru',
    timestampLabel: 'Today',
    body: 'Thank you for leading platform reliability, design system architecture, and onboarding initiatives.',
    celebrateCount: 14,
    likeCount: 9,
  },
};

export const DocumentESignPacket: Story = {
  args: {
    kind: 'ESignPacket',
    title: '2027 Hybrid Work & Security Policy Acknowledgment',
    category: 'Policy Agreement',
    authorOrMeta: 'Signer: Aarav Mehta (aarav.mehta@oceanslate.io)',
    timestampLabel: 'Requested Dec 27',
    status: 'Pending Signature',
    body: 'Awaiting digital signature confirmation before compliance deadline.',
    primaryActionLabel: 'E-Sign Document',
  },
};

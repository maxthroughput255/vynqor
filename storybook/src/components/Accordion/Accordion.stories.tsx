import type { Meta, StoryObj } from '@storybook/react-vite';
import { Accordion } from './Accordion';

const sampleItems = [
  {
    id: 'bs6',
    title: 'What is new in Bootstrap 6.0?',
    defaultOpen: true,
    content:
      'Bootstrap 6.0 introduces CSS cascade layers, OKLCH color mixing, native light-dark() color modes, native <dialog> modals, <details> accordions, and new Avatar and Chip components.',
  },
  {
    id: 'palette',
    title: 'How is the 4-color palette mapped?',
    content:
      '#0F4C75 serves as Primary, #3282B8 as Secondary/Accent, #1B262C as Dark/Heading/Inverse, and #BBE1FA as Light Tint/Subtle surfaces.',
  },
  {
    id: 'inter',
    title: 'How is Inter loaded?',
    content:
      'Inter (weights 300–800) is bundled locally via @fontsource/inter and assigned to --body-font-family and --heading-font-family in Bootstrap 6 root tokens.',
  },
];

const meta: Meta<typeof Accordion> = {
  title: 'Components/Accordion',
  component: Accordion,
  tags: ['autodocs'],
  args: {
    items: sampleItems,
    variant: 'default',
    tone: 'primary',
    compact: false,
  },
};

export default meta;
type Story = StoryObj<typeof Accordion>;

export const Playground: Story = {};

export const GappedAndFlush: Story = {
  render: () => (
    <div className="d-flex flex-column gap-4" style={{ maxWidth: '40rem' }}>
      <div>
        <div className="small fw-semibold mb-2">Gapped Variant (.accordion-gap)</div>
        <Accordion items={sampleItems} variant="gap" tone="primary" exclusiveName="faq-gap" />
      </div>
      <div>
        <div className="small fw-semibold mb-2">Flush Compact Variant (.accordion-flush.accordion-sm)</div>
        <Accordion items={sampleItems} variant="flush" compact tone="secondary" />
      </div>
    </div>
  ),
};

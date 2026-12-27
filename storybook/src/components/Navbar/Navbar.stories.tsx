import type { Meta, StoryObj } from '@storybook/react-vite';
import { Navbar } from './Navbar';
import { Button } from '../Button/Button';
import { Avatar } from '../Avatar/Avatar';

const defaultLinks = [
  { label: 'Overview', href: '#overview', active: true },
  { label: 'Components', href: '#components' },
  { label: 'Tokens', href: '#tokens' },
  { label: 'Changelog', href: '#changelog', disabled: true },
];

const meta: Meta<typeof Navbar> = {
  title: 'Components/Navbar',
  component: Navbar,
  tags: ['autodocs'],
  args: {
    brand: 'OceanUI 6',
    links: defaultLinks,
    tone: 'primary',
    translucent: false,
  },
};

export default meta;
type Story = StoryObj<typeof Navbar>;

export const Playground: Story = {};

export const SurfaceTones: Story = {
  render: () => (
    <div className="d-flex flex-column gap-3">
      <Navbar
        brand="OceanUI"
        links={defaultLinks}
        tone="surface"
        actions={<Button size="sm">Get Started</Button>}
      />
      <Navbar
        brand="OceanUI (#0F4C75)"
        links={defaultLinks}
        tone="primary"
        actions={
          <div className="d-flex align-items-center gap-2">
            <Button size="sm" variant="subtle" tone="info">Docs</Button>
            <Avatar size="sm" initials="RD" tone="secondary" status="online" />
          </div>
        }
      />
      <Navbar
        brand="OceanUI (#1B262C)"
        links={defaultLinks}
        tone="inverse"
        actions={<Button size="sm" tone="secondary">Deploy</Button>}
      />
    </div>
  ),
};

export const SeasonalHeaderThemes: Story = {
  render: () => (
    <div className="d-flex flex-column gap-3">
      <Navbar
        brand="Vynqor · Winter Holiday"
        links={defaultLinks}
        tone="primary"
        headerTheme="christmas"
        actions={<Avatar size="sm" initials="ER" tone="secondary" status="online" />}
      />
      <Navbar
        brand="Vynqor · Festival of Lights"
        links={defaultLinks}
        tone="primary"
        headerTheme="diwali"
        actions={<Avatar size="sm" initials="RD" tone="secondary" status="online" />}
      />
      <Navbar
        brand="Vynqor · Northern Aurora"
        links={defaultLinks}
        tone="primary"
        headerTheme="aurora"
        actions={<Avatar size="sm" initials="AK" tone="secondary" status="online" />}
      />
      <Navbar
        brand="Vynqor · Geometric Blueprint"
        links={defaultLinks}
        tone="primary"
        headerTheme="geometric"
        actions={<Avatar size="sm" initials="NB" tone="secondary" status="online" />}
      />
    </div>
  ),
};

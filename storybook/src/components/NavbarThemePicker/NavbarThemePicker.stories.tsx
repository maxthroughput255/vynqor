import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { NavbarThemePicker } from './NavbarThemePicker';
import { Navbar } from '../Navbar/Navbar';
import { Avatar } from '../Avatar/Avatar';
import type { NavbarThemeKey } from '../../tokens/navbarThemes';

const meta: Meta<typeof NavbarThemePicker> = {
  title: 'Foundations/Navbar Theme Picker',
  component: NavbarThemePicker,
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof NavbarThemePicker>;

export const InteractiveSeasonalGallery: Story = {
  render: () => {
    const [theme, setTheme] = useState<NavbarThemeKey>('christmas');
    const [customImage, setCustomImage] = useState<string | null>(null);

    return (
      <div className="d-flex flex-column gap-4">
        <Navbar
          brand="Vynqor"
          tone="primary"
          headerTheme={theme}
          headerImageUrl={customImage}
          links={[
            { label: 'Overview', href: '#overview', active: true },
            { label: 'People', href: '#people' },
            { label: 'Payroll', href: '#payroll' },
          ]}
          actions={<Avatar size="sm" initials="ER" tone="secondary" status="online" />}
        />
        <NavbarThemePicker
          value={theme}
          customImageUrl={customImage}
          onChange={setTheme}
          onCustomImageChange={setCustomImage}
        />
      </div>
    );
  },
};

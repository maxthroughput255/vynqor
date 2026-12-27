import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { LayoutDashboard, Users } from 'lucide-react';
import { SidebarNav } from './SidebarNav';

describe('SidebarNav', () => {
  const sections = [
    {
      title: 'Workforce',
      items: [
        {
          id: 'overview',
          label: 'Analytics Overview',
          icon: <LayoutDashboard size={18} />,
          active: true,
        },
        {
          id: 'employees',
          label: 'Employees Grid',
          icon: <Users size={18} />,
          badge: 42,
          active: false,
        },
      ],
    },
  ];

  it('toggles between expanded and collapsed states and swaps footer', () => {
    const onCollapsedChange = vi.fn();
    render(
      <SidebarNav
        collapsible
        onCollapsedChange={onCollapsedChange}
        sections={sections}
        footer={<div>Full Footer Profile</div>}
        collapsedFooter={<div>Mini Avatar</div>}
      />
    );

    expect(screen.getByText('Analytics Overview')).toBeInTheDocument();
    expect(screen.getByText('Full Footer Profile')).toBeInTheDocument();
    expect(screen.queryByText('Mini Avatar')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Collapse navigation drawer' }));
    expect(onCollapsedChange).toHaveBeenCalledWith(true);
    expect(screen.queryByText('Analytics Overview')).not.toBeInTheDocument();
    expect(screen.getByText('Mini Avatar')).toBeInTheDocument();
  });

  it('renders floating tooltip on hover when collapsed', () => {
    render(<SidebarNav collapsible collapsed sections={sections} />);

    const empButton = screen.getByRole('button', { name: 'Employees Grid (42)' });
    fireEvent.mouseEnter(empButton);

    const tooltip = screen.getByRole('tooltip');
    expect(tooltip).toHaveTextContent('Employees Grid');
    expect(tooltip).toHaveTextContent('42');

    fireEvent.mouseLeave(empButton);
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });
});

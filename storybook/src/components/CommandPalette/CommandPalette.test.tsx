import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { CommandPalette, type CommandPaletteItem } from './CommandPalette';

describe('CommandPalette', () => {
  it('filters items and supports keyboard navigation + Enter selection', () => {
    const onClose = vi.fn();
    const onSelectOverview = vi.fn();
    const onSelectPayroll = vi.fn();

    const items: CommandPaletteItem[] = [
      {
        id: 'overview',
        group: 'Navigation',
        title: 'Analytics Overview',
        subtitle: 'Workforce KPIs',
        onSelect: onSelectOverview,
      },
      {
        id: 'payroll',
        group: 'Navigation',
        title: 'Payroll & Payslips',
        subtitle: 'Monthly salary batches',
        onSelect: onSelectPayroll,
      },
    ];

    render(<CommandPalette open onClose={onClose} items={items} />);

    const input = screen.getByRole('textbox');
    fireEvent.change(input, { target: { value: 'pay' } });

    expect(screen.queryByText('Analytics Overview')).not.toBeInTheDocument();
    expect(screen.getByText('Payroll & Payslips')).toBeInTheDocument();

    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onSelectPayroll).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('closes on Escape and shows empty text when nothing matches', () => {
    const onClose = vi.fn();
    render(
      <CommandPalette
        open
        onClose={onClose}
        items={[
          {
            id: 'emp',
            group: 'Navigation',
            title: 'Employees Grid',
            onSelect: vi.fn(),
          },
        ]}
      />
    );

    const input = screen.getByRole('textbox');
    fireEvent.change(input, { target: { value: 'zzzzz' } });
    expect(screen.getByText('No matching shortcuts, modules, or records found.')).toBeInTheDocument();

    fireEvent.keyDown(input, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

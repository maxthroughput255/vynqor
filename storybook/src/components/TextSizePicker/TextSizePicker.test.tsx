import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { TEXT_SIZE_CATALOG } from '../../tokens/textSizes';
import { TextSizePicker } from './TextSizePicker';

describe('TextSizePicker', () => {
  it('renders only curated SaaS text size presets without freeform inputs', () => {
    const handleChange = vi.fn();
    render(<TextSizePicker defaultValue="standard" applyGlobally onChange={handleChange} />);

    const radios = screen.getAllByRole('radio');
    expect(radios).toHaveLength(TEXT_SIZE_CATALOG.length);
    expect(screen.queryByRole('spinbutton')).toBeNull();
    expect(screen.queryByRole('slider')).toBeNull();

    fireEvent.click(screen.getByRole('radio', { name: /Comfortable/i }));
    expect(handleChange).toHaveBeenCalledWith(
      'comfortable',
      expect.objectContaining({ key: 'comfortable', bodyPx: 15 })
    );
    expect(document.documentElement.getAttribute('data-text-size')).toBe('comfortable');
    expect(document.documentElement.style.getPropertyValue('--body-font-size')).toBe('0.9375rem');
  });

  it('supports compact segmented preset switcher', () => {
    const handleChange = vi.fn();
    render(<TextSizePicker variant="segmented" defaultValue="standard" onChange={handleChange} />);

    fireEvent.click(screen.getByRole('radio', { name: /Compact/i }));
    expect(handleChange).toHaveBeenCalledWith(
      'compact',
      expect.objectContaining({ key: 'compact', bodyPx: 13 })
    );
  });
});

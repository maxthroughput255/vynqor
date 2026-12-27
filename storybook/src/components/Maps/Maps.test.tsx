import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { TimezoneCoverageMap } from './TimezoneCoverageMap';

describe('Maps components', () => {
  it('computes hub overlap count and supports clicking UTC hour headers on TimezoneCoverageMap', () => {
    const onSelect = vi.fn();
    render(
      <TimezoneCoverageMap
        highlightUtcHour={14}
        onSelectUtcHour={onSelect}
        hubs={[
          { id: 'nyc', city: 'New York', country: 'US', utcOffset: -5, headcount: 5 },
          { id: 'ldn', city: 'London', country: 'UK', utcOffset: 0, headcount: 4 },
          { id: 'blr', city: 'Bengaluru', country: 'IN', utcOffset: 5.5, headcount: 6 },
        ]}
      />
    );

    expect(screen.getByText('2/3 hubs online @ 14:00 UTC')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Select 10:00 UTC' }));
    expect(onSelect).toHaveBeenCalledWith(10);
  });
});

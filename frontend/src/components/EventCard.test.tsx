import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { inDays, makeEvent } from '../test/fixtures';
import { EventCard } from './EventCard';

describe('EventCard', () => {
  it('shows the key event details', () => {
    render(<EventCard event={makeEvent()} onBook={vi.fn()} />);

    expect(screen.getByRole('heading', { name: 'Rock Night' })).toBeInTheDocument();
    expect(screen.getByText('NSCI Dome, Mumbai')).toBeInTheDocument();
    expect(screen.getByText(/concert/i)).toBeInTheDocument();
    expect(screen.getByText('₹1,499.50')).toBeInTheDocument();
    expect(screen.getByText('40 seats left')).toBeInTheDocument();
  });

  it('calls onBook with the event when Book is clicked', async () => {
    const onBook = vi.fn();
    const event = makeEvent();
    render(<EventCard event={event} onBook={onBook} />);

    await userEvent.click(screen.getByRole('button', { name: /book/i }));

    expect(onBook).toHaveBeenCalledWith(event);
  });

  it('disables booking and says why when the event is sold out', () => {
    render(<EventCard event={makeEvent({ seatsAvailable: 0 })} onBook={vi.fn()} />);

    expect(screen.getByRole('button', { name: /sold out/i })).toBeDisabled();
  });

  it('disables booking once the event has started', () => {
    render(<EventCard event={makeEvent({ startsAt: inDays(-1) })} onBook={vi.fn()} />);

    expect(screen.getByRole('button', { name: /event has started/i })).toBeDisabled();
  });

  it('warns when only a few seats are left', () => {
    render(<EventCard event={makeEvent({ seatsAvailable: 3 })} onBook={vi.fn()} />);

    expect(screen.getByText('Only 3 left')).toBeInTheDocument();
  });
});

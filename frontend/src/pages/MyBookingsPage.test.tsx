import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../api/client';
import { bookingsApi } from '../api/endpoints';
import { inDays, makeBooking } from '../test/fixtures';
import { renderWithProviders } from '../test/renderWithProviders';
import MyBookingsPage from './MyBookingsPage';

vi.mock('../api/endpoints', () => ({ bookingsApi: { mine: vi.fn(), cancel: vi.fn() } }));

const upcoming = makeBooking({
  id: 'b1',
  tickets: 2,
  totalPrice: 2999,
  canCancel: true,
  event: { id: 'e1', code: 'ROCK', name: 'Rock Night', venue: 'Mumbai', category: 'CONCERT', startsAt: inDays(5) },
});
const past = makeBooking({
  id: 'b2',
  canCancel: false,
  event: { id: 'e2', code: 'OLD', name: 'Old Gig', venue: 'Pune', category: 'CONCERT', startsAt: inDays(-3) },
});
const cancelled = makeBooking({
  id: 'b3',
  status: 'CANCELLED',
  cancelledAt: inDays(-1),
  canCancel: false,
  event: { id: 'e3', code: 'PLAY', name: 'Hamlet', venue: 'Delhi', category: 'THEATRE', startsAt: inDays(9) },
});

const rowFor = (name: string) => screen.getByRole('heading', { name }).closest('li')!;

beforeEach(() => {
  vi.mocked(bookingsApi.mine).mockReset().mockResolvedValue({ bookings: [upcoming, past, cancelled] });
  vi.mocked(bookingsApi.cancel).mockReset();
});

describe('MyBookingsPage', () => {
  it("lists the user's bookings with tickets, total and status", async () => {
    renderWithProviders(<MyBookingsPage />, { route: '/bookings' });

    const row = (await screen.findByRole('heading', { name: 'Rock Night' })).closest('li')!;
    expect(within(row).getByText('2 tickets')).toBeInTheDocument();
    expect(within(row).getByText('₹2,999')).toBeInTheDocument();
    expect(within(row).getByText('Confirmed')).toBeInTheDocument();
    expect(within(rowFor('Hamlet')).getByText('Cancelled')).toBeInTheDocument();
  });

  it('only offers Cancel on bookings that can still be cancelled', async () => {
    renderWithProviders(<MyBookingsPage />, { route: '/bookings' });
    await screen.findByRole('heading', { name: 'Rock Night' });

    expect(within(rowFor('Rock Night')).getByRole('button', { name: /cancel booking/i })).toBeEnabled();
    expect(within(rowFor('Old Gig')).queryByRole('button', { name: /cancel booking/i })).toBeNull();
    expect(within(rowFor('Hamlet')).queryByRole('button', { name: /cancel booking/i })).toBeNull();
  });

  it('cancels after confirmation and shows the booking as cancelled', async () => {
    vi.mocked(bookingsApi.cancel).mockResolvedValue({
      booking: { ...upcoming, status: 'CANCELLED', canCancel: false, cancelledAt: new Date().toISOString() },
    });
    renderWithProviders(<MyBookingsPage />, { route: '/bookings' });
    await screen.findByRole('heading', { name: 'Rock Night' });

    await userEvent.click(within(rowFor('Rock Night')).getByRole('button', { name: /cancel booking/i }));
    const dialog = screen.getByRole('dialog', { name: /cancel this booking/i });
    await userEvent.click(within(dialog).getByRole('button', { name: /yes, cancel/i }));

    expect(bookingsApi.cancel).toHaveBeenCalledWith('b1');
    expect(await within(rowFor('Rock Night')).findByText('Cancelled')).toBeInTheDocument();
    expect(within(rowFor('Rock Night')).queryByRole('button', { name: /cancel booking/i })).toBeNull();
    expect(screen.getByText(/booking cancelled/i)).toBeInTheDocument();
  });

  it('keeps the booking and shows why if cancelling fails', async () => {
    vi.mocked(bookingsApi.cancel).mockRejectedValue(
      new ApiError(409, 'EVENT_ALREADY_STARTED', 'Bookings cannot be cancelled after the event has started'),
    );
    renderWithProviders(<MyBookingsPage />, { route: '/bookings' });
    await screen.findByRole('heading', { name: 'Rock Night' });

    await userEvent.click(within(rowFor('Rock Night')).getByRole('button', { name: /cancel booking/i }));
    await userEvent.click(screen.getByRole('button', { name: /yes, cancel/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/cannot be cancelled after the event has started/i);
    expect(within(rowFor('Rock Night')).getByText('Confirmed')).toBeInTheDocument();
  });

  it('shows an empty state with a link to browse events', async () => {
    vi.mocked(bookingsApi.mine).mockResolvedValue({ bookings: [] });
    renderWithProviders(<MyBookingsPage />, { route: '/bookings' });

    expect(await screen.findByText(/no bookings yet/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /browse events/i })).toHaveAttribute('href', '/');
  });

  it('filters bookings with Upcoming, Past and Cancelled tabs that show counts', async () => {
    renderWithProviders(<MyBookingsPage />, { route: '/bookings' });
    await screen.findByRole('heading', { name: 'Rock Night' });
    const tabs = screen.getByRole('tablist', { name: /filter bookings/i });

    expect(within(tabs).getByRole('tab', { name: /all/i })).toHaveAttribute('aria-selected', 'true');
    expect(within(tabs).getByRole('tab', { name: /all/i })).toHaveTextContent('3');

    const showsOnly = async (visible: string) => {
      for (const name of ['Rock Night', 'Old Gig', 'Hamlet']) {
        if (name === visible) expect(screen.getByRole('heading', { name })).toBeInTheDocument();
        else await waitFor(() => expect(screen.queryByRole('heading', { name })).not.toBeInTheDocument());
      }
    };

    await userEvent.click(within(tabs).getByRole('tab', { name: /upcoming/i }));
    expect(within(tabs).getByRole('tab', { name: /upcoming/i })).toHaveAttribute('aria-selected', 'true');
    await showsOnly('Rock Night');

    await userEvent.click(within(tabs).getByRole('tab', { name: /past/i }));
    await showsOnly('Old Gig');

    await userEvent.click(within(tabs).getByRole('tab', { name: /cancelled/i }));
    await showsOnly('Hamlet');
  });
});
describe('MyBookingsPage tabs keyboard support', () => {
  it('moves between tabs with the arrow keys and keeps only the selected tab in the Tab order', async () => {
    renderWithProviders(<MyBookingsPage />);
    const tabs = await screen.findByRole('tablist', { name: /filter bookings/i });
    const all = within(tabs).getByRole('tab', { name: /all/i });
    const upcomingTab = within(tabs).getByRole('tab', { name: /upcoming/i });
    const cancelledTab = within(tabs).getByRole('tab', { name: /cancelled/i });

    expect(all).toHaveAttribute('tabindex', '0');
    expect(upcomingTab).toHaveAttribute('tabindex', '-1');

    all.focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(upcomingTab).toHaveFocus();
    expect(upcomingTab).toHaveAttribute('aria-selected', 'true');

    await userEvent.keyboard('{ArrowLeft}{ArrowLeft}');
    expect(cancelledTab).toHaveFocus();
    expect(cancelledTab).toHaveAttribute('aria-selected', 'true');
  });

  it('labels the list as the panel of the selected tab', async () => {
    renderWithProviders(<MyBookingsPage />);
    await screen.findByRole('tablist', { name: /filter bookings/i });

    expect(screen.getByRole('tabpanel', { name: /all/i })).toBeInTheDocument();
  });
});

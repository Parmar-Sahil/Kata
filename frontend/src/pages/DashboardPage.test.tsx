import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { eventsApi } from '../api/endpoints';
import { makeBooking, makeEvent } from '../test/fixtures';
import { renderWithProviders } from '../test/renderWithProviders';
import DashboardPage from './DashboardPage';

vi.mock('../api/endpoints', () => ({
  eventsApi: { listUpcoming: vi.fn(), search: vi.fn(), book: vi.fn() },
}));

const rock = makeEvent({ id: 'e1', name: 'Rock Night', seatsAvailable: 10, ticketPrice: 500 });
const conf = makeEvent({ id: 'e2', name: 'React Conf', category: 'CONFERENCE' });

beforeEach(() => {
  vi.mocked(eventsApi.listUpcoming).mockReset().mockResolvedValue({ events: [rock, conf] });
  vi.mocked(eventsApi.search).mockReset();
  vi.mocked(eventsApi.book).mockReset();
});

describe('DashboardPage', () => {
  it('lists upcoming events', async () => {
    renderWithProviders(<DashboardPage />);

    expect(await screen.findByRole('heading', { name: 'Rock Night' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'React Conf' })).toBeInTheDocument();
  });

  it('searches with the chosen filters', async () => {
    vi.mocked(eventsApi.search).mockResolvedValue({ events: [conf] });
    renderWithProviders(<DashboardPage />);
    await screen.findByRole('heading', { name: 'Rock Night' });

    await userEvent.type(screen.getByLabelText(/search events/i), 'react');
    await userEvent.selectOptions(screen.getByLabelText(/category/i), 'CONFERENCE');
    await userEvent.type(screen.getByLabelText(/max price/i), '5000');
    await userEvent.click(screen.getByRole('button', { name: /^search$/i }));

    await waitFor(() =>
      expect(eventsApi.search).toHaveBeenCalledWith(
        expect.objectContaining({ name: 'react', category: 'CONFERENCE', maxPrice: '5000' }),
      ),
    );
    expect(await screen.findByText('1 event found')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Rock Night' })).not.toBeInTheDocument();
  });

  it('shows a friendly empty state when nothing matches', async () => {
    vi.mocked(eventsApi.search).mockResolvedValue({ events: [] });
    renderWithProviders(<DashboardPage />);
    await screen.findByRole('heading', { name: 'Rock Night' });

    await userEvent.type(screen.getByLabelText(/search events/i), 'zzz');
    await userEvent.click(screen.getByRole('button', { name: /^search$/i }));

    expect(await screen.findByText(/no events match/i)).toBeInTheDocument();
  });

  it('books tickets and updates the seats shown on the card', async () => {
    vi.mocked(eventsApi.book).mockResolvedValue({ booking: makeBooking({ tickets: 2 }) });
    renderWithProviders(<DashboardPage />);
    const card = (await screen.findByRole('heading', { name: 'Rock Night' })).closest('article')!;

    await userEvent.click(within(card).getByRole('button', { name: /book/i }));
    await userEvent.click(screen.getByRole('button', { name: /add a ticket/i }));
    await userEvent.click(screen.getByRole('button', { name: /confirm booking/i }));

    expect(await within(card).findByText('8 seats left')).toBeInTheDocument();
    expect(screen.getByText(/booked 2 tickets/i)).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('shows an error if events cannot be loaded', async () => {
    vi.mocked(eventsApi.listUpcoming).mockRejectedValue(new Error('down'));
    renderWithProviders(<DashboardPage />);

    expect(await screen.findByRole('alert')).toHaveTextContent(/could not load events/i);
  });
});

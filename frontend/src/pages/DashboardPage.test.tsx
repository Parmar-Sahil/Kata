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
    await userEvent.click(screen.getByRole('combobox', { name: /category/i }));
    await userEvent.click(screen.getByRole('option', { name: 'Conference' }));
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

  it('filters by category with one tap on a chip, and "All" resets it', async () => {
    vi.mocked(eventsApi.search).mockResolvedValue({ events: [conf] });
    renderWithProviders(<DashboardPage />);
    await screen.findByRole('heading', { name: 'Rock Night' });
    const chips = screen.getByRole('group', { name: /quick filters/i });

    await userEvent.click(within(chips).getByRole('button', { name: 'Conference' }));

    await waitFor(() =>
      expect(eventsApi.search).toHaveBeenCalledWith(expect.objectContaining({ category: 'CONFERENCE' })),
    );
    expect(within(chips).getByRole('button', { name: 'Conference' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('combobox', { name: /category/i })).toHaveTextContent('Conference');

    await userEvent.click(within(chips).getByRole('button', { name: 'All' }));

    await waitFor(() => expect(eventsApi.listUpcoming).toHaveBeenCalledTimes(2));
    expect(within(chips).getByRole('button', { name: 'All' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('shows skeleton cards while events are loading', () => {
    vi.mocked(eventsApi.listUpcoming).mockReturnValue(new Promise(() => {}));
    renderWithProviders(<DashboardPage />);

    expect(screen.getByRole('status', { name: /loading events/i })).toBeInTheDocument();
    expect(screen.getAllByTestId('event-skeleton').length).toBeGreaterThan(0);
  });
});
describe('DashboardPage search timing', () => {
  it('searches by itself shortly after the user stops typing', async () => {
    vi.mocked(eventsApi.search).mockResolvedValue({ events: [conf] });
    renderWithProviders(<DashboardPage />);
    await screen.findByRole('heading', { name: 'Rock Night' });

    await userEvent.type(screen.getByLabelText(/search events/i), 'react');

    await waitFor(() => expect(eventsApi.search).toHaveBeenCalledTimes(1));
    expect(eventsApi.search).toHaveBeenCalledWith(expect.objectContaining({ name: 'react' }));
    expect(await screen.findByText('Search results')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Rock Night' })).not.toBeInTheDocument();
  });

  it('shows the latest search even if an older, slower one finishes last', async () => {
    let finishSlow: (value: { events: (typeof rock)[] }) => void = () => {};
    vi.mocked(eventsApi.search)
      .mockImplementationOnce(() => new Promise((resolve) => (finishSlow = resolve)))
      .mockResolvedValueOnce({ events: [conf] });
    renderWithProviders(<DashboardPage />);
    await screen.findByRole('heading', { name: 'Rock Night' });
    const box = screen.getByLabelText(/search events/i);

    await userEvent.type(box, 'rock{Enter}');
    await userEvent.clear(box);
    await userEvent.type(box, 'react{Enter}');
    expect(await screen.findByRole('heading', { name: 'React Conf' })).toBeInTheDocument();

    finishSlow({ events: [rock] });

    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(screen.queryByRole('heading', { name: 'Rock Night' })).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'React Conf' })).toBeInTheDocument();
  });
});

import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../api/client';
import { eventsApi } from '../api/endpoints';
import { makeEvent } from '../test/fixtures';
import { demoAdmin, fakeAuth, renderWithProviders } from '../test/renderWithProviders';
import AdminEventsPage from './AdminEventsPage';

vi.mock('../api/endpoints', () => ({
  eventsApi: {
    listUpcoming: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
    addSeats: vi.fn(),
  },
}));

const rock = makeEvent({ id: 'e1', code: 'ROCK-1', name: 'Rock Night', seatsAvailable: 10, ticketPrice: 500 });

const renderPage = () =>
  renderWithProviders(<AdminEventsPage />, { route: '/admin', auth: fakeAuth({ user: demoAdmin }) });

const rowFor = (name: string) => screen.getByRole('cell', { name }).closest('tr')!;

/** The 1st of the month after next (YYYY-MM-DD): always in the future, and only two calendar pages away. */
const soon = (() => {
  const d = new Date();
  d.setDate(1);
  d.setMonth(d.getMonth() + 2);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`;
})();

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** Opens the date picker, pages forward to the month and clicks the day (date is YYYY-MM-DD). */
async function pickDate(dialog: HTMLElement, date: string) {
  const [year, month, day] = date.split('-').map(Number);
  await userEvent.click(within(dialog).getByRole('button', { name: /^date/i }));
  const calendar = screen.getByRole('dialog', { name: /choose a date/i });
  for (let i = 0; i < 120 && !within(calendar).queryByText(`${MONTHS[month - 1]} ${year}`); i++) {
    await userEvent.click(within(calendar).getByRole('button', { name: /next month/i }));
  }
  await userEvent.click(within(calendar).getByRole('button', { name: `${day} ${MONTHS[month - 1]} ${year}` }));
}

async function pickOption(dialog: HTMLElement, label: string, option: string) {
  await userEvent.click(within(dialog).getByRole('combobox', { name: new RegExp(`^${label}`, 'i') }));
  await userEvent.click(screen.getByRole('option', { name: option }));
}

async function fillEventForm(values: Partial<Record<string, string>>) {
  const dialog = screen.getByRole('dialog', { name: /event/i });
  for (const [label, value] of Object.entries(values)) {
    if (label === 'Date') await pickDate(dialog, value!);
    else if (label === 'Time' || label === 'Category') await pickOption(dialog, label, value!);
    else {
      const field = within(dialog).getByLabelText(new RegExp(`^${label}`, 'i'));
      await userEvent.clear(field);
      await userEvent.type(field, value!);
    }
  }
}

beforeEach(() => {
  vi.mocked(eventsApi.listUpcoming).mockReset().mockResolvedValue({ events: [rock] });
  for (const fn of [eventsApi.create, eventsApi.update, eventsApi.remove, eventsApi.addSeats]) {
    vi.mocked(fn).mockReset();
  }
});

describe('AdminEventsPage', () => {
  it('lists events with their code, seats and price', async () => {
    renderPage();

    const row = (await screen.findByRole('cell', { name: 'Rock Night' })).closest('tr')!;
    expect(within(row).getByText('ROCK-1')).toBeInTheDocument();
    expect(within(row).getByText('10')).toBeInTheDocument();
    expect(within(row).getByText('₹500')).toBeInTheDocument();
  });

  it('validates the new-event form before calling the API', async () => {
    renderPage();
    await screen.findByRole('cell', { name: 'Rock Night' });

    await userEvent.click(screen.getByRole('button', { name: /new event/i }));
    await fillEventForm({ 'Seats available': '2.5' });
    await userEvent.click(screen.getByRole('button', { name: /create event/i }));

    expect(screen.getByText('Name is required')).toBeInTheDocument();
    expect(screen.getByText('Seats must be a whole number of 0 or more')).toBeInTheDocument();
    expect(eventsApi.create).not.toHaveBeenCalled();
  });

  it('creates an event and adds it to the table', async () => {
    const created = makeEvent({ id: 'e2', code: 'JAZZ-1', name: 'Jazz Evening' });
    vi.mocked(eventsApi.create).mockResolvedValue({ event: created });
    renderPage();
    await screen.findByRole('cell', { name: 'Rock Night' });

    await userEvent.click(screen.getByRole('button', { name: /new event/i }));
    await fillEventForm({
      'Event code': 'jazz-1',
      Name: 'Jazz Evening',
      Venue: 'Blue Frog, Mumbai',
      Category: 'Concert',
      Date: soon,
      Time: '7:30 pm',
      'Ticket price': '799.50',
      'Seats available': '120',
    });
    await userEvent.click(screen.getByRole('button', { name: /create event/i }));

    expect(eventsApi.create).toHaveBeenCalledWith({
      code: 'JAZZ-1',
      name: 'Jazz Evening',
      venue: 'Blue Frog, Mumbai',
      category: 'CONCERT',
      startsAt: new Date(`${soon}T19:30`).toISOString(),
      ticketPrice: 799.5,
      seatsAvailable: 120,
    });
    expect(await screen.findByRole('cell', { name: 'Jazz Evening' })).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('shows a duplicate event code error on the code field', async () => {
    vi.mocked(eventsApi.create).mockRejectedValue(
      new ApiError(409, 'DUPLICATE_EVENT_CODE', 'An event with code ROCK-1 already exists'),
    );
    renderPage();
    await screen.findByRole('cell', { name: 'Rock Night' });

    await userEvent.click(screen.getByRole('button', { name: /new event/i }));
    await fillEventForm({
      'Event code': 'ROCK-1',
      Name: 'Copy',
      Venue: 'Pune',
      Date: soon,
      Time: '7:30 pm',
      'Ticket price': '100',
      'Seats available': '10',
    });
    await userEvent.click(screen.getByRole('button', { name: /create event/i }));

    expect(await screen.findByText('An event with code ROCK-1 already exists')).toBeInTheDocument();
    expect(screen.getByLabelText(/^event code/i)).toHaveAttribute('aria-invalid', 'true');
  });

  it('edits an event using a form pre-filled with its details', async () => {
    vi.mocked(eventsApi.update).mockResolvedValue({ event: { ...rock, name: 'Rock Night II' } });
    renderPage();
    await screen.findByRole('cell', { name: 'Rock Night' });

    await userEvent.click(within(rowFor('Rock Night')).getByRole('button', { name: /edit/i }));
    expect(screen.getByLabelText(/^name/i)).toHaveValue('Rock Night');
    await fillEventForm({ Name: 'Rock Night II' });
    await userEvent.click(screen.getByRole('button', { name: /save changes/i }));

    expect(eventsApi.update).toHaveBeenCalledWith('e1', expect.objectContaining({ name: 'Rock Night II' }));
    expect(await screen.findByRole('cell', { name: 'Rock Night II' })).toBeInTheDocument();
  });

  it('deletes an event after confirmation', async () => {
    vi.mocked(eventsApi.remove).mockResolvedValue(undefined);
    renderPage();
    await screen.findByRole('cell', { name: 'Rock Night' });

    await userEvent.click(within(rowFor('Rock Night')).getByRole('button', { name: /delete/i }));
    await userEvent.click(screen.getByRole('button', { name: /yes, delete/i }));

    expect(eventsApi.remove).toHaveBeenCalledWith('e1');
    expect(screen.queryByRole('cell', { name: 'Rock Night' })).not.toBeInTheDocument();
  });

  it('explains when an event cannot be deleted because it has bookings', async () => {
    vi.mocked(eventsApi.remove).mockRejectedValue(
      new ApiError(409, 'EVENT_HAS_BOOKINGS', 'This event has confirmed bookings and cannot be deleted'),
    );
    renderPage();
    await screen.findByRole('cell', { name: 'Rock Night' });

    await userEvent.click(within(rowFor('Rock Night')).getByRole('button', { name: /delete/i }));
    await userEvent.click(screen.getByRole('button', { name: /yes, delete/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/has confirmed bookings/i);
    expect(screen.getByRole('cell', { name: 'Rock Night' })).toBeInTheDocument();
  });

  it('adds seats to an event', async () => {
    vi.mocked(eventsApi.addSeats).mockResolvedValue({ event: { ...rock, seatsAvailable: 60 } });
    renderPage();
    await screen.findByRole('cell', { name: 'Rock Night' });

    await userEvent.click(within(rowFor('Rock Night')).getByRole('button', { name: /add seats/i }));
    await userEvent.type(screen.getByLabelText(/seats to add/i), '50');
    await userEvent.click(screen.getByRole('button', { name: /^add 50 seats$/i }));

    expect(eventsApi.addSeats).toHaveBeenCalledWith('e1', 50);
    expect(await within(rowFor('Rock Night')).findByText('60')).toBeInTheDocument();
  });

});

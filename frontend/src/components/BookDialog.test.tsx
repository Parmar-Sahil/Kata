import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../api/client';
import { eventsApi } from '../api/endpoints';
import { makeBooking, makeEvent } from '../test/fixtures';
import { BookDialog } from './BookDialog';

vi.mock('../api/endpoints', () => ({ eventsApi: { book: vi.fn() } }));

beforeEach(() => {
  vi.mocked(eventsApi.book).mockReset();
});

const renderDialog = (seatsAvailable = 3) => {
  const onBooked = vi.fn();
  const onClose = vi.fn();
  const event = makeEvent({ ticketPrice: 500, seatsAvailable });
  render(<BookDialog event={event} onBooked={onBooked} onClose={onClose} />);
  return { event, onBooked, onClose };
};

describe('BookDialog', () => {
  it('starts at 1 ticket and shows the total', () => {
    renderDialog();

    expect(screen.getByRole('dialog', { name: /book tickets/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/number of tickets/i)).toHaveValue(1);
    expect(screen.getByTestId('total')).toHaveTextContent('₹500');
  });

  it('updates the total as the ticket count changes', async () => {
    renderDialog();

    await userEvent.click(screen.getByRole('button', { name: /add a ticket/i }));

    expect(screen.getByLabelText(/number of tickets/i)).toHaveValue(2);
    expect(screen.getByTestId('total')).toHaveTextContent('₹1,000');
  });

  it('does not allow more tickets than seats available', async () => {
    renderDialog(2);
    const add = screen.getByRole('button', { name: /add a ticket/i });

    await userEvent.click(add);

    expect(screen.getByLabelText(/number of tickets/i)).toHaveValue(2);
    expect(add).toBeDisabled();
  });

  it('does not allow fewer than 1 ticket', () => {
    renderDialog();

    expect(screen.getByRole('button', { name: /remove a ticket/i })).toBeDisabled();
  });

  it('books the chosen number of tickets and reports the booking', async () => {
    const booking = makeBooking({ tickets: 2 });
    vi.mocked(eventsApi.book).mockResolvedValue({ booking });
    const { event, onBooked } = renderDialog();

    await userEvent.click(screen.getByRole('button', { name: /add a ticket/i }));
    await userEvent.click(screen.getByRole('button', { name: /confirm booking/i }));

    expect(eventsApi.book).toHaveBeenCalledWith(event.id, 2);
    expect(onBooked).toHaveBeenCalledWith(booking);
  });

  it('shows the server error if the booking is rejected', async () => {
    vi.mocked(eventsApi.book).mockRejectedValue(
      new ApiError(409, 'NOT_ENOUGH_SEATS', 'Only 1 seat left for this event'),
    );
    const { onBooked } = renderDialog();

    await userEvent.click(screen.getByRole('button', { name: /confirm booking/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Only 1 seat left for this event');
    expect(onBooked).not.toHaveBeenCalled();
  });

  it('closes on Cancel', async () => {
    const { onClose } = renderDialog();

    await userEvent.click(screen.getByRole('button', { name: /^cancel$/i }));

    expect(onClose).toHaveBeenCalled();
  });
});

describe('BookDialog ticket input', () => {
  it('lets the user clear the box and type a new number', async () => {
    renderDialog(40);
    const input = screen.getByLabelText(/number of tickets/i);

    await userEvent.clear(input);
    await userEvent.type(input, '5');

    expect(input).toHaveValue(5);
    expect(screen.getByTestId('total')).toHaveTextContent('₹2,500');
  });

  it('caps a booking at 10 tickets even when more seats are left', async () => {
    renderDialog(40);
    const input = screen.getByLabelText(/number of tickets/i);

    expect(screen.getByText(/max 10 per booking/i)).toBeInTheDocument();
    await userEvent.clear(input);
    await userEvent.type(input, '25');
    await userEvent.tab();

    expect(input).toHaveValue(10);
    expect(screen.getByRole('button', { name: /add a ticket/i })).toBeDisabled();
  });

  it('goes back to 1 if the box is left empty', async () => {
    renderDialog(40);
    const input = screen.getByLabelText(/number of tickets/i);

    await userEvent.clear(input);
    await userEvent.tab();

    expect(input).toHaveValue(1);
  });

  it('does not let the user confirm while the box is empty', async () => {
    renderDialog(40);

    await userEvent.clear(screen.getByLabelText(/number of tickets/i));

    expect(screen.getByRole('button', { name: /confirm booking/i })).toBeDisabled();
  });
});

describe('BookDialog keyboard entry', () => {
  it('replaces the starting 1 when the user just types a number after opening', async () => {
    renderDialog(40);
    const input = screen.getByLabelText(/number of tickets/i);
    expect(input).toHaveFocus();

    await userEvent.keyboard('4');

    expect(input).toHaveValue(4);
  });
});

describe('BookDialog limit while typing', () => {
  it('never shows more than 10 in the box and explains the per-booking cap', async () => {
    renderDialog(50);
    const input = screen.getByLabelText(/number of tickets/i);

    await userEvent.keyboard('455');

    expect(input).toHaveValue(10);
    expect(screen.getByText('You can book at most 10 tickets at a time')).toBeInTheDocument();
    expect(screen.getByTestId('total')).toHaveTextContent('₹5,000');
    expect(screen.getByRole('button', { name: /confirm booking/i })).toBeEnabled();
  });

  it('stops at the seats left when fewer than 10 remain', async () => {
    renderDialog(3);
    const input = screen.getByLabelText(/number of tickets/i);

    await userEvent.keyboard('7');

    expect(input).toHaveValue(3);
    expect(screen.getByText('Only 3 seats left')).toBeInTheDocument();
  });

  it('clears the message once the number is back in range', async () => {
    renderDialog(50);
    const input = screen.getByLabelText(/number of tickets/i);
    await userEvent.keyboard('99');

    await userEvent.clear(input);
    await userEvent.type(input, '4');

    expect(input).toHaveValue(4);
    expect(screen.queryByText('You can book at most 10 tickets at a time')).not.toBeInTheDocument();
  });
});

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { inDays, makeEvent } from '../test/fixtures';
import { EventFormDialog } from './EventFormDialog';

const save = () => userEvent.click(screen.getByRole('button', { name: /save changes|create event/i }));

async function replace(label: RegExp, value: string) {
  const input = screen.getByLabelText(label);
  await userEvent.clear(input);
  if (value) await userEvent.type(input, value);
}

describe('EventFormDialog', () => {
  it('sends only the fields that changed, so seats booked meanwhile are not overwritten', async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(<EventFormDialog event={makeEvent({ seatsAvailable: 40 })} onSubmit={onSubmit} onClose={vi.fn()} />);

    await replace(/^name/i, 'Rock Night II');
    await save();

    expect(onSubmit).toHaveBeenCalledWith({ name: 'Rock Night II' });
  });

  it('does not call the API when nothing changed', async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(<EventFormDialog event={makeEvent()} onSubmit={onSubmit} onClose={vi.fn()} />);

    await save();

    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByRole('alert')).toHaveTextContent("You haven't changed anything yet");
  });

  it('lets an admin fix the name of a started event without touching its date', async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(<EventFormDialog event={makeEvent({ startsAt: inDays(-1) })} onSubmit={onSubmit} onClose={vi.fn()} />);

    await replace(/^name/i, 'Renamed');
    await save();

    expect(onSubmit).toHaveBeenCalledWith({ name: 'Renamed' });
  });

  it('checks text lengths and number limits before sending', async () => {
    const onSubmit = vi.fn();
    render(<EventFormDialog onSubmit={onSubmit} onClose={vi.fn()} />);

    await userEvent.type(screen.getByLabelText(/^event code/i), 'X'.repeat(21));
    await userEvent.click(screen.getByLabelText(/^name/i));
    await userEvent.paste('N'.repeat(121));
    await userEvent.click(screen.getByLabelText(/^venue/i));
    await userEvent.paste('V'.repeat(121));
    await userEvent.type(screen.getByLabelText(/ticket price/i), '2000000');
    await userEvent.type(screen.getByLabelText(/seats available/i), '2000000');
    await save();

    expect(screen.getByText('Event code must be at most 20 characters')).toBeInTheDocument();
    expect(screen.getByText('Name must be at most 120 characters')).toBeInTheDocument();
    expect(screen.getByText('Venue must be at most 120 characters')).toBeInTheDocument();
    expect(screen.getByText('Price must be at most ₹10,00,000')).toBeInTheDocument();
    expect(screen.getByText('Seats must be at most 10,00,000')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });
});

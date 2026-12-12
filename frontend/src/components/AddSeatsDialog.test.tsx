import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { makeEvent } from '../test/fixtures';
import { AddSeatsDialog } from './AddSeatsDialog';

const renderDialog = (seatsAvailable = 1000) => {
  const onSubmit = vi.fn().mockResolvedValue(undefined);
  render(<AddSeatsDialog event={makeEvent({ seatsAvailable })} onSubmit={onSubmit} onClose={vi.fn()} />);
  return { onSubmit, input: screen.getByLabelText(/seats to add/i) };
};

describe('AddSeatsDialog', () => {
  it('formats the count on the button and uses the singular for one seat', async () => {
    const { input } = renderDialog();

    await userEvent.type(input, '1500');
    expect(screen.getByRole('button', { name: 'Add 1,500 seats' })).toBeInTheDocument();

    await userEvent.clear(input);
    await userEvent.type(input, '1');
    expect(screen.getByRole('button', { name: 'Add 1 seat' })).toBeInTheDocument();
  });

  it('clears an old error as soon as the value is edited', async () => {
    const { input } = renderDialog();
    await userEvent.click(screen.getByRole('button', { name: /add seats/i }));
    expect(screen.getByText('Enter a whole number of at least 1')).toBeInTheDocument();

    await userEvent.type(input, '5');

    expect(screen.queryByText('Enter a whole number of at least 1')).not.toBeInTheDocument();
  });

  it('refuses a number that would take the event past the seat limit', async () => {
    const { input, onSubmit } = renderDialog(1000);

    await userEvent.type(input, '1000000');
    await userEvent.click(screen.getByRole('button', { name: /^add/i }));

    expect(screen.getByText('You can add at most 9,99,000 more seats')).toBeInTheDocument();
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(onSubmit).not.toHaveBeenCalled();
  });
});

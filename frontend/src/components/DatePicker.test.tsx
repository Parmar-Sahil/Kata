import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { DatePicker } from './DatePicker';

function renderPicker(initial = '', min?: string) {
  const onChange = vi.fn();
  function Harness() {
    const [value, setValue] = useState(initial);
    return (
      <>
        <label htmlFor="from">From</label>
        <DatePicker
          id="from"
          value={value}
          min={min}
          onChange={(next) => {
            onChange(next);
            setValue(next);
          }}
        />
      </>
    );
  }
  render(<Harness />);
  return { onChange, trigger: screen.getByRole('button', { name: /^from/i }) };
}

describe('DatePicker', () => {
  it('shows the chosen date, or a placeholder when empty', () => {
    renderPicker('2030-05-10');
    expect(screen.getByRole('button', { name: /^from/i })).toHaveTextContent('10 May 2030');
  });

  it('shows a placeholder when no date is chosen', () => {
    const { trigger } = renderPicker('');
    expect(trigger).toHaveTextContent('Any date');
  });

  it('opens a calendar on the chosen month and picks a day', async () => {
    const { trigger, onChange } = renderPicker('2030-05-10');

    await userEvent.click(trigger);
    const calendar = screen.getByRole('dialog', { name: /choose a date/i });
    expect(within(calendar).getByText('May 2030')).toBeInTheDocument();
    expect(within(calendar).getByRole('button', { name: '10 May 2030' })).toHaveAttribute('aria-pressed', 'true');

    await userEvent.click(within(calendar).getByRole('button', { name: '15 May 2030' }));

    expect(onChange).toHaveBeenCalledWith('2030-05-15');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(trigger).toHaveTextContent('15 May 2030');
    expect(trigger).toHaveFocus();
  });

  it('disables days before the minimum and months entirely before it', async () => {
    const { trigger } = renderPicker('', '2030-05-12');

    await userEvent.click(trigger);
    const calendar = screen.getByRole('dialog');

    expect(within(calendar).getByText('May 2030')).toBeInTheDocument();
    expect(within(calendar).getByRole('button', { name: '11 May 2030' })).toBeDisabled();
    expect(within(calendar).getByRole('button', { name: '12 May 2030' })).toBeEnabled();
    expect(within(calendar).getByRole('button', { name: /previous month/i })).toBeDisabled();
  });

  it('moves between months', async () => {
    const { trigger } = renderPicker('2030-05-10');
    await userEvent.click(trigger);
    const calendar = screen.getByRole('dialog');

    await userEvent.click(within(calendar).getByRole('button', { name: /next month/i }));
    expect(within(calendar).getByText('June 2030')).toBeInTheDocument();

    await userEvent.click(within(calendar).getByRole('button', { name: /previous month/i }));
    expect(within(calendar).getByText('May 2030')).toBeInTheDocument();
  });

  it('clears the date', async () => {
    const { trigger, onChange } = renderPicker('2030-05-10');

    await userEvent.click(trigger);
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Clear' }));

    expect(onChange).toHaveBeenCalledWith('');
    expect(trigger).toHaveTextContent('Any date');
  });

  it('supports the keyboard: focus starts on the chosen day, arrows move, Enter picks, Escape closes', async () => {
    const { trigger, onChange } = renderPicker('2030-05-10');

    await userEvent.click(trigger);
    expect(screen.getByRole('button', { name: '10 May 2030' })).toHaveFocus();

    await userEvent.keyboard('{ArrowRight}{ArrowDown}');
    expect(screen.getByRole('button', { name: '18 May 2030' })).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    expect(onChange).toHaveBeenCalledWith('2030-05-18');

    await userEvent.click(trigger);
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });
});

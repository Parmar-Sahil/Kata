import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { Select } from './Select';

const OPTIONS = [
  { value: '', label: 'All categories' },
  { value: 'CONCERT', label: 'Concert' },
  { value: 'SPORTS', label: 'Sports' },
];

function renderSelect(initial = '') {
  const onChange = vi.fn();
  function Harness() {
    const [value, setValue] = useState(initial);
    return (
      <>
        <label htmlFor="category">Category</label>
        <Select
          id="category"
          value={value}
          options={OPTIONS}
          onChange={(next) => {
            onChange(next);
            setValue(next);
          }}
        />
      </>
    );
  }
  render(<Harness />);
  return { onChange, trigger: screen.getByRole('combobox', { name: /category/i }) };
}

describe('Select', () => {
  it('is labelled by its label and shows the chosen option', () => {
    const { trigger } = renderSelect('SPORTS');

    expect(trigger).toHaveTextContent('Sports');
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
  });

  it('opens a listbox on click and picks an option', async () => {
    const { trigger, onChange } = renderSelect();

    await userEvent.click(trigger);
    expect(screen.getByRole('listbox')).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'All categories' })).toHaveAttribute('aria-selected', 'true');

    await userEvent.click(screen.getByRole('option', { name: 'Concert' }));

    expect(onChange).toHaveBeenCalledWith('CONCERT');
    expect(trigger).toHaveTextContent('Concert');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  it('works with the keyboard: arrows move, Enter picks, focus returns to the button', async () => {
    const { trigger, onChange } = renderSelect();
    trigger.focus();

    await userEvent.keyboard('{ArrowDown}');
    expect(screen.getByRole('listbox')).toBeInTheDocument();
    await userEvent.keyboard('{ArrowDown}{ArrowDown}{Enter}');

    expect(onChange).toHaveBeenCalledWith('SPORTS');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it('closes on Escape without changing the value', async () => {
    const { trigger, onChange } = renderSelect('CONCERT');

    await userEvent.click(trigger);
    await userEvent.keyboard('{Escape}');

    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(onChange).not.toHaveBeenCalled();
    expect(trigger).toHaveFocus();
  });

  it('closes when clicking outside', async () => {
    const { trigger } = renderSelect();

    await userEvent.click(trigger);
    await userEvent.click(document.body);

    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });
});

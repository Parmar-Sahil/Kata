import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import type { EventSearchFilters } from '../api/types';
import { SearchFilters } from './SearchFilters';

function renderFilters(initial: EventSearchFilters) {
  const onSearch = vi.fn();
  function Harness() {
    const [value, setValue] = useState(initial);
    return <SearchFilters value={value} onChange={setValue} onSearch={onSearch} onClear={vi.fn()} />;
  }
  render(<Harness />);
  return { onSearch };
}

const search = () => userEvent.click(screen.getByRole('button', { name: 'Search' }));

describe('SearchFilters validation', () => {
  it('flags a max price below the min price next to the field and does not search', async () => {
    const { onSearch } = renderFilters({ minPrice: '500', maxPrice: '100' });

    await search();

    expect(screen.getByText('Max price must be at least the min price')).toBeInTheDocument();
    expect(screen.getByLabelText(/max price/i)).toHaveAttribute('aria-invalid', 'true');
    expect(onSearch).not.toHaveBeenCalled();
  });

  it('flags a negative price', async () => {
    const { onSearch } = renderFilters({ minPrice: '-5' });

    await search();

    expect(screen.getByText("Price can't be negative")).toBeInTheDocument();
    expect(onSearch).not.toHaveBeenCalled();
  });

  it('flags an end date before the start date', async () => {
    const { onSearch } = renderFilters({ from: '2030-05-10', to: '2030-05-01' });

    await search();

    expect(screen.getByText('"To" must be on or after "From"')).toBeInTheDocument();
    expect(screen.getByLabelText(/^to$/i)).toHaveAttribute('aria-invalid', 'true');
    expect(onSearch).not.toHaveBeenCalled();
  });

  it('clears the message once the range is fixed and then searches', async () => {
    const { onSearch } = renderFilters({ minPrice: '500', maxPrice: '100' });
    await search();

    await userEvent.clear(screen.getByLabelText(/max price/i));
    await userEvent.type(screen.getByLabelText(/max price/i), '900');
    await search();

    expect(screen.queryByText('Max price must be at least the min price')).not.toBeInTheDocument();
    expect(onSearch).toHaveBeenCalled();
  });
});

const localDay = (offsetDays: number) => {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

describe('SearchFilters past dates', () => {
  it('does not offer days before today in the date pickers', async () => {
    renderFilters({});
    const today = new Date();
    const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    const todayLabel = `${today.getDate()} ${months[today.getMonth()]} ${today.getFullYear()}`;

    for (const name of [/^from/i, /^to/i]) {
      await userEvent.click(screen.getByRole('button', { name }));
      const calendar = screen.getByRole('dialog', { name: /choose a date/i });
      expect(within(calendar).getByRole('button', { name: /previous month/i })).toBeDisabled();
      expect(within(calendar).getByRole('button', { name: todayLabel })).toBeEnabled();
      await userEvent.keyboard('{Escape}');
    }
  });

  it('explains that past dates have no events instead of searching', async () => {
    const { onSearch } = renderFilters({ from: localDay(-8), to: localDay(-2) });

    await search();

    expect(screen.getByText('Only upcoming events are listed. Pick today or later.')).toBeInTheDocument();
    expect(screen.getByLabelText(/^from$/i)).toHaveAttribute('aria-invalid', 'true');
    expect(onSearch).not.toHaveBeenCalled();
  });

  it('accepts today as the start date', async () => {
    const { onSearch } = renderFilters({ from: localDay(0), to: localDay(5) });

    await search();

    expect(onSearch).toHaveBeenCalledTimes(1);
  });
});

describe('SearchFilters automatic search', () => {
  it('searches once, on its own, after typing stops', async () => {
    const { onSearch } = renderFilters({});

    await userEvent.type(screen.getByLabelText(/search events/i), 'rock');
    expect(onSearch).not.toHaveBeenCalled();

    await waitFor(() => expect(onSearch).toHaveBeenCalledTimes(1));
    expect(onSearch).toHaveBeenCalledWith(expect.objectContaining({ name: 'rock' }));
  });

  it('searches straight away when a category is picked', async () => {
    const { onSearch } = renderFilters({});

    await userEvent.click(screen.getByRole('combobox', { name: /category/i }));
    await userEvent.click(screen.getByRole('option', { name: 'Sports' }));

    expect(onSearch).toHaveBeenCalledWith(expect.objectContaining({ category: 'SPORTS' }));
  });

  it('does not search an impossible range on its own, and says why', async () => {
    const { onSearch } = renderFilters({ minPrice: '500' });

    await userEvent.type(screen.getByLabelText(/max price/i), '100');

    expect(await screen.findByText('Max price must be at least the min price')).toBeInTheDocument();
    expect(onSearch).not.toHaveBeenCalled();
  });
});

import { useState, type FormEvent } from 'react';
import { ApiError } from '../api/client';
import type { EventItem } from '../api/types';
import { seatCount } from '../utils/format';
import { LIMITS } from '../utils/limits';
import { Modal } from './Modal';
import { TextField } from './ui';


interface AddSeatsDialogProps {
  event: EventItem;
  onSubmit: (seats: number) => Promise<void>;
  onClose: () => void;
}

export function AddSeatsDialog({ event, onSubmit, onClose }: AddSeatsDialogProps) {
  const [value, setValue] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const seats = Number(value);
  // An event can never hold more than LIMITS.seats seats in total.
  const room = Math.max(LIMITS.seats - event.seatsAvailable, 0);
  const valid = value.trim() !== '' && Number.isInteger(seats) && seats >= 1;

  function problem(): string | null {
    if (!valid) return 'Enter a whole number of at least 1';
    if (seats > room) return `You can add at most ${room.toLocaleString('en-IN')} more seats`;
    return null;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const found = problem();
    if (found) {
      setError(found);
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await onSubmit(seats);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not add seats.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal title={`Add seats to ${event.name}`} onClose={onClose}>
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <p className="text-sm text-slate-500">Currently {seatCount(event.seatsAvailable)} available.</p>
        <TextField
          label="Seats to add"
          name="seats"
          type="number"
          min={1}
          max={room}
          step={1}
          inputMode="numeric"
          autoFocus
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            // An old message about the previous value would be misleading now.
            setError(null);
          }}
          error={error ?? undefined}
        />
        <div className="grid grid-cols-2 gap-3">
          <button type="button" className="btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn-primary truncate" disabled={saving}>
            {saving ? 'Adding…' : valid && seats <= room ? `Add ${seatCount(seats)}` : 'Add seats'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

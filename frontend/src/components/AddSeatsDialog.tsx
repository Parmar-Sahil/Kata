import { useState, type FormEvent } from 'react';
import { ApiError } from '../api/client';
import type { EventItem } from '../api/types';
import { Modal } from './Modal';
import { ErrorAlert, TextField } from './ui';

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
  const valid = value.trim() !== '' && Number.isInteger(seats) && seats >= 1;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!valid) {
      setError('Enter a whole number of at least 1');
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
        <p className="text-sm text-slate-500">Currently {event.seatsAvailable} seats available.</p>
        <TextField
          label="Seats to add"
          name="seats"
          type="number"
          min={1}
          step={1}
          autoFocus
          value={value}
          onChange={(e) => setValue(e.target.value)}
        />
        {error && <ErrorAlert message={error} />}
        <div className="grid grid-cols-2 gap-3">
          <button type="button" className="btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn-primary" disabled={saving}>
            {valid ? `Add ${seats} seats` : 'Add seats'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

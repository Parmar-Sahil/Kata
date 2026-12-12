import { useState, type FormEvent } from 'react';
import { ApiError } from '../api/client';
import { CATEGORIES, type Category, type EventInput, type EventItem } from '../api/types';
import { CATEGORY_STYLES } from '../utils/categories';
import { toDateTimeLocalValue } from '../utils/format';
import { compactErrors, requiredError, type FieldErrors } from '../utils/validation';
import { Modal } from './Modal';
import { ErrorAlert, TextField } from './ui';

type Field = keyof EventInput;

interface FormValues {
  code: string;
  name: string;
  venue: string;
  category: Category;
  startsAt: string;
  ticketPrice: string;
  seatsAvailable: string;
}

const CODE_PATTERN = /^[A-Za-z0-9-]+$/;

function initialValues(event?: EventItem): FormValues {
  return {
    code: event?.code ?? '',
    name: event?.name ?? '',
    venue: event?.venue ?? '',
    category: event?.category ?? 'CONCERT',
    startsAt: event ? toDateTimeLocalValue(event.startsAt) : '',
    ticketPrice: event ? String(event.ticketPrice) : '',
    seatsAvailable: event ? String(event.seatsAvailable) : '',
  };
}

/** Client-side checks mirror the API rules so most mistakes are caught before a round trip. */
export function validateEventForm(values: FormValues, now = new Date()): FieldErrors<Field> {
  const price = Number(values.ticketPrice);
  const seats = Number(values.seatsAvailable);
  const startsAt = new Date(values.startsAt);

  return compactErrors<Field>({
    code:
      requiredError(values.code, 'Event code') ??
      (CODE_PATTERN.test(values.code.trim()) ? undefined : 'Use only letters, numbers and dashes'),
    name: requiredError(values.name, 'Name'),
    venue: requiredError(values.venue, 'Venue'),
    startsAt: !values.startsAt
      ? 'Date and time is required'
      : startsAt.getTime() <= now.getTime()
        ? 'The event must start in the future'
        : undefined,
    ticketPrice:
      values.ticketPrice.trim() === '' || Number.isNaN(price) || price < 0
        ? 'Price must be 0 or more'
        : Math.abs(price * 100 - Math.round(price * 100)) > 1e-6
          ? 'Price can have at most 2 decimal places'
          : undefined,
    seatsAvailable:
      values.seatsAvailable.trim() === '' || !Number.isInteger(seats) || seats < 0
        ? 'Seats must be a whole number of 0 or more'
        : undefined,
  });
}

function toEventInput(values: FormValues): EventInput {
  return {
    code: values.code.trim().toUpperCase(),
    name: values.name.trim(),
    venue: values.venue.trim(),
    category: values.category,
    startsAt: new Date(values.startsAt).toISOString(),
    ticketPrice: Number(values.ticketPrice),
    seatsAvailable: Number(values.seatsAvailable),
  };
}

interface EventFormDialogProps {
  /** Present when editing; absent when creating. */
  event?: EventItem;
  onSubmit: (input: EventInput) => Promise<void>;
  onClose: () => void;
}

export function EventFormDialog({ event, onSubmit, onClose }: EventFormDialogProps) {
  const [values, setValues] = useState<FormValues>(() => initialValues(event));
  const [errors, setErrors] = useState<FieldErrors<Field>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const isEdit = Boolean(event);

  const set = (field: keyof FormValues) => (value: string) =>
    setValues((current) => ({ ...current, [field]: value }));

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    const found = validateEventForm(values);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSaving(true);
    try {
      await onSubmit(toEventInput(values));
    } catch (error) {
      if (error instanceof ApiError && error.code === 'DUPLICATE_EVENT_CODE') {
        setErrors({ code: error.message });
      } else if (error instanceof ApiError && Object.keys(error.fieldErrors).length > 0) {
        setErrors(error.fieldErrors);
      } else {
        setFormError(error instanceof ApiError ? error.message : 'Could not save the event.');
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal title={isEdit ? 'Edit event' : 'New event'} onClose={onClose}>
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {formError && <ErrorAlert message={formError} />}
        <div className="grid grid-cols-2 gap-3">
          <TextField
            label="Event code"
            name="code"
            placeholder="ROCK-24"
            value={values.code}
            onChange={(e) => set('code')(e.target.value)}
            error={errors.code}
          />
          <div>
            <label htmlFor="category" className="label">
              Category
            </label>
            <select
              id="category"
              className="input"
              value={values.category}
              onChange={(e) => set('category')(e.target.value)}
            >
              {CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {CATEGORY_STYLES[category].label}
                </option>
              ))}
            </select>
          </div>
        </div>
        <TextField
          label="Name"
          name="name"
          value={values.name}
          onChange={(e) => set('name')(e.target.value)}
          error={errors.name}
        />
        <TextField
          label="Venue"
          name="venue"
          value={values.venue}
          onChange={(e) => set('venue')(e.target.value)}
          error={errors.venue}
        />
        <TextField
          label="Date and time"
          name="startsAt"
          type="datetime-local"
          value={values.startsAt}
          onChange={(e) => set('startsAt')(e.target.value)}
          error={errors.startsAt}
        />
        <div className="grid grid-cols-2 gap-3">
          <TextField
            label="Ticket price (₹)"
            name="ticketPrice"
            type="number"
            min={0}
            step="0.01"
            value={values.ticketPrice}
            onChange={(e) => set('ticketPrice')(e.target.value)}
            error={errors.ticketPrice}
          />
          <TextField
            label="Seats available"
            name="seatsAvailable"
            type="number"
            min={0}
            step={1}
            value={values.seatsAvailable}
            onChange={(e) => set('seatsAvailable')(e.target.value)}
            error={errors.seatsAvailable}
          />
        </div>
        <div className="grid grid-cols-2 gap-3 pt-2">
          <button type="button" className="btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn-primary" disabled={saving}>
            {saving ? 'Saving…' : isEdit ? 'Save changes' : 'Create event'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

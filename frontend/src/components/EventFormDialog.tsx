import { useState, type FormEvent } from 'react';
import { ApiError } from '../api/client';
import type { Category, EventInput, EventItem } from '../api/types';
import { categorySelectOptions, timeSelectOptions } from '../utils/categoryOptions';
import { formatPrice, toDateTimeLocalValue } from '../utils/format';
import { LIMITS } from '../utils/limits';
import { compactErrors, requiredError, type FieldErrors } from '../utils/validation';
import { DatePicker } from './DatePicker';
import { Modal } from './Modal';
import { localToday } from './SearchFilters';
import { Select } from './Select';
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

const { eventCodeLength: MAX_CODE_LENGTH, eventTextLength: MAX_TEXT_LENGTH, ticketPrice: MAX_PRICE, seats: MAX_SEATS } =
  LIMITS;

const CATEGORY_OPTIONS = categorySelectOptions();

/** startsAt is kept as "YYYY-MM-DDTHH:mm"; either half may still be empty while the admin picks. */
function splitStartsAt(startsAt: string): { date: string; time: string } {
  const [date = '', time = ''] = startsAt.split('T');
  return { date, time };
}
function joinStartsAt(date: string, time: string): string {
  return date || time ? `${date}T${time}` : '';
}

const tooLong = (value: string, label: string, max: number) =>
  value.trim().length > max ? `${label} must be at most ${max} characters` : undefined;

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

/**
 * Client-side checks mirror the API rules so most mistakes are caught before a round trip.
 * `initial` is the event being edited: a date that wasn't changed isn't re-checked,
 * so an event that has already started can still be renamed.
 */
export function validateEventForm(values: FormValues, now = new Date(), initial?: FormValues): FieldErrors<Field> {
  const price = Number(values.ticketPrice);
  const seats = Number(values.seatsAvailable);
  const startsAt = new Date(values.startsAt);
  const dateUnchanged = initial !== undefined && values.startsAt === initial.startsAt;

  return compactErrors<Field>({
    code:
      requiredError(values.code, 'Event code') ??
      tooLong(values.code, 'Event code', MAX_CODE_LENGTH) ??
      (CODE_PATTERN.test(values.code.trim()) ? undefined : 'Use only letters, numbers and dashes'),
    name: requiredError(values.name, 'Name') ?? tooLong(values.name, 'Name', MAX_TEXT_LENGTH),
    venue: requiredError(values.venue, 'Venue') ?? tooLong(values.venue, 'Venue', MAX_TEXT_LENGTH),
    startsAt: !values.startsAt
      ? 'Date and time is required'
      : !splitStartsAt(values.startsAt).time
        ? 'Pick a start time'
        : !splitStartsAt(values.startsAt).date
          ? 'Pick a date'
          : Number.isNaN(startsAt.getTime())
        ? 'Enter a valid date and time'
        : !dateUnchanged && startsAt.getTime() <= now.getTime()
          ? 'The event must start in the future'
          : undefined,
    ticketPrice:
      values.ticketPrice.trim() === '' || Number.isNaN(price) || price < 0
        ? 'Price must be 0 or more'
        : price > MAX_PRICE
          ? `Price must be at most ${formatPrice(MAX_PRICE)}`
          : Math.abs(price * 100 - Math.round(price * 100)) > 1e-6
            ? 'Price can have at most 2 decimal places'
            : undefined,
    seatsAvailable:
      values.seatsAvailable.trim() === '' || !Number.isInteger(seats) || seats < 0
        ? 'Seats must be a whole number of 0 or more'
        : seats > MAX_SEATS
          ? `Seats must be at most ${MAX_SEATS.toLocaleString('en-IN')}`
          : undefined,
  });
}

/** Only the fields the admin actually changed, so an edit never overwrites seats booked meanwhile. */
function changedFields(values: FormValues, initial: FormValues): Partial<EventInput> {
  const next = toEventInput(values);
  const before = initial;
  const changes: Partial<EventInput> = {};
  if (values.code.trim().toUpperCase() !== before.code.trim().toUpperCase()) changes.code = next.code;
  if (values.name.trim() !== before.name.trim()) changes.name = next.name;
  if (values.venue.trim() !== before.venue.trim()) changes.venue = next.venue;
  if (values.category !== before.category) changes.category = next.category;
  if (values.startsAt !== before.startsAt) changes.startsAt = next.startsAt;
  if (Number(values.ticketPrice) !== Number(before.ticketPrice)) changes.ticketPrice = next.ticketPrice;
  if (Number(values.seatsAvailable) !== Number(before.seatsAvailable)) changes.seatsAvailable = next.seatsAvailable;
  return changes;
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
  /** Create receives every field; edit receives only the changed ones. */
  onSubmit: (input: EventInput | Partial<EventInput>) => Promise<void>;
  onClose: () => void;
}

export function EventFormDialog({ event, onSubmit, onClose }: EventFormDialogProps) {
  const [initial] = useState<FormValues>(() => initialValues(event));
  const [values, setValues] = useState<FormValues>(initial);
  const { date, time } = splitStartsAt(values.startsAt);
  // 30-minute steps, keeping an edited event's own time even if it's off the grid.
  const [timeOptions] = useState(() => timeSelectOptions(splitStartsAt(initial.startsAt).time));
  const [errors, setErrors] = useState<FieldErrors<Field>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const isEdit = Boolean(event);

  const set = (field: keyof FormValues) => (value: string) =>
    setValues((current) => ({ ...current, [field]: value }));

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    const found = validateEventForm(values, new Date(), isEdit ? initial : undefined);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    const input = isEdit ? changedFields(values, initial) : toEventInput(values);
    if (Object.keys(input).length === 0) {
      setFormError("You haven't changed anything yet.");
      return;
    }

    setSaving(true);
    try {
      await onSubmit(input);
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
            <Select
              id="category"
              value={values.category}
              options={CATEGORY_OPTIONS}
              onChange={(next) => set('category')(next)}
            />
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
        <div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="startsAt-date" className="label">
                Date
              </label>
              <DatePicker
                id="startsAt-date"
                min={localToday()}
                placeholder="Pick a date"
                value={date}
                onChange={(next) => set('startsAt')(joinStartsAt(next, time))}
                invalid={Boolean(errors.startsAt)}
                describedBy={errors.startsAt ? 'startsAt-message' : undefined}
              />
            </div>
            <div>
              <label htmlFor="startsAt-time" className="label">
                Time
              </label>
              <Select
                id="startsAt-time"
                placeholder="Pick a time"
                value={time}
                options={timeOptions}
                onChange={(next) => set('startsAt')(joinStartsAt(date, next))}
                invalid={Boolean(errors.startsAt)}
                describedBy={errors.startsAt ? 'startsAt-message' : undefined}
              />
            </div>
          </div>
          {errors.startsAt && (
            <p id="startsAt-message" className="mt-1.5 text-xs font-medium text-rose-600">
              {errors.startsAt}
            </p>
          )}
        </div>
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

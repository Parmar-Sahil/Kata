import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { createPortal } from 'react-dom';
import { useAnchoredPosition, useOutsidePress } from './popover';

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const WEEKDAYS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];

/** Dates are plain local days in YYYY-MM-DD, the same format <input type="date"> uses. */
function toKey(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}
function fromKey(key: string): Date {
  const [year, month, day] = key.split('-').map(Number);
  return new Date(year, month - 1, day);
}
function addDays(key: string, days: number): string {
  const date = fromKey(key);
  date.setDate(date.getDate() + days);
  return toKey(date);
}
const longLabel = (date: Date) => `${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`;
const shortLabel = (date: Date) => `${date.getDate()} ${MONTHS[date.getMonth()].slice(0, 3)} ${date.getFullYear()}`;

interface DatePickerProps {
  /** Pair with <label htmlFor={id}> for the accessible name. */
  id: string;
  value: string;
  onChange: (value: string) => void;
  /** Earliest selectable day (YYYY-MM-DD). */
  min?: string;
  placeholder?: string;
  invalid?: boolean;
  describedBy?: string;
}

/**
 * A button that opens a month calendar in a popover.
 * Keys inside the calendar: arrows move by day/week, PageUp/PageDown by month,
 * Enter picks, Escape or Tab closes. Days before `min` can't be picked.
 */
export function DatePicker({ id, value, onChange, min, placeholder = 'Any date', invalid, describedBy }: DatePickerProps) {
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [view, setView] = useState(() => monthOf(value || min || toKey(new Date())));
  const [focused, setFocused] = useState(value || min || toKey(new Date()));
  const style = useAnchoredPosition(open, triggerRef, panelRef);

  const close = useCallback(() => setOpen(false), []);
  useOutsidePress(open, [triggerRef, panelRef], close);

  const today = toKey(new Date());
  const isDisabled = (key: string) => Boolean(min && key < min);

  function openCalendar() {
    const start = value || (min && min > today ? min : today);
    setFocused(start);
    setView(monthOf(start));
    setOpen(true);
  }

  function closeAndFocusTrigger() {
    setOpen(false);
    triggerRef.current?.focus();
  }

  function pick(key: string) {
    if (isDisabled(key)) return;
    onChange(key);
    closeAndFocusTrigger();
  }

  // Keep the focused day focused as it moves (and when the calendar opens).
  useEffect(() => {
    if (!open) return;
    panelRef.current?.querySelector<HTMLButtonElement>(`[data-date="${focused}"]`)?.focus();
  }, [open, focused, view]);

  function moveFocus(next: string) {
    const target = min && next < min ? min : next;
    setFocused(target);
    const month = monthOf(target);
    if (month.year !== view.year || month.month !== view.month) setView(month);
  }

  function shiftMonth(delta: number) {
    const date = new Date(view.year, view.month + delta, 1);
    setView({ year: date.getFullYear(), month: date.getMonth() });
  }

  function onPanelKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const steps: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
    if (event.key in steps && (event.target as HTMLElement).dataset.date) {
      event.preventDefault();
      moveFocus(addDays(focused, steps[event.key]));
    } else if (event.key === 'PageUp' || event.key === 'PageDown') {
      event.preventDefault();
      const date = fromKey(focused);
      date.setMonth(date.getMonth() + (event.key === 'PageUp' ? -1 : 1));
      moveFocus(toKey(date));
    } else if (event.key === 'Escape') {
      // Keep a surrounding dialog open: only the calendar closes.
      event.preventDefault();
      event.stopPropagation();
      closeAndFocusTrigger();
    } else if (event.key === 'Tab') {
      closeAndFocusTrigger();
    }
  }

  const firstOfMonth = new Date(view.year, view.month, 1);
  const leadingBlanks = (firstOfMonth.getDay() + 6) % 7; // Monday first
  const daysInMonth = new Date(view.year, view.month + 1, 0).getDate();
  const cells: Array<string | null> = [
    ...Array.from({ length: leadingBlanks }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => toKey(new Date(view.year, view.month, i + 1))),
  ];
  const minMonth = min ? monthOf(min) : null;
  const atMinMonth = Boolean(minMonth && view.year === minMonth.year && view.month <= minMonth.month) ||
    Boolean(minMonth && view.year < minMonth.year);

  return (
    <>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        onClick={() => (open ? setOpen(false) : openCalendar())}
        className={`input flex cursor-pointer items-center justify-between gap-2 text-left ${
          invalid ? 'border-rose-400' : ''
        } ${open ? 'border-brand-400 ring-4 ring-brand-100' : ''}`}
      >
        <span className={`truncate ${value ? 'text-slate-900' : 'text-slate-400'}`}>
          {value ? shortLabel(fromKey(value)) : placeholder}
        </span>
        <CalendarDays size={16} aria-hidden="true" className={`shrink-0 ${open ? 'text-brand-600' : 'text-slate-400'}`} />
      </button>
      {createPortal(
        <AnimatePresence>
          {open && (
            <motion.div
              ref={panelRef}
              role="dialog"
              aria-label="Choose a date"
              style={style}
              onKeyDown={onPanelKeyDown}
              initial={{ opacity: 0, y: -4, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -4, scale: 0.98, transition: { duration: 0.1 } }}
              transition={{ duration: 0.14, ease: 'easeOut' }}
              className="w-[19rem] origin-top rounded-2xl bg-white p-3 shadow-xl ring-1 ring-slate-900/10"
            >
              <div className="mb-2 flex items-center justify-between">
                <button
                  type="button"
                  aria-label="Previous month"
                  disabled={atMinMonth}
                  onClick={() => shiftMonth(-1)}
                  className="grid h-9 w-9 cursor-pointer place-items-center rounded-full text-slate-600 transition-colors hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-30"
                >
                  <ChevronLeft size={18} />
                </button>
                <p className="text-sm font-bold text-slate-900" aria-live="polite">
                  {MONTHS[view.month]} {view.year}
                </p>
                <button
                  type="button"
                  aria-label="Next month"
                  onClick={() => shiftMonth(1)}
                  className="grid h-9 w-9 cursor-pointer place-items-center rounded-full text-slate-600 transition-colors hover:bg-slate-100"
                >
                  <ChevronRight size={18} />
                </button>
              </div>

              <div className="grid grid-cols-7 gap-1 text-center" role="presentation">
                {WEEKDAYS.map((day) => (
                  <span key={day} aria-hidden="true" className="py-1 text-xs font-semibold text-slate-400">
                    {day}
                  </span>
                ))}
                {cells.map((key, index) => {
                  if (!key) return <span key={`blank-${index}`} aria-hidden="true" />;
                  const date = fromKey(key);
                  const selected = key === value;
                  const disabled = isDisabled(key);
                  const isToday = key === today;
                  return (
                    <button
                      key={key}
                      type="button"
                      data-date={key}
                      aria-label={longLabel(date)}
                      aria-pressed={selected}
                      aria-current={isToday ? 'date' : undefined}
                      tabIndex={key === focused ? 0 : -1}
                      disabled={disabled}
                      onClick={() => pick(key)}
                      className={`grid h-9 cursor-pointer place-items-center rounded-full text-sm tabular-nums transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand-500 disabled:cursor-not-allowed disabled:text-slate-300 ${
                        selected
                          ? 'bg-brand-600 font-bold text-white shadow-sm'
                          : isToday
                            ? 'font-bold text-brand-700 ring-1 ring-brand-300 hover:bg-brand-50'
                            : 'text-slate-700 hover:bg-brand-50 hover:text-brand-700'
                      }`}
                    >
                      {date.getDate()}
                    </button>
                  );
                })}
              </div>

              <div className="mt-2 flex items-center justify-between border-t border-slate-100 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    onChange('');
                    closeAndFocusTrigger();
                  }}
                  className="cursor-pointer rounded-lg px-2.5 py-1.5 text-sm font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                >
                  Clear
                </button>
                <button
                  type="button"
                  disabled={isDisabled(today)}
                  onClick={() => pick(today)}
                  className="cursor-pointer rounded-lg px-2.5 py-1.5 text-sm font-semibold text-brand-600 hover:bg-brand-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Today
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body,
      )}
    </>
  );
}

function monthOf(key: string) {
  const date = fromKey(key);
  return { year: date.getFullYear(), month: date.getMonth() };
}

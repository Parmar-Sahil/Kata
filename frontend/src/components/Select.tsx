import { Check, ChevronDown } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useAnchoredPosition, useOutsidePress } from './popover';

export interface SelectOption {
  value: string;
  label: string;
  icon?: ReactNode;
}

interface SelectProps {
  /** Pair with <label htmlFor={id}> for the accessible name. */
  id: string;
  value: string;
  options: SelectOption[];
  onChange: (value: string) => void;
  invalid?: boolean;
  describedBy?: string;
  className?: string;
  /** Shown when no option matches `value`. */
  placeholder?: string;
}

/**
 * A styled single-select following the WAI-ARIA "select-only combobox" pattern:
 * focus stays on the button, the highlighted option is announced via aria-activedescendant.
 * Keys: ArrowUp/Down, Home/End, Enter/Space to pick, Escape or Tab to close, letters to jump.
 */
export function Select({
  id,
  value,
  options,
  onChange,
  invalid,
  describedBy,
  className = '',
  placeholder = 'Select…',
}: SelectProps) {
  const listId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const [open, setOpen] = useState(false);
  const selectedIndex = options.findIndex((option) => option.value === value);
  const [active, setActive] = useState(Math.max(selectedIndex, 0));
  const style = useAnchoredPosition(open, triggerRef, listRef, { matchWidth: true });

  const close = useCallback(() => setOpen(false), []);
  useOutsidePress(open, [triggerRef, listRef], close);

  function openList() {
    setActive(Math.max(selectedIndex, 0));
    setOpen(true);
  }

  // Bring the highlighted option into view in long lists (e.g. times).
  useEffect(() => {
    if (!open) return;
    document.getElementById(`${listId}-${active}`)?.scrollIntoView?.({ block: 'nearest' });
  }, [open, active, listId]);

  function pick(index: number) {
    const option = options[index];
    setOpen(false);
    triggerRef.current?.focus();
    if (option && option.value !== value) onChange(option.value);
  }

  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    const last = options.length - 1;
    if (!open) {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(event.key)) {
        event.preventDefault();
        openList();
      }
      return;
    }
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        setActive((index) => Math.min(index + 1, last));
        break;
      case 'ArrowUp':
        event.preventDefault();
        setActive((index) => Math.max(index - 1, 0));
        break;
      case 'Home':
        event.preventDefault();
        setActive(0);
        break;
      case 'End':
        event.preventDefault();
        setActive(last);
        break;
      case 'Enter':
      case ' ':
        event.preventDefault();
        pick(active);
        break;
      case 'Escape':
        // Keep a surrounding dialog open: only this list closes.
        event.preventDefault();
        event.stopPropagation();
        setOpen(false);
        break;
      case 'Tab':
        setOpen(false);
        break;
      default:
        if (event.key.length === 1) {
          const letter = event.key.toLowerCase();
          const match = options.findIndex(
            (option, index) => index > active && option.label.toLowerCase().startsWith(letter),
          );
          const wrapped = match >= 0 ? match : options.findIndex((option) => option.label.toLowerCase().startsWith(letter));
          if (wrapped >= 0) setActive(wrapped);
        }
    }
  }

  const selected = selectedIndex >= 0 ? options[selectedIndex] : undefined;

  return (
    <>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-activedescendant={open ? `${listId}-${active}` : undefined}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        onClick={() => (open ? setOpen(false) : openList())}
        onKeyDown={onKeyDown}
        className={`input flex cursor-pointer items-center justify-between gap-2 text-left ${
          invalid ? 'border-rose-400' : ''
        } ${open ? 'border-brand-400 ring-4 ring-brand-100' : ''} ${className}`}
      >
        <span className="flex min-w-0 items-center gap-2 truncate">
          {selected?.icon}
          <span className={`truncate ${selected ? '' : 'text-slate-400'}`}>{selected?.label ?? placeholder}</span>
        </span>
        <ChevronDown
          size={16}
          aria-hidden="true"
          className={`shrink-0 text-slate-400 transition-transform duration-200 ${open ? 'rotate-180 text-brand-600' : ''}`}
        />
      </button>
      {createPortal(
        <AnimatePresence>
          {open && (
            <motion.ul
              ref={listRef}
              id={listId}
              role="listbox"
              aria-labelledby={id}
              tabIndex={-1}
              style={style}
              initial={{ opacity: 0, y: -4, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -4, scale: 0.98, transition: { duration: 0.1 } }}
              transition={{ duration: 0.14, ease: 'easeOut' }}
              className="max-h-64 origin-top overflow-y-auto rounded-2xl bg-white p-1.5 shadow-xl ring-1 ring-slate-900/10"
            >
              {options.map((option, index) => {
                const isSelected = index === selectedIndex;
                const isActive = index === active;
                return (
                  <li
                    key={option.value}
                    id={`${listId}-${index}`}
                    role="option"
                    aria-selected={isSelected}
                    // Keep focus on the button so keyboard handling stays in one place.
                    onMouseDown={(event) => event.preventDefault()}
                    onMouseEnter={() => setActive(index)}
                    onClick={() => pick(index)}
                    className={`flex cursor-pointer items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-sm transition-colors ${
                      isActive ? 'bg-brand-50 text-brand-700' : 'text-slate-700'
                    } ${isSelected ? 'font-semibold' : ''}`}
                  >
                    <span className="flex items-center gap-2">
                      {option.icon}
                      {option.label}
                    </span>
                    {isSelected && <Check size={16} aria-hidden="true" className="text-brand-600" />}
                  </li>
                );
              })}
            </motion.ul>
          )}
        </AnimatePresence>,
        document.body,
      )}
    </>
  );
}

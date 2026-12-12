import { LayoutGrid } from 'lucide-react';
import { motion } from 'motion/react';
import { CATEGORIES, type Category } from '../api/types';
import { CATEGORY_STYLES } from '../utils/categories';
import { spring } from '../utils/motion';

interface CategoryChipsProps {
  active: Category | '';
  onPick: (category: Category | '') => void;
}

/** One-tap category filters. The highlight glides to the active chip. */
export function CategoryChips({ active, onPick }: CategoryChipsProps) {
  const chips = [
    { value: '' as const, label: 'All', icon: LayoutGrid },
    ...CATEGORIES.map((category) => ({ value: category, label: CATEGORY_STYLES[category].label, icon: CATEGORY_STYLES[category].icon })),
  ];

  return (
    <div role="group" aria-label="Quick filters" className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 py-1 sm:mx-0 sm:px-0">
      {chips.map(({ value, label, icon: Icon }) => {
        const isActive = active === value;
        return (
          <motion.button
            key={label}
            type="button"
            aria-pressed={isActive}
            onClick={() => onPick(value)}
            whileTap={{ scale: 0.95 }}
            className={`relative isolate inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-2 rounded-full px-4 text-sm font-semibold transition-colors ${
              isActive ? 'text-white' : 'bg-white text-slate-700 ring-1 ring-slate-200 hover:ring-brand-200 hover:text-brand-700'
            }`}
          >
            {isActive && (
              <motion.span
                layoutId="category-chip"
                className="absolute inset-0 -z-10 rounded-full bg-gradient-to-r from-brand-600 to-fuchsia-600 shadow-md shadow-brand-600/25"
                transition={spring}
              />
            )}
            <Icon size={16} aria-hidden />
            {label}
          </motion.button>
        );
      })}
    </div>
  );
}
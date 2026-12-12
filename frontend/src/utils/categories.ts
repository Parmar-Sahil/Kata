import { Drama, Mic2, Music, Trophy, type LucideIcon } from 'lucide-react';
import type { Category } from '../api/types';

interface CategoryStyle {
  label: string;
  icon: LucideIcon;
  /** Gradient for the card banner */
  banner: string;
  /** Pill colours */
  pill: string;
}

export const CATEGORY_STYLES: Record<Category, CategoryStyle> = {
  CONCERT: {
    label: 'Concert',
    icon: Music,
    banner: 'from-fuchsia-500 to-brand-600',
    pill: 'bg-fuchsia-50 text-fuchsia-700 ring-fuchsia-200',
  },
  CONFERENCE: {
    label: 'Conference',
    icon: Mic2,
    banner: 'from-sky-500 to-indigo-600',
    pill: 'bg-sky-50 text-sky-700 ring-sky-200',
  },
  SPORTS: {
    label: 'Sports',
    icon: Trophy,
    banner: 'from-emerald-500 to-teal-600',
    pill: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  },
  THEATRE: {
    label: 'Theatre',
    icon: Drama,
    banner: 'from-amber-500 to-rose-500',
    pill: 'bg-amber-50 text-amber-700 ring-amber-200',
  },
};

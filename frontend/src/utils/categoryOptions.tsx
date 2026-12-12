import { CATEGORIES } from '../api/types';
import type { SelectOption } from '../components/Select';
import { CATEGORY_STYLES } from './categories';

/** Category choices for <Select>, each with its icon. Optionally starts with an "All categories" entry. */
export function categorySelectOptions({ includeAll = false } = {}): SelectOption[] {
  const options = CATEGORIES.map((category) => {
    const { label, icon: Icon } = CATEGORY_STYLES[category];
    return { value: category, label, icon: <Icon size={15} aria-hidden="true" className="text-slate-400" /> };
  });
  return includeAll ? [{ value: '', label: 'All categories' }, ...options] : options;
}

/** Start times every 30 minutes (HH:mm), plus `keep` when it is an existing off-grid time. */
export function timeSelectOptions(keep?: string): SelectOption[] {
  const times = Array.from({ length: 48 }, (_, i) => {
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${pad(Math.floor(i / 2))}:${i % 2 ? '30' : '00'}`;
  });
  if (keep && !times.includes(keep)) times.push(keep);
  return times.sort().map((time) => ({ value: time, label: timeLabel(time) }));
}

/** "19:30" -> "7:30 pm" */
export function timeLabel(time: string): string {
  const [hours, minutes] = time.split(':').map(Number);
  const hour12 = hours % 12 === 0 ? 12 : hours % 12;
  return `${hour12}:${String(minutes).padStart(2, '0')} ${hours < 12 ? 'am' : 'pm'}`;
}

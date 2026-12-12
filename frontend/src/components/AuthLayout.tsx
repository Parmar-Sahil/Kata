import { CalendarDays, Music, Ticket, Trophy } from 'lucide-react';
import { motion } from 'motion/react';
import type { ReactNode } from 'react';
import { fadeUp, stagger } from '../utils/motion';

const floatingTickets = [
  { icon: Music, label: 'Arijit Singh Live', meta: 'Mumbai · ₹2,499', tint: 'from-fuchsia-500 to-brand-600', className: 'top-[12%] right-[6%] rotate-6', delay: 0 },
  { icon: Trophy, label: 'IPL Final Watch Party', meta: 'Ahmedabad · ₹1,499', tint: 'from-emerald-500 to-teal-600', className: 'top-[24%] right-[40%] -rotate-3', delay: 1.2 },
  { icon: CalendarDays, label: 'React India', meta: 'Goa · ₹3,999', tint: 'from-sky-500 to-indigo-600', className: 'top-[70%] right-[8%] rotate-2', delay: 2.4 },
];

/** Split-screen frame shared by the login and register pages. */
export function AuthLayout({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <aside className="relative isolate hidden overflow-hidden bg-gradient-to-br from-brand-900 via-brand-700 to-fuchsia-600 p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <motion.div
          aria-hidden
          className="absolute -top-20 -left-20 -z-10 h-96 w-96 rounded-full bg-fuchsia-400/30 blur-3xl"
          animate={{ x: [0, 60, 0], y: [0, 40, 0] }}
          transition={{ duration: 16, repeat: Infinity, ease: 'easeInOut' }}
        />
        <motion.div
          aria-hidden
          className="absolute -right-24 -bottom-24 -z-10 h-96 w-96 rounded-full bg-orange-400/25 blur-3xl"
          animate={{ x: [0, -50, 0], y: [0, -30, 0] }}
          transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut' }}
        />

        {/* Decorative floating tickets */}
        {floatingTickets.map(({ icon: Icon, label, meta, tint, className, delay }) => (
          <motion.div
            key={label}
            aria-hidden
            className={`absolute w-56 rounded-2xl bg-white/10 p-3 shadow-2xl ring-1 ring-white/20 backdrop-blur-md ${className}`}
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: [0, -12, 0] }}
            transition={{ opacity: { duration: 0.6, delay: 0.3 + delay / 4 }, y: { duration: 6, repeat: Infinity, ease: 'easeInOut', delay } }}
          >
            <div className="flex items-center gap-3">
              <span className={`grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br ${tint}`}>
                <Icon size={18} />
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">{label}</p>
                <p className="text-xs text-white/70">{meta}</p>
              </div>
            </div>
          </motion.div>
        ))}

        <div className="flex items-center gap-2 text-lg font-bold">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-white/15">
            <Ticket size={20} aria-hidden />
          </span>
          Showtime
        </div>
        <motion.div variants={stagger(0.1, 0.1)} initial="hidden" animate="show" className="max-w-sm">
          <motion.h2 variants={fadeUp} className="text-4xl leading-tight font-extrabold">
            Concerts, conferences,
            <br /> matches and plays.
          </motion.h2>
          <motion.p variants={fadeUp} className="mt-4 text-white/75">
            Find what is on near you and book your seats in a few clicks.
          </motion.p>
        </motion.div>
        <p className="text-sm text-white/60">Built test-first for the Incubyte kata.</p>
      </aside>

      <main className="flex items-center justify-center px-4 py-12 sm:px-8">
        <motion.div variants={stagger(0.07)} initial="hidden" animate="show" className="w-full max-w-md">
          <motion.div variants={fadeUp} className="mb-8 flex items-center gap-2 text-lg font-bold text-brand-700 lg:hidden">
            <Ticket size={22} aria-hidden /> Showtime
          </motion.div>
          <motion.h1 variants={fadeUp} className="text-3xl font-extrabold tracking-tight text-slate-900">
            {title}
          </motion.h1>
          <motion.p variants={fadeUp} className="mt-1 text-sm text-slate-500">
            {subtitle}
          </motion.p>
          <motion.div variants={fadeUp} className="mt-8">
            {children}
          </motion.div>
        </motion.div>
      </main>
    </div>
  );
}
import { Ticket } from 'lucide-react';
import type { ReactNode } from 'react';

/** Split-screen frame shared by the login and register pages. */
export function AuthLayout({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <aside className="relative hidden overflow-hidden bg-gradient-to-br from-brand-900 via-brand-700 to-fuchsia-600 p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="flex items-center gap-2 text-lg font-bold">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-white/15">
            <Ticket size={20} />
          </span>
          Showtime
        </div>
        <div>
          <h2 className="text-4xl leading-tight font-extrabold">
            Concerts, conferences,
            <br /> matches and plays.
          </h2>
          <p className="mt-4 max-w-sm text-white/75">
            Find what is on near you and book your seats in a few clicks.
          </p>
        </div>
        <p className="text-sm text-white/60">Built test-first for the Incubyte kata.</p>
        <div className="pointer-events-none absolute -right-24 -bottom-24 h-80 w-80 rounded-full bg-white/10 blur-2xl" />
      </aside>

      <main className="flex items-center justify-center px-4 py-12 sm:px-8">
        <div className="w-full max-w-md animate-fade-in">
          <div className="mb-8 flex items-center gap-2 text-lg font-bold text-brand-700 lg:hidden">
            <Ticket size={22} /> Showtime
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">{title}</h1>
          <p className="mt-1 text-sm text-slate-500">{subtitle}</p>
          <div className="mt-8">{children}</div>
        </div>
      </main>
    </div>
  );
}

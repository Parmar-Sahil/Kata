import { Outlet } from 'react-router';
import { Navbar } from './Navbar';

export function AppLayout() {
  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="mx-auto max-w-6xl animate-fade-in px-4 pt-8 pb-28 sm:px-6 md:pb-16">
        <Outlet />
      </main>
    </div>
  );
}

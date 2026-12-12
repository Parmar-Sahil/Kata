import { motion } from 'motion/react';
import { Outlet, useLocation } from 'react-router';
import { softSpring } from '../utils/motion';
import { Navbar } from './Navbar';

export function AppLayout() {
  const { pathname } = useLocation();
  return (
    <div className="min-h-screen bg-[radial-gradient(ellipse_at_top,_var(--color-brand-50),_transparent_55%)]">
      <Navbar />
      {/* Keyed by path so each page gently rises in when you navigate. */}
      <motion.main
        key={pathname}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0, transition: softSpring }}
        className="mx-auto max-w-6xl px-4 pt-8 pb-28 sm:px-6 md:pb-16"
      >
        <Outlet />
      </motion.main>
    </div>
  );
}
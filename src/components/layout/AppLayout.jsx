import React from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Header from './Header';
import BottomNav from './BottomNav';
import Footer from './Footer';
import { useTheme } from '@/lib/ThemeContext';

// these pages fill the screen themselves: scrolling must not run out of them into the footer
const FULL_SCREEN = ['/discover', '/community-chat'];

export default function AppLayout() {
  const { isDark } = useTheme();
  const { pathname } = useLocation();

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header with Logo */}
      <Header />

      <main className="flex-1">
        <Outlet />
      </main>

      {/* Footer */}
      {!FULL_SCREEN.includes(pathname) && <Footer />}

      {/* Bottom Navigation */}
      <BottomNav />
    </div>
  );
}

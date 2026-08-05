import { useState, useEffect, useRef } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { cn } from '@/shared/lib/utils';
import { Sidebar } from './sidebar';
import { Header } from './header';
import { BookLoader } from '@/shared/ui/book-loader';

export function MainLayout() {
  const [isMobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();

  // Route transition loading state
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [fadeOut, setFadeOut] = useState(false);
  const prevPathRef = useRef(location.pathname);

  useEffect(() => {
    // Don't animate on initial mount
    if (prevPathRef.current === location.pathname) return;
    prevPathRef.current = location.pathname;

    setIsTransitioning(true);
    setFadeOut(false);

    const fadeTimer = setTimeout(() => {
      setFadeOut(true);
    }, 1600);

    const removeTimer = setTimeout(() => {
      setIsTransitioning(false);
      setFadeOut(false);
    }, 2000);

    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(removeTimer);
    };
  }, [location.pathname]);

  return (
    <div className="flex min-h-screen bg-[hsl(192,30%,4%)]">
      {/* Desktop sidebar */}
      <div className="hidden md:flex md:flex-shrink-0">
        <Sidebar />
      </div>

      {/* Mobile sidebar drawer */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          {/* Backdrop with enhanced blur */}
          <div
            className={cn(
              'fixed inset-0 bg-[hsl(192,30%,4%)]/75 backdrop-blur-md',
              'animate-fade-in'
            )}
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          {/* Drawer slides in from left */}
          <aside className="relative w-64 min-h-screen animate-slide-in-right shadow-2xl shadow-[hsl(192,30%,2%)]/80">
            <Sidebar onClose={() => setMobileMenuOpen(false)} />
          </aside>
        </div>
      )}

      <div className="flex flex-1 flex-col min-w-0">
        <Header onMenuToggle={() => setMobileMenuOpen((prev) => !prev)} />
        <main className="flex-1 overflow-auto relative" id="main-content">
          {/* Route transition book animation */}
          {isTransitioning && (
            <div className={cn(
              'absolute inset-0 z-40 flex items-center justify-center bg-[hsl(192,30%,4%)]',
              fadeOut && 'book-loader-exit'
            )}>
              <BookLoader inline />
            </div>
          )}

          {/* Page content with entry animation keyed by route */}
          <div
            key={location.pathname}
            className={cn('animate-fade-in', isTransitioning && 'opacity-0')}
          >
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}

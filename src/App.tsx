import { useState, useEffect } from 'react';
import { AppProviders } from '@/app/providers';
import { AppRouter } from '@/app/routers';
import { BookLoader } from '@/shared/ui/book-loader';
import { useAuthStore } from '@/features/auth/model/auth-store';

// Restore session synchronously before first render to prevent flash of login page
useAuthStore.getState().restoreSession();

export function App() {
  const [showSplash, setShowSplash] = useState(true);
  const [fadeOut, setFadeOut] = useState(false);

  useEffect(() => {
    const fadeTimer = setTimeout(() => {
      setFadeOut(true);
    }, 1600);

    const removeTimer = setTimeout(() => {
      setShowSplash(false);
    }, 2000);

    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(removeTimer);
    };
  }, []);

  if (showSplash) {
    return (
      <div className={fadeOut ? 'book-loader-exit' : ''}>
        <BookLoader />
      </div>
    );
  }

  return (
    <AppProviders>
      <AppRouter />
    </AppProviders>
  );
}

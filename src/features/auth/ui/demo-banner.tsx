import { useNavigate } from 'react-router-dom';
import { AlertTriangle } from 'lucide-react';
import { useAuthStore } from '@/features/auth/model/auth-store';

interface DemoBannerProps {
  onRegisterClick?: () => void;
}

/**
 * Non-dismissible sticky banner displayed when the app is in demo mode.
 * Indicates demo status and provides a CTA to register a real account.
 */
export const DemoBanner = ({ onRegisterClick }: DemoBannerProps) => {
  const isDemo = useAuthStore((state) => state.isDemo);
  const logout = useAuthStore((state) => state.logout);
  const navigate = useNavigate();

  if (!isDemo) {
    return null;
  }

  const handleRegisterClick = async () => {
    if (onRegisterClick) {
      onRegisterClick();
    } else {
      await logout();
      navigate('/login?tab=register');
    }
  };

  return (
    <div
      role="banner"
      aria-label="Indicador de modo demo"
      className="sticky top-0 z-50 flex w-full items-center justify-center gap-2 border-b border-amber-400/30 bg-amber-400/10 px-4 py-2"
    >
      <AlertTriangle
        size={16}
        strokeWidth={1.5}
        className="shrink-0 text-amber-300"
        aria-hidden="true"
      />
      <span className="text-sm font-medium text-amber-300">
        Modo Demo — Los datos son de ejemplo.
      </span>
      <button
        type="button"
        onClick={() => void handleRegisterClick()}
        className="ml-2 rounded-md bg-amber-400/20 px-3 py-1 text-xs font-semibold text-amber-200 transition-colors hover:bg-amber-400/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
      >
        Registrarse
      </button>
    </div>
  );
};

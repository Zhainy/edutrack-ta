import { useEffect, useState, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { User, Menu, ChevronDown, LogOut, Settings } from 'lucide-react';
import { cn } from '@/shared/lib/utils';
import { useStudentsStore } from '@/features/students';
import { ExportButton } from '@/features/export';
import { NotificationBell } from '@/features/crm/ui/notification-bell';
import { useAuthStore } from '@/features/auth';

const ROUTE_LABELS: Record<string, string> = {
  '/dashboard': 'Dashboard',
  '/students': 'Estudiantes',
  '/attendance': 'Asistencia',
  '/ingestion': 'Carga de Datos',
  '/analytics': 'Analítica',
  '/crm': 'CRM',
  '/ai-insights': 'AI Insights',
  '/settings': 'Configuración',
};

function getRouteLabel(pathname: string): string {
  if (pathname.startsWith('/students/')) return 'Perfil de Estudiante';
  return ROUTE_LABELS[pathname] ?? 'EduTrack TA';
}

interface HeaderProps {
  onMenuToggle?: () => void;
}

export function Header({ onMenuToggle }: HeaderProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const pageTitle = getRouteLabel(location.pathname);

  const cohorts = useStudentsStore((s) => s.cohorts);
  const activeCohortId = useStudentsStore((s) => s.activeCohortId);
  const setActiveCohort = useStudentsStore((s) => s.setActiveCohort);
  const loadCohorts = useStudentsStore((s) => s.loadCohorts);

  const displayName = useAuthStore((s) => s.displayName);
  const logout = useAuthStore((s) => s.logout);

  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    void loadCohorts();
  }, [loadCohorts]);

  // Close dropdown on outside click
  useEffect(() => {
    if (!isUserMenuOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setIsUserMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isUserMenuOpen]);

  // Close dropdown on Escape key
  useEffect(() => {
    if (!isUserMenuOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsUserMenuOpen(false);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isUserMenuOpen]);

  const handleLogout = async () => {
    setIsUserMenuOpen(false);
    await logout();
    navigate('/login', { replace: true });
  };

  const activeCohort = cohorts.find((c) => c.id === activeCohortId);

  return (
    <header
      className={cn(
        'sticky top-0 z-40 flex h-16 items-center justify-between px-4 md:px-6',
        'bg-[hsl(192,25%,7%)]/70 backdrop-blur-xl border-b border-[hsl(190,20%,13%)]/60',
        'supports-[backdrop-filter]:bg-[hsl(192,25%,7%)]/60'
      )}
    >
      {/* Left section */}
      <div className="flex items-center gap-3">
        {/* Mobile hamburger */}
        <button
          onClick={onMenuToggle}
          className={cn(
            'flex md:hidden items-center justify-center w-9 h-9 rounded-lg',
            'text-[hsl(185,15%,50%)] hover:text-[hsl(180,20%,90%)] hover:bg-[hsl(192,22%,13%)]',
            'transition-all duration-200 press-effect',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500'
          )}
          aria-label="Abrir menú"
        >
          <Menu size={20} strokeWidth={1.5} aria-hidden="true" />
        </button>

        <h1
          key={pageTitle}
          className="text-sm font-semibold text-[hsl(180,20%,92%)] animate-blur-in"
        >
          {pageTitle}
        </h1>
      </div>

      {/* Right section */}
      <div className="flex items-center gap-2">
        {/* Course selector */}
        {cohorts.length === 1 ? (
          <span className={cn(
            'hidden sm:inline-flex items-center px-2.5 py-1.5 rounded-lg',
            'text-xs font-mono font-medium',
            'bg-teal-500/10 text-teal-300 border border-teal-500/20',
            'transition-colors duration-200'
          )}>
            {activeCohort?.code ?? 'Sin curso'}
          </span>
        ) : cohorts.length > 1 ? (
          <div className="relative hidden sm:block group">
            <select
              value={activeCohortId ?? ''}
              onChange={(e) => setActiveCohort(e.target.value)}
              className={cn(
                'appearance-none px-3 py-1.5 pr-8 rounded-lg text-sm',
                'bg-[hsl(192,22%,11%)] border border-[hsl(190,20%,18%)] text-[hsl(180,20%,88%)]',
                'hover:border-[hsl(190,20%,25%)] hover:bg-[hsl(192,22%,13%)]',
                'focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500',
                'transition-all duration-200 cursor-pointer'
              )}
              aria-label="Seleccionar curso"
            >
              {cohorts.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code} — {c.name}
                </option>
              ))}
            </select>
            <ChevronDown
              size={14}
              strokeWidth={1.5}
              className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[hsl(185,15%,45%)] group-hover:text-[hsl(180,20%,65%)] transition-colors duration-200"
            />
          </div>
        ) : null}

        {/* Export */}
        <ExportButton cohortId={activeCohortId} cohortName={activeCohort?.name} />

        {/* Notifications */}
        <NotificationBell />

        {/* User menu */}
        <div className="relative" ref={userMenuRef}>
          <button
            onClick={() => setIsUserMenuOpen((prev) => !prev)}
            className={cn(
              'flex items-center gap-2 rounded-full',
              'pl-1 pr-1 md:pl-3 md:pr-2 py-1',
              'bg-[hsl(192,22%,11%)] border border-[hsl(190,20%,18%)] text-[hsl(185,15%,60%)]',
              'hover:border-teal-500/30 hover:bg-[hsl(192,22%,14%)] hover:text-teal-300',
              'transition-all duration-200 press-effect',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 focus-visible:ring-offset-2 focus-visible:ring-offset-[hsl(192,25%,7%)]'
            )}
            aria-label="Menú de usuario"
            aria-expanded={isUserMenuOpen}
            aria-haspopup="true"
          >
            {displayName && (
              <span className="hidden md:inline text-sm text-[hsl(180,20%,88%)] max-w-[120px] truncate">
                {displayName}
              </span>
            )}
            <span className="flex items-center justify-center w-7 h-7 rounded-full bg-[hsl(192,22%,15%)]">
              <User size={14} strokeWidth={1.5} aria-hidden="true" />
            </span>
          </button>

          {/* Dropdown menu */}
          {isUserMenuOpen && (
            <div
              className={cn(
                'absolute right-0 top-full mt-2 w-56',
                'bg-slate-800 border border-slate-700 rounded-lg shadow-lg',
                'py-1 z-50'
              )}
              role="menu"
              aria-label="Opciones de usuario"
            >
              {/* User name display */}
              <div className="px-3 py-2 border-b border-slate-700">
                <p className="text-sm font-medium text-slate-100 truncate">
                  {displayName ?? 'Usuario'}
                </p>
              </div>

              {/* Settings action */}
              <button
                onClick={() => {
                  setIsUserMenuOpen(false);
                  navigate('/settings');
                }}
                className={cn(
                  'flex w-full items-center gap-2 px-3 py-2 text-sm',
                  'text-slate-300 hover:bg-slate-700 hover:text-slate-300',
                  'rounded-md mx-1 mt-1',
                  'transition-colors duration-150',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500'
                )}
                role="menuitem"
              >
                <Settings size={16} strokeWidth={1.5} aria-hidden="true" />
                Configuración
              </button>

              {/* Logout action */}
              <button
                onClick={() => void handleLogout()}
                className={cn(
                  'flex w-full items-center gap-2 px-3 py-2 text-sm',
                  'text-slate-300 hover:bg-slate-700 hover:text-rose-400',
                  'rounded-md mx-1 mt-1',
                  'transition-colors duration-150',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500'
                )}
                role="menuitem"
              >
                <LogOut size={16} strokeWidth={1.5} aria-hidden="true" />
                Cerrar sesión
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

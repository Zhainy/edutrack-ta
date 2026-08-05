import { NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  Upload,
  BarChart3,
  MessageSquare,
  Settings,
  GraduationCap,
  Calendar,
  Brain,
  X,
  Sparkles,
} from 'lucide-react';
import { cn } from '@/shared/lib/utils';
import { ROUTES } from '@/shared/config/constants';

import type { LucideProps } from 'lucide-react';
import type { ForwardRefExoticComponent, RefAttributes } from 'react';

type IconComponent = ForwardRefExoticComponent<Omit<LucideProps, 'ref'> & RefAttributes<SVGSVGElement>>;

interface NavItem {
  path: string;
  label: string;
  icon: IconComponent;
}

const NAV_ITEMS: NavItem[] = [
  { path: ROUTES.DASHBOARD, label: 'Dashboard', icon: LayoutDashboard },
  { path: ROUTES.STUDENTS, label: 'Estudiantes', icon: Users },
  { path: ROUTES.ATTENDANCE, label: 'Asistencia', icon: Calendar },
  { path: ROUTES.INGESTION, label: 'Carga de Datos', icon: Upload },
  { path: ROUTES.ANALYTICS, label: 'Analítica', icon: BarChart3 },
  { path: ROUTES.CRM, label: 'CRM', icon: MessageSquare },
  { path: ROUTES.AI_INSIGHTS, label: 'AI Insights', icon: Brain },
  { path: ROUTES.SETTINGS, label: 'Configuración', icon: Settings },
];

interface SidebarProps {
  onClose?: () => void;
}

export function Sidebar({ onClose }: SidebarProps) {
  const location = useLocation();

  return (
    <aside className="flex flex-col w-64 min-h-screen bg-[hsl(192,25%,7%)] border-r border-[hsl(190,20%,13%)]">
      {/* Logo + close button */}
      <div className="flex items-center justify-between px-5 py-5 border-b border-[hsl(190,20%,13%)]">
        <NavLink to="/dashboard" className="flex items-center gap-3 min-w-0 group/logo" onClick={onClose}>
          <div className="relative flex items-center justify-center w-9 h-9 rounded-xl bg-gradient-to-br from-teal-500 to-emerald-500 flex-shrink-0 shadow-lg shadow-teal-500/20 group">
            <GraduationCap size={18} strokeWidth={1.5} className="text-white" />
            {/* Subtle glow ring on logo */}
            <div className="absolute inset-0 rounded-xl bg-gradient-to-br from-teal-500 to-emerald-500 opacity-0 group-hover/logo:opacity-30 blur-md transition-opacity duration-500" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-bold text-[hsl(180,20%,92%)] leading-tight tracking-tight">EduTrack TA</p>
            <p className="text-[11px] text-[hsl(185,15%,45%)] leading-tight truncate">Sistema de Seguimiento</p>
          </div>
        </NavLink>
        {onClose && (
          <button
            onClick={onClose}
            className={cn(
              'flex items-center justify-center w-8 h-8 rounded-lg md:hidden',
              'text-[hsl(185,15%,50%)] hover:text-[hsl(180,20%,90%)] hover:bg-[hsl(192,22%,13%)] transition-all duration-200 press-effect',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500'
            )}
            aria-label="Cerrar menú"
          >
            <X size={18} strokeWidth={1.5} aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4" aria-label="Navegación principal">
        <ul className="flex flex-col gap-0.5" role="list">
          {NAV_ITEMS.map(({ path, label, icon: Icon }) => {
            const isActive =
              path === ROUTES.DASHBOARD
                ? location.pathname === path ||
                  location.pathname === '/' ||
                  location.pathname === '/dashboard'
                : location.pathname.startsWith(path);

            return (
              <li key={path}>
                <NavLink
                  to={path}
                  onClick={onClose}
                  end={path === ROUTES.DASHBOARD}
                  aria-current={isActive ? 'page' : undefined}
                  className={cn(
                    'group relative flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium',
                    'transition-all duration-200 ease-out',
                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500',
                    isActive
                      ? 'text-teal-200'
                      : 'text-[hsl(185,15%,50%)] hover:text-[hsl(180,20%,90%)] active:scale-[0.98]'
                  )}
                >
                  {/* Active background with glow */}
                  {isActive && (
                    <span
                      className="absolute inset-0 rounded-lg bg-teal-500/10 border border-teal-500/20 glow-teal-sm"
                      aria-hidden="true"
                    />
                  )}

                  {/* Hover background (only for inactive items) */}
                  {!isActive && (
                    <span
                      className="absolute inset-0 rounded-lg bg-transparent group-hover:bg-[hsl(192,22%,11%)] transition-colors duration-200"
                      aria-hidden="true"
                    />
                  )}

                  {/* Active indicator bar */}
                  {isActive && (
                    <span
                      className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-5 rounded-r-full bg-gradient-to-b from-teal-400 to-emerald-400"
                      aria-hidden="true"
                    />
                  )}

                  <Icon
                    size={18}
                    strokeWidth={1.5}
                    className={cn(
                      'relative z-10 transition-all duration-200',
                      isActive
                        ? 'text-teal-400'
                        : 'text-[hsl(190,15%,38%)] group-hover:text-[hsl(180,20%,70%)]'
                    )}
                    aria-hidden="true"
                  />
                  <span className="relative z-10">{label}</span>

                  {/* AI badge for AI Insights */}
                  {path === ROUTES.AI_INSIGHTS && (
                    <Sparkles
                      size={12}
                      strokeWidth={1.5}
                      className={cn(
                        'relative z-10 ml-auto',
                        isActive ? 'text-emerald-400' : 'text-[hsl(190,15%,30%)] group-hover:text-[hsl(185,15%,50%)]'
                      )}
                      aria-hidden="true"
                    />
                  )}
                </NavLink>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Footer */}
      <div className="px-5 py-4 border-t border-[hsl(190,20%,13%)]">
        <div className="flex items-center justify-between">
          <p className="text-[11px] text-[hsl(190,12%,35%)] font-medium tracking-wide">EduTrack TA</p>
          <span className="text-[10px] font-mono text-[hsl(172,40%,45%)] bg-teal-500/8 border border-teal-500/15 px-1.5 py-0.5 rounded">
            v2.5.0
          </span>
        </div>
      </div>
    </aside>
  );
}

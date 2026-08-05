import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { GraduationCap } from 'lucide-react';
import { LoginForm } from '@/features/auth/ui/login-form';
import { RegisterForm } from '@/features/auth/ui/register-form';
import { useAuthStore } from '@/features/auth/model/auth-store';
import { getIntendedUrl } from '@/features/auth/ui/auth-guard';

type AuthTab = 'login' | 'register';

/**
 * Public login page with tab switcher between login and registration forms,
 * plus a demo access button.
 */
export const LoginPage = () => {
  const [activeTab, setActiveTab] = useState<AuthTab>('login');
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const startDemo = useAuthStore((state) => state.startDemo);
  const isLoading = useAuthStore((state) => state.isLoading);

  // Redirect authenticated users to dashboard (Requirement 3.7)
  if (isAuthenticated) {
    const intendedUrl = getIntendedUrl();
    return <Navigate to={intendedUrl ?? '/dashboard'} replace />;
  }

  const handleDemoClick = async () => {
    await startDemo();
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-950 px-4">
      <div className="w-full max-w-[448px] rounded-xl border border-slate-800 bg-slate-900 p-8">
        {/* Logo */}
        <div className="mb-6 flex flex-col items-center gap-2">
          <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-gradient-to-r from-indigo-500 to-cyan-400">
            <GraduationCap size={28} strokeWidth={1.5} className="text-white" />
          </div>
          <h1 className="text-xl font-semibold text-slate-100">EduTrack TA</h1>
        </div>

        {/* Tab Switcher */}
        <div className="mb-6 flex rounded-lg border border-slate-700 bg-slate-800/50 p-1">
          <button
            type="button"
            onClick={() => setActiveTab('login')}
            className={`flex-1 rounded-md px-4 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
              activeTab === 'login'
                ? 'bg-slate-700 text-slate-100'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Iniciar Sesión
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('register')}
            className={`flex-1 rounded-md px-4 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
              activeTab === 'register'
                ? 'bg-slate-700 text-slate-100'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Registro
          </button>
        </div>

        {/* Forms */}
        {activeTab === 'login' ? <LoginForm /> : <RegisterForm />}

        {/* Demo Access */}
        <div className="mt-6 border-t border-slate-800 pt-6">
          <button
            type="button"
            onClick={handleDemoClick}
            disabled={isLoading}
            className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-2.5 text-sm font-medium text-slate-300 transition-colors hover:bg-slate-700 hover:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Acceso Demo
          </button>
          <p className="mt-2 text-center text-xs text-slate-500">
            Explora la app con datos de ejemplo sin crear cuenta
          </p>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;

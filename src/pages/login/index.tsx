import { useState } from 'react';
import { Navigate, useSearchParams } from 'react-router-dom';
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
  const [searchParams] = useSearchParams();
  const initialTab = searchParams.get('tab') === 'register' ? 'register' : 'login';
  const [activeTab, setActiveTab] = useState<AuthTab>(initialTab);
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
    <div className="flex min-h-screen items-center justify-center bg-[hsl(192,30%,4%)] px-4">
      <div className="w-full max-w-[448px] rounded-xl border border-[hsl(190,20%,13%)] bg-[hsl(192,25%,7%)] p-8">
        {/* Logo */}
        <div className="mb-6 flex flex-col items-center gap-2">
          <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-gradient-to-r from-teal-500 to-emerald-500 shadow-lg shadow-teal-500/20">
            <GraduationCap size={28} strokeWidth={1.5} className="text-white" />
          </div>
          <h1 className="text-xl font-semibold text-[hsl(180,20%,92%)]">EduTrack TA</h1>
        </div>

        {/* Tab Switcher */}
        <div className="mb-6 flex rounded-lg border border-[hsl(190,20%,18%)] bg-[hsl(192,22%,11%)] p-1">
          <button
            type="button"
            onClick={() => setActiveTab('login')}
            className={`flex-1 rounded-md px-4 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 ${
              activeTab === 'login'
                ? 'bg-[hsl(192,22%,13%)] text-[hsl(180,20%,92%)]'
                : 'text-[hsl(185,15%,50%)] hover:text-[hsl(180,20%,90%)]'
            }`}
          >
            Iniciar Sesión
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('register')}
            className={`flex-1 rounded-md px-4 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 ${
              activeTab === 'register'
                ? 'bg-[hsl(192,22%,13%)] text-[hsl(180,20%,92%)]'
                : 'text-[hsl(185,15%,50%)] hover:text-[hsl(180,20%,90%)]'
            }`}
          >
            Registro
          </button>
        </div>

        {/* Forms */}
        {activeTab === 'login' ? <LoginForm /> : <RegisterForm />}

        {/* Demo Access */}
        <div className="mt-6 border-t border-[hsl(190,20%,13%)] pt-6">
          <button
            type="button"
            onClick={handleDemoClick}
            disabled={isLoading}
            className="w-full rounded-lg border border-[hsl(190,20%,18%)] bg-[hsl(192,22%,11%)] px-4 py-2.5 text-sm font-medium text-[hsl(185,15%,50%)] transition-colors hover:bg-[hsl(192,22%,13%)] hover:text-[hsl(180,20%,90%)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Acceso Demo
          </button>
          <p className="mt-2 text-center text-xs text-[hsl(185,15%,45%)]">
            Explora la app con datos de ejemplo sin crear cuenta
          </p>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;

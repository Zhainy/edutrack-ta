import { useEffect, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2 } from 'lucide-react';

import { LoginSchema, type LoginFormData } from '@/features/auth/lib/validation-schemas';
import { useAuthStore } from '@/features/auth/model/auth-store';

interface LoginFormProps {
  onSuccess?: () => void;
}

export const LoginForm = ({ onSuccess }: LoginFormProps) => {
  const { isLoading, error, login, clearError } = useAuthStore();
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormData>({
    resolver: zodResolver(LoginSchema),
  });

  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  const onSubmit = async (data: LoginFormData) => {
    timeoutRef.current = setTimeout(() => {
      useAuthStore.setState({ isLoading: false, error: 'Tiempo de espera agotado. Intente nuevamente.' });
    }, 30_000);

    await login(data.email, data.password);

    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }

    // Only invoke onSuccess if auth succeeded (no error set after login)
    const { error: loginError } = useAuthStore.getState();
    if (!loginError) {
      onSuccess?.();
    }
  };

  const handleInputChange = () => {
    if (error) {
      clearError();
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
      <div className="space-y-1.5">
        <label htmlFor="login-email" className="text-slate-400 text-sm font-medium">
          Correo electrónico
        </label>
        <input
          id="login-email"
          type="email"
          autoComplete="email"
          placeholder="tu@correo.com"
          disabled={isLoading}
          aria-invalid={errors.email ? 'true' : undefined}
          aria-describedby={errors.email ? 'login-email-error' : undefined}
          className="w-full bg-slate-800/50 border border-slate-700 rounded-lg px-4 py-2.5 text-slate-100 placeholder:text-slate-500 focus:border-teal-500 focus:ring-1 focus:ring-teal-500/30 focus-visible:outline-none disabled:opacity-50 disabled:cursor-not-allowed"
          {...register('email', { onChange: handleInputChange })}
        />
        {errors.email && (
          <p id="login-email-error" className="text-rose-500 text-sm" role="alert">
            {errors.email.message}
          </p>
        )}
      </div>

      <div className="space-y-1.5">
        <label htmlFor="login-password" className="text-slate-400 text-sm font-medium">
          Contraseña
        </label>
        <input
          id="login-password"
          type="password"
          autoComplete="current-password"
          placeholder="••••••••"
          disabled={isLoading}
          aria-invalid={errors.password ? 'true' : undefined}
          aria-describedby={errors.password ? 'login-password-error' : undefined}
          className="w-full bg-slate-800/50 border border-slate-700 rounded-lg px-4 py-2.5 text-slate-100 placeholder:text-slate-500 focus:border-teal-500 focus:ring-1 focus:ring-teal-500/30 focus-visible:outline-none disabled:opacity-50 disabled:cursor-not-allowed"
          {...register('password', { onChange: handleInputChange })}
        />
        {errors.password && (
          <p id="login-password-error" className="text-rose-500 text-sm" role="alert">
            {errors.password.message}
          </p>
        )}
      </div>

      <button
        type="submit"
        disabled={isLoading}
        className="w-full h-10 bg-gradient-to-r from-teal-500 to-emerald-500 text-white font-medium rounded-lg hover:from-teal-600 hover:to-emerald-600 focus-visible:ring-2 focus-visible:ring-teal-500 focus-visible:ring-offset-2 focus-visible:ring-offset-[hsl(192,30%,4%)] disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2"
      >
        {isLoading ? (
          <>
            <Loader2 size={20} strokeWidth={1.5} className="animate-spin" />
            <span>Cargando...</span>
          </>
        ) : (
          <span>Iniciar Sesión</span>
        )}
      </button>

      {error && (
        <p className="text-rose-500 text-sm text-center" role="alert">
          {error}
        </p>
      )}
    </form>
  );
};

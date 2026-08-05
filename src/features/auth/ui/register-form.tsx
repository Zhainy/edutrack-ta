import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2, Eye, EyeOff, Check, X } from 'lucide-react';
import { useAuthStore } from '@/features/auth/model/auth-store';
import { RegisterSchema, type RegisterFormData } from '@/features/auth/lib/validation-schemas';
import { PasswordStrength } from './password-strength';

interface RegisterFormProps {
  onSuccess?: () => void;
}

export const RegisterForm = ({ onSuccess }: RegisterFormProps) => {
  const { register: registerUser, isLoading, error, clearError } = useAuthStore();
  const hasErrorRef = useRef(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
  } = useForm<RegisterFormData>({
    resolver: zodResolver(RegisterSchema),
    defaultValues: {
      name: '',
      email: '',
      password: '',
      confirmPassword: '',
    },
  });

  // Track when an error appears to clear password fields
  useEffect(() => {
    if (error && !hasErrorRef.current) {
      hasErrorRef.current = true;
      setValue('password', '');
      setValue('confirmPassword', '');
    }
    if (!error) {
      hasErrorRef.current = false;
    }
  }, [error, setValue]);

  // Clear store error on any input change
  const handleInputChange = () => {
    if (error) {
      clearError();
    }
  };

  const onSubmit = async (data: RegisterFormData) => {
    await registerUser(data.name, data.email, data.password);

    // Check if registration was successful (no error in store after call)
    const currentError = useAuthStore.getState().error;
    if (!currentError && onSuccess) {
      onSuccess();
    }
  };

  const passwordValue = watch('password');
  const confirmPasswordValue = watch('confirmPassword');

  const inputClassName =
    'w-full bg-slate-800/50 border border-slate-700 rounded-lg px-4 py-2.5 text-slate-100 placeholder:text-slate-500 focus:border-teal-500 focus:ring-1 focus:ring-teal-500/30 focus-visible:outline-none disabled:opacity-50 disabled:cursor-not-allowed';

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
      {/* Full Name Field */}
      <div className="space-y-1.5">
        <label
          htmlFor="register-name"
          className="text-slate-400 text-sm font-medium"
        >
          Nombre completo
        </label>
        <input
          id="register-name"
          type="text"
          placeholder="Tu nombre completo"
          aria-invalid={!!errors.name}
          disabled={isLoading}
          className={inputClassName}
          {...register('name', { onChange: handleInputChange })}
        />
        {errors.name && (
          <p className="text-rose-500 text-sm" role="alert">
            {errors.name.message}
          </p>
        )}
      </div>

      {/* Email Field */}
      <div className="space-y-1.5">
        <label
          htmlFor="register-email"
          className="text-slate-400 text-sm font-medium"
        >
          Correo electrónico
        </label>
        <input
          id="register-email"
          type="email"
          placeholder="tu@correo.com"
          aria-invalid={!!errors.email}
          disabled={isLoading}
          className={inputClassName}
          {...register('email', { onChange: handleInputChange })}
        />
        {errors.email && (
          <p className="text-rose-500 text-sm" role="alert">
            {errors.email.message}
          </p>
        )}
      </div>

      {/* Password Field */}
      <div className="space-y-1.5">
        <label
          htmlFor="register-password"
          className="text-slate-400 text-sm font-medium"
        >
          Contraseña
        </label>
        <div className="relative">
          <input
            id="register-password"
            type={showPassword ? 'text' : 'password'}
            placeholder="Mínimo 8 caracteres"
            aria-invalid={!!errors.password}
            disabled={isLoading}
            className={`${inputClassName} pr-10`}
            {...register('password', { onChange: handleInputChange })}
          />
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 transition-colors focus-visible:outline-none focus-visible:text-slate-300"
            aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
            tabIndex={-1}
          >
            {showPassword ? <EyeOff size={18} strokeWidth={1.5} /> : <Eye size={18} strokeWidth={1.5} />}
          </button>
        </div>
        {passwordValue && <PasswordStrength password={passwordValue} />}
        {errors.password && (
          <p className="text-rose-500 text-sm" role="alert">
            {errors.password.message}
          </p>
        )}
      </div>

      {/* Confirm Password Field */}
      <div className="space-y-1.5">
        <label
          htmlFor="register-confirm-password"
          className="text-slate-400 text-sm font-medium"
        >
          Confirmar contraseña
        </label>
        <div className="relative">
          <input
            id="register-confirm-password"
            type={showConfirmPassword ? 'text' : 'password'}
            placeholder="Repite tu contraseña"
            aria-invalid={!!errors.confirmPassword}
            disabled={isLoading}
            className={`${inputClassName} pr-10`}
            {...register('confirmPassword', { onChange: handleInputChange })}
          />
          <button
            type="button"
            onClick={() => setShowConfirmPassword(!showConfirmPassword)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 transition-colors focus-visible:outline-none focus-visible:text-slate-300"
            aria-label={showConfirmPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
            tabIndex={-1}
          >
            {showConfirmPassword ? <EyeOff size={18} strokeWidth={1.5} /> : <Eye size={18} strokeWidth={1.5} />}
          </button>
        </div>
        {confirmPasswordValue && (
          <p className={`text-xs flex items-center gap-1 mt-1 ${
            passwordValue === confirmPasswordValue ? 'text-emerald-400' : 'text-rose-400'
          }`}>
            {passwordValue === confirmPasswordValue ? (
              <><Check size={12} strokeWidth={2.5} /> Las contraseñas coinciden</>
            ) : (
              <><X size={12} strokeWidth={2.5} /> Las contraseñas no coinciden</>
            )}
          </p>
        )}
        {errors.confirmPassword && (
          <p className="text-rose-500 text-sm" role="alert">
            {errors.confirmPassword.message}
          </p>
        )}
      </div>

      {/* Submit Button */}
      <button
        type="submit"
        disabled={isLoading}
        className="w-full bg-gradient-to-r from-teal-500 to-emerald-500 text-white font-medium py-2.5 rounded-lg hover:from-teal-600 hover:to-emerald-600 transition-all disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 focus-visible:ring-offset-2 focus-visible:ring-offset-[hsl(192,25%,7%)]"
      >
        {isLoading ? (
          <span className="flex items-center justify-center gap-2">
            <Loader2 className="animate-spin" size={20} strokeWidth={1.5} />
            Cargando...
          </span>
        ) : (
          'Crear cuenta'
        )}
      </button>

      {/* General registration error (e.g., duplicate email) */}
      {error && (
        <p className="text-rose-500 text-sm text-center" role="alert">
          {error}
        </p>
      )}
    </form>
  );
};

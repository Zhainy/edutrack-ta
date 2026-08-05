import { Check } from 'lucide-react';

interface PasswordStrengthProps {
  password: string;
}

interface Criterion {
  label: string;
  test: (password: string) => boolean;
}

const CRITERIA: Criterion[] = [
  { label: 'Mínimo 8 caracteres', test: (p) => p.length >= 8 },
  { label: 'Una letra minúscula', test: (p) => /[a-z]/.test(p) },
  { label: 'Una letra mayúscula', test: (p) => /[A-Z]/.test(p) },
  { label: 'Un número', test: (p) => /[0-9]/.test(p) },
  { label: 'Un carácter especial (!@#$...)', test: (p) => /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?~`]/.test(p) },
];

const LEVELS = [
  { label: '', width: '0%', color: '', textColor: '' },
  { label: 'Muy débil', width: '20%', color: 'bg-rose-500', textColor: 'text-rose-500' },
  { label: 'Débil', width: '40%', color: 'bg-rose-400', textColor: 'text-rose-400' },
  { label: 'Aceptable', width: '60%', color: 'bg-amber-400', textColor: 'text-amber-400' },
  { label: 'Fuerte', width: '80%', color: 'bg-emerald-400', textColor: 'text-emerald-400' },
  { label: 'Muy fuerte', width: '100%', color: 'bg-emerald-500', textColor: 'text-emerald-500' },
];

export const PasswordStrength = ({ password }: PasswordStrengthProps) => {
  if (!password) return null;

  const results = CRITERIA.map((criterion) => ({
    ...criterion,
    met: criterion.test(password),
  }));

  const level = results.filter((r) => r.met).length;
  const currentLevel = LEVELS[level];

  return (
    <div className="mt-2">
      {/* Progress bar */}
      <div
        className="h-1.5 rounded-full bg-slate-700/50 overflow-hidden"
        role="progressbar"
        aria-label="Fortaleza de la contraseña"
        aria-valuenow={level}
        aria-valuemin={0}
        aria-valuemax={5}
      >
        <div
          className={`h-full rounded-full transition-all duration-300 ${currentLevel.color}`}
          style={{ width: currentLevel.width }}
        />
      </div>

      {/* Label */}
      {currentLevel.label && (
        <p className={`text-xs mt-1 ${currentLevel.textColor}`}>
          {currentLevel.label}
        </p>
      )}

      {/* Hints */}
      <ul className="mt-2 space-y-0.5">
        {results.map((result) => (
          <li
            key={result.label}
            className={`text-xs flex items-center gap-1.5 ${
              result.met ? 'text-emerald-400' : 'text-slate-500'
            }`}
          >
            {result.met ? (
              <Check size={12} strokeWidth={2.5} aria-hidden="true" />
            ) : (
              <span aria-hidden="true">•</span>
            )}
            {result.label}
          </li>
        ))}
      </ul>
    </div>
  );
};

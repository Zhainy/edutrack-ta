import { useNavigate } from 'react-router-dom';
import { Home, ArrowLeft } from 'lucide-react';

export function NotFoundPage() {
  const navigate = useNavigate();

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[hsl(192,30%,4%)] px-4 text-center">
      <div className="space-y-6">
        {/* 404 number */}
        <h1 className="text-8xl font-bold bg-gradient-to-r from-teal-500 to-emerald-500 bg-clip-text text-transparent">
          404
        </h1>

        {/* Message */}
        <div className="space-y-2">
          <h2 className="text-xl font-semibold text-[hsl(180,20%,92%)]">
            Página no encontrada
          </h2>
          <p className="text-sm text-[hsl(185,15%,50%)] max-w-md">
            La página que buscas no existe o ha sido movida. Verifica la URL o vuelve al inicio.
          </p>
        </div>

        {/* Actions */}
        <div className="flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="flex items-center gap-2 rounded-lg border border-[hsl(190,20%,18%)] bg-[hsl(192,22%,11%)] px-4 py-2.5 text-sm font-medium text-[hsl(185,15%,50%)] transition-colors hover:bg-[hsl(192,22%,13%)] hover:text-[hsl(180,20%,90%)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500"
          >
            <ArrowLeft size={16} strokeWidth={1.5} />
            Volver
          </button>
          <button
            type="button"
            onClick={() => navigate('/dashboard', { replace: true })}
            className="flex items-center gap-2 rounded-lg bg-gradient-to-r from-teal-500 to-emerald-500 px-4 py-2.5 text-sm font-medium text-white transition-all hover:from-teal-600 hover:to-emerald-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 focus-visible:ring-offset-2 focus-visible:ring-offset-[hsl(192,30%,4%)]"
          >
            <Home size={16} strokeWidth={1.5} />
            Ir al inicio
          </button>
        </div>
      </div>
    </div>
  );
}

export default NotFoundPage;

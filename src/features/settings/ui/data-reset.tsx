import { useState } from 'react';
import { AlertTriangle, Trash2 } from 'lucide-react';
import { toast } from '@/shared/ui/toast';
import { Button } from '@/shared/ui/button';
import { clearAllData } from '@/shared/lib/database-helpers';

export function DataReset() {
  const [confirming, setConfirming] = useState(false);
  const [isClearing, setIsClearing] = useState(false);

  const handleReset = async () => {
    if (!confirming) {
      setConfirming(true);
      return;
    }
    setIsClearing(true);
    try {
      await clearAllData();
      try {
        localStorage.removeItem('edutrack-active-cohort');
      } catch {
        /* noop */
      }
      toast.success('Datos restablecidos', 'La base de datos fue limpiada. Recarga la página.');
      window.location.reload();
    } catch (err) {
      toast.error('Error al restablecer datos', err instanceof Error ? err.message : 'Error desconocido');
      setIsClearing(false);
      setConfirming(false);
    }
  };

  return (
    <div className="rounded-xl border border-rose-500/20 bg-rose-500/5 p-4">
      <div className="flex items-start gap-3">
        <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-rose-500/10 text-rose-400">
          <AlertTriangle size={16} strokeWidth={1.5} />
        </div>
        <div className="flex-1 min-w-0">
          <h4 className="text-sm font-semibold text-slate-100">Restablecer datos</h4>
          <p className="mt-1 text-xs text-slate-400">
            Elimina todos los estudiantes, asistencias, progresos, dedicación, syllabus, notas y
            cargas. Vuelve a cargar los archivos desde &quot;Carga de Datos&quot; para partir
            limpio. Esta acción no se puede deshacer.
          </p>
          <Button
            variant="danger"
            size="sm"
            className="mt-3"
            leftIcon={<Trash2 size={14} strokeWidth={1.5} />}
            onClick={handleReset}
            disabled={isClearing}
          >
            {confirming ? '¿Confirmar limpieza total?' : 'Restablecer datos'}
          </Button>
        </div>
      </div>
    </div>
  );
}
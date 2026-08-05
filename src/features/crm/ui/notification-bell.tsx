import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { Bell, AlertTriangle, CheckCheck, Trash2 } from 'lucide-react';
import { cn } from '@/shared/lib/utils';
import { db } from '@/shared/lib/database';
import { getAllNotes } from '../api/crm-api';
import { useStudentsStore } from '@/features/students';
import type { Note } from '@/entities/note';

const PRIORITY: Record<Note['priority'], { label: string; dot: string }> = {
  urgent: { label: 'Urgente', dot: 'bg-rose-500' },
  high: { label: 'Alta', dot: 'bg-amber-400' },
  medium: { label: 'Media', dot: 'bg-sky-400' },
  low: { label: 'Baja', dot: 'bg-[hsl(190,15%,38%)]' },
};

export function NotificationBell() {
  const navigate = useNavigate();
  const activeCohortId = useStudentsStore((s) => s.activeCohortId);

  const [notifications, setNotifications] = useState<Note[]>([]);
  const [studentNames, setStudentNames] = useState<Map<string, string>>(new Map());
  const [open, setOpen] = useState(false);
  const [clearing, setClearing] = useState(false);

  const load = useCallback(async () => {
    const pending = await getAllNotes({ status: 'pending', cohortId: activeCohortId ?? undefined });
    const cohortStudents = activeCohortId
      ? await db.students.where('cohortId').equals(activeCohortId).toArray()
      : await db.students.toArray();

    const nameMap = new Map<string, string>();
    for (const s of cohortStudents) nameMap.set(s.id, s.fullName);
    setStudentNames(nameMap);

    pending.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    setNotifications(pending);
  }, [activeCohortId]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleClearAll = useCallback(async () => {
    if (notifications.length === 0) return;
    setClearing(true);
    const now = new Date().toISOString();
    const updates = notifications.map((note) =>
      db.notes.update(note.id, {
        isCompleted: true,
        completedAt: now,
        updatedAt: now,
      })
    );
    await Promise.all(updates);
    setNotifications([]);
    setClearing(false);
  }, [notifications]);

  const pendingCount = notifications.length;
  const urgentCount = notifications.filter((n) => n.priority === 'urgent').length;

  return (
    <DropdownMenu.Root open={open} onOpenChange={setOpen}>
      <DropdownMenu.Trigger asChild>
        <button
          className={cn(
            'relative flex items-center justify-center w-9 h-9 rounded-lg',
            'text-[hsl(185,15%,50%)] hover:text-[hsl(180,20%,90%)] hover:bg-[hsl(192,22%,13%)]',
            'transition-all duration-200 press-effect',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500',
            open && 'bg-[hsl(192,22%,13%)] text-[hsl(180,20%,90%)]'
          )}
          aria-label={`Notificaciones${pendingCount > 0 ? `: ${pendingCount} pendientes` : ''}`}
        >
          <Bell
            size={18}
            strokeWidth={1.5}
            className={cn(
              'transition-transform duration-200',
              open && 'scale-110'
            )}
            aria-hidden="true"
          />
          {pendingCount > 0 && (
            <span
              className={cn(
                'absolute -top-1 -right-1 flex items-center justify-center',
                'min-w-[18px] h-[18px] px-1 rounded-full',
                'text-[10px] font-bold text-white',
                'animate-bounce-subtle badge-pulse',
                urgentCount > 0 ? 'bg-rose-500' : 'bg-teal-500'
              )}
            >
              {pendingCount}
            </span>
          )}
        </button>
      </DropdownMenu.Trigger>

      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={8}
          className={cn(
            'z-50 min-w-[320px] max-w-[380px] rounded-xl',
            'border border-[hsl(190,20%,16%)] bg-[hsl(192,25%,9%)]/95 backdrop-blur-xl',
            'shadow-2xl shadow-[hsl(192,30%,3%)]/60',
            'animate-scale-in origin-top-right',
            'card-elevated'
          )}
        >
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-semibold text-[hsl(180,20%,90%)]">Notificaciones</h3>
              {pendingCount > 0 && (
                <span className="flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full text-[10px] font-bold bg-teal-500/15 text-teal-300 border border-teal-500/25">
                  {pendingCount}
                </span>
              )}
            </div>
            {pendingCount > 0 && (
              <button
                onClick={handleClearAll}
                disabled={clearing}
                className={cn(
                  'flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium',
                  'text-[hsl(185,15%,50%)] hover:text-emerald-300 hover:bg-emerald-500/10',
                  'border border-transparent hover:border-emerald-500/20',
                  'transition-all duration-200 press-effect',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500',
                  'disabled:opacity-50 disabled:cursor-not-allowed'
                )}
                aria-label="Marcar todas las notificaciones como completadas"
              >
                {clearing ? (
                  <Trash2 size={13} strokeWidth={1.5} className="animate-spin" aria-hidden="true" />
                ) : (
                  <CheckCheck size={13} strokeWidth={1.5} aria-hidden="true" />
                )}
                <span>Limpiar todo</span>
              </button>
            )}
          </div>

          <div className="h-px bg-gradient-to-r from-transparent via-[hsl(190,20%,18%)] to-transparent" />

          {/* Content */}
          {notifications.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-4 py-8 animate-fade-in">
              <div className="flex items-center justify-center w-10 h-10 rounded-full bg-teal-500/10 mb-3">
                <CheckCheck size={18} strokeWidth={1.5} className="text-emerald-400" aria-hidden="true" />
              </div>
              <p className="text-sm text-[hsl(185,15%,55%)]">Todo al día</p>
              <p className="text-xs text-[hsl(190,12%,38%)] mt-0.5">No tienes notas pendientes</p>
            </div>
          ) : (
            <div className="max-h-80 overflow-y-auto scrollbar-thin py-1">
              {notifications.slice(0, 20).map((note, index) => {
                const priority = PRIORITY[note.priority];
                return (
                  <DropdownMenu.Item
                    key={note.id}
                    onSelect={() => navigate('/crm')}
                    className={cn(
                      'mx-1 px-3 py-2.5 rounded-lg cursor-pointer outline-none',
                      'data-[highlighted]:bg-[hsl(192,22%,13%)] data-[highlighted]:border-[hsl(190,20%,18%)]',
                      'flex items-start gap-2.5 border border-transparent',
                      'transition-all duration-150',
                      'animate-slide-up opacity-0 [animation-fill-mode:forwards]'
                    )}
                    style={{ animationDelay: `${index * 30}ms` }}
                  >
                    {note.priority === 'urgent' ? (
                      <div className="flex items-center justify-center w-5 h-5 mt-0.5 rounded-full bg-rose-500/15 flex-shrink-0">
                        <AlertTriangle size={12} strokeWidth={1.5} className="text-rose-400" />
                      </div>
                    ) : (
                      <span className={cn('mt-2 w-2 h-2 rounded-full flex-shrink-0', priority.dot)} />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="text-sm text-[hsl(180,20%,88%)] truncate leading-tight">{note.title}</p>
                      <p className="text-xs text-[hsl(190,12%,40%)] truncate mt-0.5">
                        {note.studentId && studentNames.get(note.studentId)}
                      </p>
                    </div>
                    <span
                      className={cn(
                        'text-[10px] uppercase tracking-wider font-semibold flex-shrink-0 mt-0.5',
                        'px-1.5 py-0.5 rounded',
                        note.priority === 'urgent' && 'bg-rose-500/15 text-rose-300',
                        note.priority === 'high' && 'bg-amber-400/15 text-amber-300',
                        note.priority === 'medium' && 'bg-sky-400/15 text-sky-300',
                        note.priority === 'low' && 'bg-[hsl(190,15%,15%)] text-[hsl(185,15%,50%)]'
                      )}
                    >
                      {priority.label}
                    </span>
                  </DropdownMenu.Item>
                );
              })}
            </div>
          )}

          {/* Footer link */}
          {notifications.length > 0 && (
            <>
              <div className="h-px bg-gradient-to-r from-transparent via-[hsl(190,20%,18%)] to-transparent" />
              <div className="p-2">
                <DropdownMenu.Item
                  onSelect={() => navigate('/crm')}
                  className={cn(
                    'flex items-center justify-center px-3 py-2 rounded-lg',
                    'text-xs font-medium text-teal-400 hover:text-teal-300',
                    'hover:bg-teal-500/10 cursor-pointer outline-none',
                    'data-[highlighted]:bg-teal-500/10 data-[highlighted]:text-teal-300',
                    'transition-all duration-150'
                  )}
                >
                  Ver todas en CRM
                </DropdownMenu.Item>
              </div>
            </>
          )}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

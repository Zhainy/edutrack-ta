import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { Bell, AlertTriangle } from 'lucide-react';
import { cn } from '@/shared/lib/utils';
import { db } from '@/shared/lib/database';
import { getAllNotes } from '../api/crm-api';
import { useStudentsStore } from '@/features/students';
import type { Note } from '@/entities/note';

const PRIORITY: Record<Note['priority'], { label: string; dot: string }> = {
  urgent: { label: 'Urgente', dot: 'bg-rose-500' },
  high: { label: 'Alta', dot: 'bg-amber-400' },
  medium: { label: 'Media', dot: 'bg-sky-400' },
  low: { label: 'Baja', dot: 'bg-slate-500' },
};

export function NotificationBell() {
  const navigate = useNavigate();
  const activeCohortId = useStudentsStore((s) => s.activeCohortId);

  const [notifications, setNotifications] = useState<Note[]>([]);
  const [studentNames, setStudentNames] = useState<Map<string, string>>(new Map());
  const [open, setOpen] = useState(false);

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

  const pendingCount = notifications.length;
  const urgentCount = notifications.filter((n) => n.priority === 'urgent').length;

  return (
    <DropdownMenu.Root open={open} onOpenChange={setOpen}>
      <DropdownMenu.Trigger asChild>
        <button
          className={cn(
            'relative flex items-center justify-center w-9 h-9 rounded-lg',
            'text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-colors',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500'
          )}
          aria-label={`Notificaciones${pendingCount > 0 ? `: ${pendingCount} pendientes` : ''}`}
        >
          <Bell size={18} strokeWidth={1.5} aria-hidden="true" />
          {pendingCount > 0 && (
            <span
              className="absolute -top-1 -right-1 flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-bold text-white"
              style={{ backgroundColor: urgentCount > 0 ? '#f43f5e' : '#818cf8' }}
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
          className="z-50 min-w-[300px] max-w-[360px] rounded-lg border border-slate-700 bg-slate-800 p-1 shadow-lg"
        >
          <div className="px-3 py-2 text-xs font-semibold text-slate-300">
            Notas pendientes ({pendingCount})
          </div>
          <DropdownMenu.Separator className="my-1 h-px bg-slate-700" />

          {notifications.length === 0 ? (
            <div className="px-3 py-4 text-sm text-slate-400">
              No tienes notas pendientes
            </div>
          ) : (
            <div className="max-h-80 overflow-y-auto">
              {notifications.slice(0, 20).map((note) => {
                const priority = PRIORITY[note.priority];
                return (
                  <DropdownMenu.Item
                    key={note.id}
                    onSelect={() => navigate('/crm')}
                    className="px-3 py-2 rounded-md cursor-pointer outline-none data-[highlighted]:bg-slate-700 flex items-start gap-2"
                  >
                    {note.priority === 'urgent' ? (
                      <AlertTriangle size={14} strokeWidth={1.5} className="mt-0.5 text-rose-400 flex-shrink-0" />
                    ) : (
                      <span className={cn('mt-1.5 w-2 h-2 rounded-full flex-shrink-0', priority.dot)} />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="text-sm text-slate-200 truncate">{note.title}</p>
                      <p className="text-xs text-slate-500 truncate">
                        {note.studentId && studentNames.get(note.studentId)}
                      </p>
                    </div>
                    <span className="text-[10px] uppercase tracking-wide text-slate-500 flex-shrink-0">
                      {priority.label}
                    </span>
                  </DropdownMenu.Item>
                );
              })}
            </div>
          )}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
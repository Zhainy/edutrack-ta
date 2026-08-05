import { create } from 'zustand';
import { toast } from 'sonner';
import { log } from '@/shared/lib/logger';
import { processFile, type FileResult } from '../lib/process-file';
import { addUploadLog, getUploadLogs, clearUploadLogs } from '../api/ingestion-api';
import { matchAllRecords } from '@/features/students';
import type { FileType, ValidationError, ParseResult } from '../types';
import type { UploadLog } from '@/entities/upload-log';

type ProcessStatus = 'idle' | 'parsing' | 'validating' | 'saving' | 'success' | 'error';

interface IngestionState {
  selectedFiles: Record<string, File>;
  status: ProcessStatus;
  currentFileType: FileType | null;
  progress: number;
  lastResult: ParseResult<unknown> | null;
  errors: ValidationError[];
  uploadLogs: UploadLog[];
  fileResults: FileResult[];

  addFile: (type: FileType, file: File) => void;
  removeFile: (type: FileType) => void;
  clearAll: () => void;
  processFiles: (cohortId?: string) => Promise<void>;
  resetStatus: () => void;
  loadUploadLogs: () => Promise<void>;
  clearLogs: () => Promise<void>;
}

export const useIngestionStore = create<IngestionState>((set, get) => ({
  selectedFiles: {},
  status: 'idle',
  currentFileType: null,
  progress: 0,
  lastResult: null,
  errors: [],
  uploadLogs: [],
  fileResults: [],

  addFile: (type, file) => {
    set((state) => ({ selectedFiles: { ...state.selectedFiles, [type]: file } }));
  },

  removeFile: (type) => {
    set((state) => {
      const next = { ...state.selectedFiles };
      delete next[type];
      return {
        selectedFiles: next,
        fileResults: state.fileResults.filter((r) => r.fileType !== type),
        errors: state.errors.filter((e) => e.column !== type),
        status: Object.keys(next).length === 0 ? 'idle' : state.status,
      };
    });
  },

  clearAll: () => set({ selectedFiles: {}, status: 'idle', progress: 0, errors: [], fileResults: [], lastResult: null }),

  resetStatus: () => set({ status: 'idle', progress: 0, errors: [], fileResults: [], lastResult: null }),

  processFiles: async (cohortId?: string) => {
    const { selectedFiles } = get();
    const entries = Object.entries(selectedFiles) as [FileType, File][];
    if (entries.length === 0) return;

    if (!cohortId) {
      set({
        status: 'error',
        errors: [{ row: -1, column: 'cohortId', value: undefined, message: 'Selecciona una cohorte antes de procesar los archivos' }],
      });
      return;
    }

    set({ status: 'parsing', progress: 0, errors: [], fileResults: [], lastResult: null });
    log.info('ingestion-store', `Starting process for ${entries.length} file(s)`);

    const fileResults: FileResult[] = [];
    let anyFailed = false;

    for (let i = 0; i < entries.length; i++) {
      const [fileType, file] = entries[i];
      set({ currentFileType: fileType });

      const result = await processFile(fileType, file, cohortId);
      fileResults.push(result);

      if (result.status === 'failed') anyFailed = true;

      // Toasts
      if (result.status === 'success') {
        toast.success(`${file.name} procesado — ${result.savedCount} registros`);
      } else if (result.status === 'partial') {
        toast.warning(`${file.name} procesado con ${result.invalidRows} errores`);
      } else {
        toast.error(`${file.name} falló: ${result.errorMessage ?? 'Error desconocido'}`);
      }

      // Upload log
      const uploadLog: UploadLog = {
        id: `upl-${Date.now()}-${fileType}`,
        cohortId,
        fileName: file.name,
        fileType,
        fileSize: file.size,
        recordsCount: result.savedCount,
        status: result.status,
        warningCount: result.status === 'partial' ? result.invalidRows : undefined,
        errorCount: result.status === 'failed' ? result.invalidRows : undefined,
        errorMessage: result.errorMessage,
        uploadedAt: new Date().toISOString(),
      };
      await addUploadLog(uploadLog);

      set({ progress: Math.round(((i + 1) / entries.length) * 100) });
    }

    set({
      status: anyFailed ? 'error' : 'success',
      fileResults,
      currentFileType: null,
      progress: 100,
    });

    await get().loadUploadLogs();

    // Auto-match records to students
    try {
      const matchResult = await matchAllRecords();
      if (matchResult.matched > 0) {
        toast.success(`${matchResult.matched} registros vinculados a estudiantes`, {
          description: `${matchResult.unmatched} sin match`,
        });
      }
    } catch (err) {
      log.error('ingestion-store', 'Error during matching:', err);
    }
  },

  loadUploadLogs: async () => {
    const logs = await getUploadLogs().catch(() => [] as UploadLog[]);
    set({ uploadLogs: logs });
  },

  clearLogs: async () => {
    await clearUploadLogs();
    set({ uploadLogs: [] });
  },
}));

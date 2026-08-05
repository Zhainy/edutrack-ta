/**
 * Unified file processing pipeline.
 * Encapsulates: format detection → parsing → validation → persistence.
 * Called once per file by the ingestion store orchestrator.
 */

import { log } from '@/shared/lib/logger';
import { MAX_FILE_SIZE, MAX_FILE_SIZE_LABEL } from '../config/constants';
import { detectFileType, parseCsv, parseXlsx, parseDedicationXLSX, parseSyllabusXLSX, parseProgressCSV, parseAttendanceXLSX, parseStudentsFromAttendanceFile } from './index';
import { DEFAULT_COLUMN_MAPPINGS } from '../config/column-mappings';
import {
  bulkUpsertAttendance,
  bulkUpsertProgress,
  bulkUpsertDedication,
  bulkUpsertSyllabus,
  bulkUpsertNotes,
  bulkUpsertModuleGrades,
} from '../api/ingestion-api';
import { bulkImportStudents } from '@/features/students';
import type { FileType, ValidationError, ParseResult } from '../types';
import type { Student } from '@/entities/student';
import type { AttendanceRecord } from '@/entities/attendance';
import type { ProgressRecord } from '@/entities/progress';
import type { DedicationRecord } from '@/entities/dedication';
import type { SyllabusModule } from '@/entities/syllabus';
import type { Note } from '@/entities/note';
import type { ModuleGrade } from '@/entities/module-grade';

// ── Public result type ────────────────────────────────────────────────────

export interface FileResult {
  fileType: FileType;
  fileName: string;
  totalRows: number;
  validRows: number;
  invalidRows: number;
  savedCount: number;
  status: 'success' | 'partial' | 'failed';
  errorMessage?: string;
  errors: ValidationError[];
}

// ── Main entry point ──────────────────────────────────────────────────────

/**
 * Processes a single file through the ingestion pipeline:
 * validate size → detect format → parse → persist.
 */
export async function processFile(
  fileType: FileType,
  file: File,
  cohortId: string
): Promise<FileResult> {
  const base: Pick<FileResult, 'fileType' | 'fileName'> = {
    fileType,
    fileName: file.name,
  };

  // ── File size guard ───────────────────────────────────────────────────
  if (file.size > MAX_FILE_SIZE) {
    const sizeMB = (file.size / 1024 / 1024).toFixed(1);
    return {
      ...base,
      totalRows: 0,
      validRows: 0,
      invalidRows: 0,
      savedCount: 0,
      status: 'failed',
      errorMessage: `Archivo excede el límite de ${MAX_FILE_SIZE_LABEL}: ${sizeMB}MB`,
      errors: [],
    };
  }

  // ── Format detection ──────────────────────────────────────────────────
  const format = detectFileType(file.name);
  if (!format) {
    return {
      ...base,
      totalRows: 0,
      validRows: 0,
      invalidRows: 0,
      savedCount: 0,
      status: 'failed',
      errorMessage: `Formato de archivo no soportado: ${file.name}`,
      errors: [],
    };
  }

  log.info('process-file', `Processing ${fileType} (${format}): ${file.name}`);

  // ── Parse ─────────────────────────────────────────────────────────────
  const parseResult = await parseByType(fileType, format, file, cohortId);

  // Handle extras from attendance parsing (notes, module grades)
  if (fileType === 'attendance' && parseResult.extra) {
    await saveAttendanceExtras(parseResult.extra);
  }

  if (parseResult.data.length === 0 && parseResult.errors.length > 0) {
    return {
      ...base,
      totalRows: 0,
      validRows: 0,
      invalidRows: 0,
      savedCount: 0,
      status: 'failed',
      errorMessage: parseResult.errors[0]?.message ?? 'Error al parsear archivo',
      errors: parseResult.errors,
    };
  }

  // ── Persist ───────────────────────────────────────────────────────────
  const { savedCount, errors: saveErrors } = await persistData(
    fileType,
    parseResult.data
  );

  const invalidRows = saveErrors.length;
  const status: FileResult['status'] =
    savedCount > 0 && invalidRows === 0
      ? 'success'
      : savedCount > 0
        ? 'partial'
        : 'failed';

  log.info('process-file', `${fileType}: ${savedCount} saved, ${invalidRows} errors`);

  return {
    ...base,
    totalRows: parseResult.data.length,
    validRows: savedCount,
    invalidRows,
    savedCount,
    status,
    errorMessage: status === 'failed' ? (saveErrors[0]?.message ?? 'Error desconocido') : undefined,
    errors: saveErrors,
  };
}

// ── Internal: dispatch parsing by file type ─────────────────────────────

async function parseByType(
  fileType: FileType,
  format: 'csv' | 'xlsx',
  file: File,
  cohortId: string
): Promise<ParseResult<unknown>> {
  switch (fileType) {
    case 'students': {
      const result = await parseStudentsFromAttendanceFile(file, cohortId);
      return result as ParseResult<unknown>;
    }
    case 'dedication': {
      if (format === 'xlsx') {
        const result = await parseDedicationXLSX(file);
        return result as ParseResult<unknown>;
      }
      break;
    }
    case 'syllabus': {
      if (format === 'xlsx') {
        const result = await parseSyllabusXLSX(file, cohortId);
        return result as ParseResult<unknown>;
      }
      break;
    }
    case 'progress': {
      if (format === 'csv') {
        const result = await parseProgressCSV(file);
        return result as ParseResult<unknown>;
      }
      break;
    }
    case 'attendance': {
      if (format === 'xlsx') {
        // Also extract and import students from the same attendance file
        try {
          const studentResult = await parseStudentsFromAttendanceFile(file, cohortId);
          if (studentResult.data.length > 0) {
            await bulkImportStudents(studentResult.data as Student[], { skipDuplicates: true });
            log.info('process-file', `Imported ${studentResult.data.length} students from attendance file`);
          }
        } catch (err) {
          log.warn('process-file', 'Could not extract students from attendance file:', err);
        }

        const result = await parseAttendanceXLSX(file);
        return result as ParseResult<unknown>;
      }
      break;
    }
  }

  // Fallback: generic column-mapped parsing
  const mappings = DEFAULT_COLUMN_MAPPINGS[fileType as keyof typeof DEFAULT_COLUMN_MAPPINGS] ?? [];
  const result = format === 'csv'
    ? await parseCsv({ file, mappings })
    : await parseXlsx({ file, mappings });
  return result as ParseResult<unknown>;
}

// ── Internal: save attendance extras (notes, module grades) ─────────────

async function saveAttendanceExtras(extra: Record<string, unknown>): Promise<void> {
  const extraNotes = extra.notes as Note[] | undefined;
  if (extraNotes && extraNotes.length > 0) {
    try {
      await bulkUpsertNotes(extraNotes);
      log.info('process-file', `Saved ${extraNotes.length} notes from attendance`);
    } catch (err) {
      log.error('process-file', 'Error saving attendance notes:', err);
    }
  }

  const extraGrades = extra.moduleGrades as ModuleGrade[] | undefined;
  if (extraGrades && extraGrades.length > 0) {
    try {
      await bulkUpsertModuleGrades(extraGrades);
      log.info('process-file', `Saved ${extraGrades.length} module grades`);
    } catch (err) {
      log.error('process-file', 'Error saving module grades:', err);
    }
  }
}

// ── Internal: persist parsed data ───────────────────────────────────────

interface PersistResult {
  savedCount: number;
  errors: ValidationError[];
}

/**
 * SENCE-typed parsers (students, attendance, dedication, progress, syllabus)
 * already return validated entities — save directly.
 */
async function persistData(
  fileType: FileType,
  data: unknown[]
): Promise<PersistResult> {
  if (data.length === 0) return { savedCount: 0, errors: [] };

  // All current parsers return typed entities directly → save without Zod pipeline
  const savedCount = await saveBulk(fileType, data);
  return { savedCount, errors: [] };
}

async function saveBulk(
  fileType: FileType,
  data: unknown[]
): Promise<number> {
  switch (fileType) {
    case 'students': {
      const result = await bulkImportStudents(data as Student[], { skipDuplicates: true });
      return result.imported;
    }
    case 'attendance':
      return bulkUpsertAttendance(data as AttendanceRecord[]);
    case 'progress':
      return bulkUpsertProgress(data as ProgressRecord[]);
    case 'dedication':
      return bulkUpsertDedication(data as DedicationRecord[]);
    case 'syllabus':
      return bulkUpsertSyllabus(data as SyllabusModule[]);
    default:
      log.warn('process-file', `Unknown file type for bulk save: ${fileType}`);
      return 0;
  }
}

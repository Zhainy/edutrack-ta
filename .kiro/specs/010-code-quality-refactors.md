# Spec: Code Quality Refactors

## Overview
Refactorización de calidad de código para EduTrack TA. Aborda violaciones DRY, complejidad innecesaria, malas prácticas, fallas de lógica menores, y hardcoding detectados en el code review. El objetivo es mejorar la mantenibilidad, testabilidad y correctitud sin alterar el comportamiento visible de la aplicación.

## Requirements

### Functional Requirements — Fallas de Lógica
- [ ] REQ-001: `normalizeAttendanceStatus` debe reportar un warning (no silenciar) cuando recibe un valor desconocido, en vez de asumir `'present'`
- [ ] REQ-002: `calculateRisk` debe retornar `null` en `metrics.completionRate` cuando no hay datos de syllabus (`expectedHours === 0`), diferenciando "sin datos" de "0%"
- [ ] REQ-003: El cálculo de `activityCompletion` en risk-engine debe usar `syllabus[].activities` como fuente canónica del total cuando esté disponible, con fallback al approach actual
- [ ] REQ-004: El subtítulo del Dashboard debe mostrar el nombre real de la cohorte activa, no texto hardcodeado

### Functional Requirements — DRY
- [ ] REQ-005: Crear `shared/lib/text-utils.ts` con función `cleanCorruptedEncoding(text: string): string` que unifique los `CHAR_MAP` de `matcher.ts` y `attendance-parser.ts`
- [ ] REQ-006: Crear `shared/lib/date-utils.ts` que unifique `DATE_FORMATS`, `normalizeDate()` y `tryParseDate()` que están duplicados entre `validators.ts` y `normalizer.ts`
- [ ] REQ-007: Eliminar funciones duplicadas entre `shared/lib/database-helpers.ts` y `features/students/api/students-api.ts` (mantener una sola fuente de verdad)

### Functional Requirements — Complejidad
- [ ] REQ-008: Extraer la lógica de procesamiento de archivos del `ingestion-store.ts` a funciones independientes testeables (un `processFile` por tipo)
- [ ] REQ-009: Extraer `extractModuleNumber` del `csv-parser.ts` a un módulo configurable que lea rangos de fechas del syllabus cargado en DB

### Functional Requirements — Malas Prácticas
- [ ] REQ-010: Reemplazar todos los `as never` y `as unknown` del `ingestion-store.ts` con tipos adecuados o validación Zod pre-casting
- [ ] REQ-011: Implementar un logger con niveles (`debug`, `info`, `warn`, `error`) controlado por `import.meta.env.DEV`, y migrar los ~40 `console.log` dispersos
- [ ] REQ-012: Agregar validación de tamaño/tipo MIME de archivo antes de intentar parsear (no solo extensión)
- [ ] REQ-013: Eliminar el año hardcodeado `const YEAR = 2026` en `attendance-parser.ts` — inferirlo del contexto o recibirlo como parámetro

### Non-Functional Requirements
- [ ] NFR-001: Todos los refactors deben ser transparentes al usuario — misma UI, mismos datos
- [ ] NFR-002: El proyecto debe seguir compilando sin errores de TypeScript (`npm run typecheck`)
- [ ] NFR-003: Tests existentes deben seguir pasando sin modificación
- [ ] NFR-004: Las nuevas utilidades compartidas (`text-utils`, `date-utils`, `collections`, `logger`) deben tener tests unitarios con cobertura ≥ 90%
- [ ] NFR-005: El `ingestion-store.ts` resultante no debe superar las 150 líneas (actualmente ~300)

## Design

### Nuevos Módulos Compartidos

```
shared/lib/
├── collections.ts      ← groupBy, indexBy (creado en spec 009)
├── text-utils.ts       ← cleanCorruptedEncoding, normalizeForSearch
├── date-utils.ts       ← DATE_FORMATS, normalizeDate, tryParseDate, parseSpanishDate
├── logger.ts           ← log.debug(), log.info(), log.warn(), log.error()
└── index.ts            ← re-exports públicos
```

### Refactor del Ingestion Store

```
features/ingestion/
├── lib/
│   ├── process-file.ts          ← processFile(type, file, cohortId): Promise<FileResult>
│   ├── process-students.ts      ← processStudentsFile(file, cohortId)
│   ├── process-attendance.ts    ← processAttendanceFile(file, cohortId)
│   ├── process-dedication.ts    ← processDedicationFile(file)
│   ├── process-progress.ts      ← processProgressFile(file)
│   ├── process-syllabus.ts      ← processSyllabusFile(file, cohortId)
│   └── ... (parsers existentes)
├── model/
│   └── ingestion-store.ts       ← Solo orquesta: addFile, removeFile, processFiles (delegando)
```

### Logger

```typescript
// shared/lib/logger.ts
type LogLevel = 'debug' | 'info' | 'warn' | 'error';

const LEVEL_PRIORITY: Record<LogLevel, number> = { debug: 0, info: 1, warn: 2, error: 3 };
const CURRENT_LEVEL: LogLevel = import.meta.env.DEV ? 'debug' : 'warn';

function shouldLog(level: LogLevel): boolean {
  return LEVEL_PRIORITY[level] >= LEVEL_PRIORITY[CURRENT_LEVEL];
}

export const log = {
  debug: (tag: string, ...args: unknown[]) => shouldLog('debug') && console.debug(`[${tag}]`, ...args),
  info:  (tag: string, ...args: unknown[]) => shouldLog('info')  && console.info(`[${tag}]`, ...args),
  warn:  (tag: string, ...args: unknown[]) => shouldLog('warn')  && console.warn(`[${tag}]`, ...args),
  error: (tag: string, ...args: unknown[]) => shouldLog('error') && console.error(`[${tag}]`, ...args),
};
```

## Tasks

### Slice 1: Utilidades compartidas nuevas

- [ ] Task 1.1: Crear `shared/lib/text-utils.ts`
  - Implementar `cleanCorruptedEncoding(text: string): string` — unificando CHAR_MAP de ambos archivos
  - Implementar `normalizeForSearch(text: string): string` — NFD + remove diacritics + lowercase + trim
  - Tests unitarios con casos reales de los archivos (caracteres `ﾍ`, `ﾁ`, `ﾑ`, etc.)
  - Exportar desde `shared/lib/index.ts`

- [ ] Task 1.2: Crear `shared/lib/date-utils.ts`
  - Mover `DATE_FORMATS` array a este archivo (fuente única)
  - Implementar `normalizeDate(value: string): string | null` (la misma lógica actual)
  - Implementar `parseSpanishDate(dateStr: string): string | null` (mover de csv-parser)
  - Tests unitarios cubriendo formatos: `YYYY-MM-DD`, `DD/MM/YYYY`, `"jueves, 14 de mayo de 2026, 19:43"`
  - Exportar desde `shared/lib/index.ts`

- [ ] Task 1.3: Crear `shared/lib/logger.ts`
  - Implementar logger con niveles controlados por `import.meta.env.DEV`
  - Interface: `log.debug(tag, ...args)`, `log.info(tag, ...args)`, `log.warn(tag, ...args)`, `log.error(tag, ...args)`
  - En DEV: muestra todo. En producción: solo warn y error.
  - Exportar desde `shared/lib/index.ts`
  - Test unitario verificando que en modo producción no se loguea debug/info

### Slice 2: Migrar código duplicado a utilidades compartidas

- [ ] Task 2.1: Migrar `matcher.ts` a usar `text-utils`
  - Eliminar `CHAR_MAP` local y la función `normalize` local
  - Importar `cleanCorruptedEncoding` y `normalizeForSearch` de `@/shared/lib/text-utils`
  - Verificar que el matching fuzzy sigue funcionando con los datos reales (mismos resultados)

- [ ] Task 2.2: Migrar `attendance-parser.ts` a usar `text-utils`
  - Eliminar `CHAR_MAP` local y `cleanStudentName` 
  - Importar `cleanCorruptedEncoding` de `@/shared/lib/text-utils`
  - Verificar que el parsing de nombres con caracteres corruptos sigue produciendo los mismos resultados

- [ ] Task 2.3: Migrar `normalizer.ts` y `validators.ts` a usar `date-utils`
  - Eliminar `DATE_FORMATS` y `normalizeDate` de `normalizer.ts`
  - Eliminar `DATE_FORMATS` y `tryParseDate` de `validators.ts`
  - Importar de `@/shared/lib/date-utils`
  - Verificar que la normalización de fechas sigue igual en los flujos de ingesta

- [ ] Task 2.4: Migrar `csv-parser.ts` a usar `date-utils`
  - Mover `parseSpanishDate` a `date-utils` (ya hecho en 1.2)
  - Importar desde `@/shared/lib/date-utils`
  - Verificar que el progress CSV sigue parseando fechas como "jueves, 14 de mayo de 2026, 19:43"

- [ ] Task 2.5: Eliminar duplicados de `database-helpers.ts`
  - Eliminar `getAllStudents`, `getAllCohorts` de `database-helpers.ts` (duplican `students-api.ts`)
  - Actualizar imports en componentes que usaban las funciones de `database-helpers`
  - Mantener en `database-helpers.ts` solo las funciones que NO existen en feature APIs: `cleanInvalidDateRecords`, `clearAllData`, helpers de syllabus/notes no duplicados

### Slice 3: Migrar console.log a logger

- [ ] Task 3.1: Migrar `features/ingestion/` a logger
  - Reemplazar `console.log('[ingestion-store]', ...)` → `log.info('ingestion-store', ...)`
  - Reemplazar `console.log('[csv-parser]', ...)` → `log.debug('csv-parser', ...)`
  - Reemplazar `console.log('[xlsx-parser]', ...)` → `log.debug('xlsx-parser', ...)`
  - Reemplazar `console.log('[attendance-parser]', ...)` → `log.debug('attendance-parser', ...)`
  - Reemplazar `console.error(...)` → `log.error(...)`

- [ ] Task 3.2: Migrar `features/students/` a logger
  - `console.log('[Matcher]', ...)` → `log.info('matcher', ...)`
  - `console.warn('[students-api]', ...)` → `log.warn('students-api', ...)`

- [ ] Task 3.3: Migrar `features/ingestion/api/ingestion-api.ts` a logger
  - `console.log('[ingestion-api]', ...)` → `log.debug('ingestion-api', ...)`

- [ ] Task 3.4: Migrar `normalizer.ts` a logger
  - `console.log('[normalizer]', ...)` → `log.debug('normalizer', ...)`

### Slice 4: Fixes de lógica

- [ ] Task 4.1: Fix `normalizeAttendanceStatus` — reportar valores desconocidos
  - Cambiar el fallback de `'present'` a retornar `null`
  - Actualizar la interfaz de retorno: `normalizeAttendanceStatus(value: string): AttendanceRecord['status'] | null`
  - En el caller (`normalizeAttendance`): si retorna `null`, agregar un `ValidationError` con el valor no reconocido y usar `'present'` como default explícito documentado
  - Así el usuario VE el warning en el reporte de ingesta pero los datos no se pierden

- [ ] Task 4.2: Fix Dashboard hardcoded cohort name
  - Reemplazar `<p>Cohorte 2026-A — Programación Web</p>` por el nombre real de la cohorte
  - Cargar la primera cohorte disponible (o la seleccionada si hay selector) y mostrar su `name`
  - Si no hay cohortes, mostrar "Sin cohorte seleccionada"

- [ ] Task 4.3: Fix `completionRate` cuando no hay syllabus
  - En `calculateRisk`: cuando `expectedHours === 0`, retornar `completionRate: null` en metrics (tipo: `number | null`)
  - Actualizar `RiskMetrics` interface: `completionRate: number | null`
  - En el UI: cuando `completionRate === null`, mostrar "Sin datos de syllabus" en vez de "0%"
  - Verificar que esto no afecta el scoring (ya no penaliza sin syllabus — `hasHoursData` ya lo controla)

- [ ] Task 4.4: Fix `activityCompletion` — usar syllabus como fuente canónica
  - Si `syllabus[].activities` tiene contenido, usar `syllabus.flatMap(s => s.activities).length` como `totalActivities`
  - Si syllabus no tiene activities definidas (arrays vacíos), mantener el approach actual (unique activities de allCohortProgress)
  - Actualizar tests del calculator para cubrir ambos escenarios

### Slice 5: Reducir complejidad del ingestion-store

- [ ] Task 5.1: Extraer `processFile` como función independiente
  - Crear `features/ingestion/lib/process-file.ts`
  - Implementar `processFile(fileType: FileType, file: File, cohortId: string): Promise<FileResult>`
  - Mover toda la lógica de detección de formato → parsing → validación → save a esta función
  - La función debe retornar un `FileResult` con status, counts, y errors

- [ ] Task 5.2: Simplificar `ingestion-store.ts`
  - El store solo orquesta: itera archivos, llama `processFile`, actualiza estado, muestra toasts
  - `processFiles` queda como un loop simple: `for (const [type, file] of entries) { results.push(await processFile(type, file, cohortId)); }`
  - Eliminar los bloques `if/else if` anidados del store
  - Target: store < 150 líneas

- [ ] Task 5.3: Eliminar type casts inseguros
  - En `processFile`: tipar correctamente los retornos de cada parser
  - Crear interfaces intermedias si es necesario: `ParsedFileData<T>` genérica
  - Eliminar todos los `as never`, `as unknown[]`, `as unknown as Record<string, string>[]`
  - Usar type guards o Zod validation donde se necesite narrowing

### Slice 6: Eliminar hardcoding de año y módulos

- [ ] Task 6.1: Parametrizar el año en `attendance-parser.ts`
  - Cambiar `const YEAR = 2026` por un parámetro de la función `parseAttendanceXLSX(file, options?: { year?: number })`
  - Default: inferir del nombre del archivo o del año actual si no se pasa
  - Documentar en JSDoc que el año aplica a las hojas de meses sin año explícito

- [ ] Task 6.2: Hacer configurable `extractModuleNumber` (opcional — futuro)
  - Este task es de menor prioridad. Las fechas hardcodeadas en `csv-parser.ts` son correctas para esta cohorte
  - Cuando se soporte múltiples cohortes, leer los rangos de `syllabus` modules
  - Por ahora: agregar un `// TODO(@ta): Leer rangos de syllabus cuando se soporte multi-cohorte`

### Slice 7: Verificación final

- [ ] Task 7.1: Typecheck y lint completo
  - `npm run typecheck` — 0 errores
  - `npm run lint` — 0 warnings nuevos
  - Verificar que no hay imports rotos por los archivos movidos

- [ ] Task 7.2: Verificación funcional
  - Reimportar datos desde `data/private/` usando la página de ingesta
  - Verificar Dashboard muestra mismos KPIs y riesgo
  - Verificar Students page muestra mismos datos con filtros funcionando
  - Verificar CRM notes siguen cargando y filtrando
  - Verificar Analytics genera los mismos gráficos

## Acceptance Criteria

### Scenario: Código duplicado eliminado
**Given** el refactor está completo
**When** se busca `CHAR_MAP` en el codebase
**Then** solo existe en `shared/lib/text-utils.ts` (no en matcher ni attendance-parser)
**And** se busca `DATE_FORMATS` y solo existe en `shared/lib/date-utils.ts`

### Scenario: Logger respeta niveles en producción
**Given** la app corre en modo producción (`import.meta.env.DEV === false`)
**When** se ejecutan operaciones que antes logueaban con `console.log`
**Then** la consola del navegador no muestra mensajes de debug/info
**And** solo muestra warnings y errores reales

### Scenario: Valores de asistencia desconocidos se reportan
**Given** un archivo de asistencia contiene el valor "pressente" (typo) en una celda
**When** se procesa el archivo
**Then** el reporte de ingesta muestra un warning: "Estado de asistencia no reconocido: pressente (fila X). Se asumió 'present'"
**And** el registro se guarda con status `'present'` para no perder datos

### Scenario: Ingestion store es legible y testeable
**Given** el refactor está completo
**When** se revisa `ingestion-store.ts`
**Then** el archivo tiene menos de 150 líneas
**And** la función `processFiles` es un loop simple que delega a `processFile`
**And** no contiene ningún `as never` ni `as unknown`

### Scenario: Dashboard muestra nombre real de la cohorte
**Given** existe una cohorte "RTD-24-01-06-0021-4 — Front-End" en la DB
**When** se navega al Dashboard
**Then** el subtítulo muestra "RTD-24-01-06-0021-4 — Front-End" en vez del texto hardcodeado

### Scenario: Sin regresiones post-refactor
**Given** todos los refactors de este spec están implementados
**When** se ejecuta `npm run typecheck && npm run test`
**Then** ambos comandos pasan sin errores
**And** la app funciona idéntico al estado previo al refactor

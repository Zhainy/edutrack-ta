# Architecture Steering

## Patrón: Feature-Sliced Design (FSD)

La arquitectura sigue estrictamente Feature-Sliced Design. Cada capa tiene una responsabilidad única y las importaciones fluyen en una sola dirección.

### Capas (de mayor a menor abstracción)

```
app/        ← Configuración global, providers, router
pages/      ← Páginas completas (ensamblan widgets)
widgets/    ← Bloques de UI independientes y compuestos
features/   ← Lógica de negocio por módulo
entities/   ← Modelos de negocio puros
shared/     ← Recursos reutilizables sin lógica de dominio
```

### Reglas de Importación (CRÍTICAS — no violar)

- Una capa **SOLO** puede importar de capas **inferiores** en la lista anterior
- `features/` **NO** puede importar de otras `features/` directamente → usar `shared/` o eventos
- `entities/` **NO** puede importar de `features/`
- `shared/` **NO** puede importar de ninguna otra capa
- Los `widgets/` pueden componer múltiples `features/` y `entities/`
- Las `pages/` solo deben ensamblar widgets, no contener lógica de negocio

### Estructura de Directorios Completa

```
src/
├── app/
│   ├── providers/          # AppProvider, ThemeProvider, RouterProvider
│   ├── routers/            # Configuración de rutas con React Router 6
│   └── styles/             # globals.css (solo directivas Tailwind)
│
├── pages/
│   ├── dashboard/          # /dashboard — vista general de cohorte
│   ├── students/           # /students — lista y perfil
│   ├── ingestion/          # /ingestion — carga de archivos
│   ├── analytics/          # /analytics — reportes y gráficos
│   └── settings/           # /settings — configuración de cohorte
│
├── widgets/
│   ├── student-dashboard/  # Dashboard completo de estudiante individual
│   ├── cohort-overview/    # Vista general de cohorte con KPIs
│   └── risk-alerts-panel/  # Panel lateral de alertas de riesgo
│
├── features/
│   ├── students/           # CRUD y gestión de estudiantes
│   │   ├── model/          # studentStore.ts (Zustand)
│   │   ├── ui/             # StudentTable, StudentCard, StudentProfile
│   │   ├── api/            # Dexie.js queries para students
│   │   └── lib/            # Funciones puras de transformación
│   │
│   ├── ingestion/          # Carga y parsing de archivos
│   │   ├── model/          # ingestionStore.ts (orquestación — < 150 líneas)
│   │   ├── ui/             # FileUpload, ColumnMapper, UploadLog
│   │   ├── lib/            # Parsers y procesadores por tipo de archivo
│   │   │   ├── csv-parser.ts
│   │   │   ├── xlsx-parser.ts
│   │   │   ├── attendance-parser.ts
│   │   │   ├── syllabus-parser.ts
│   │   │   ├── normalizer.ts
│   │   │   └── process-file.ts  # Función unificada que delega por fileType
│   │   └── config/         # columnMappings.ts, constants.ts (MAX_FILE_SIZE)
│   │
│   ├── risk-engine/        # Motor de cálculo de riesgo
│   │   ├── model/          # riskStore.ts (cache de resultados)
│   │   ├── lib/            # calculator.ts (pura), compute-cohort-risks.ts (batch)
│   │   ├── config/         # thresholds.ts, factorWeights.ts
│   │   └── types/          # RiskInput, RiskOutput, RiskFactor, etc.
│   │
│   ├── analytics/          # Gráficos y métricas agregadas
│   │   ├── model/          # analyticsStore.ts
│   │   ├── ui/             # HoursChart, AttendanceHeatmap, RiskDistribution
│   │   └── lib/            # statsCalculator.ts, chartFormatters.ts
│   │
│   ├── crm/                # Notas y seguimiento
│   │   ├── model/          # crmStore.ts
│   │   ├── ui/             # NoteCard, NoteForm, TaskPanel, Timeline
│   │   ├── lib/            # noteSorter.ts, draftManager.ts, compute-stats.ts
│   │   └── config/         # predefinedTags.ts
│   │
│   └── ai-assistant/       # OPCIONAL - Solo si VITE_ENABLE_AI=true y VITE_GROQ_API_KEY configurada
│       ├── model/
│       ├── ui/
│       ├── lib/
│       ├── config/
│       └── index.ts
│
├── entities/
│   ├── student/            # Tipos Student, Cohort + validaciones Zod
│   ├── attendance/         # Tipos AttendanceRecord + schema Zod
│   ├── progress/           # Tipos ProgressRecord + schema Zod
│   ├── dedication/         # Tipos DedicationRecord + schema Zod
│   ├── syllabus/           # Tipos SyllabusModule + schema Zod
│   └── note/               # Tipos Note + schema Zod
│
├── shared/
│   ├── ui/                 # Button, Card, Badge, Input, Modal, Drawer, Toast
│   ├── api/                # db.ts (instancia Dexie), baseQueries.ts
│   ├── config/             # appConfig.ts, routes.ts (constantes de rutas), feature-flags.ts
│   ├── lib/                # Utilidades puras sin lógica de dominio
│   │   ├── utils.ts        # cn() (clsx+twMerge)
│   │   ├── collections.ts  # groupBy, indexBy — utilidades de colecciones
│   │   ├── text-utils.ts   # cleanCorruptedEncoding, normalizeForSearch
│   │   ├── date-utils.ts   # DATE_FORMATS, normalizeDate, tryParseDate, parseSpanishDate
│   │   ├── logger.ts       # log.debug/info/warn/error con niveles por entorno
│   │   ├── database.ts     # Instancia Dexie (EduTrackDatabase)
│   │   ├── database-helpers.ts # clearAllData, cleanInvalidDateRecords
│   │   ├── validators.ts   # Schemas Zod para validación en ingesta
│   │   └── index.ts        # Re-exports públicos
│   ├── hooks/              # useDebounce.ts, useLocalStorage.ts, usePagination.ts
│   └── types/              # Result<T>, Nullable<T>, tipos globales utilitarios
│
└── widgets/
    ├── student-dashboard/
    ├── cohort-overview/
    └── risk-alerts-panel/
```

### Estructura Interna de Feature (template obligatorio)

```
features/[nombre]/
├── model/
│   └── [nombre]Store.ts    # Zustand store con slice pattern
├── ui/
│   ├── [Componente].tsx    # Componentes visuales del feature
│   └── index.ts            # Re-exports públicos de UI
├── api/
│   └── [nombre]Api.ts      # Acceso a Dexie.js — funciones async tipadas
├── lib/
│   └── [logica].ts         # Funciones puras — sin imports de React ni Zustand
├── config/                 # (opcional) constantes y configuración
├── types/                  # (opcional) tipos propios si son muchos
└── index.ts                # Public API del feature — SOLO exportar lo necesario
```

## Flujo de Datos

```
Usuario → UI (widgets/pages)
         → feature/ui (componente)
         → feature/model (Zustand action)
         → shared/api (Dexie.js query)
         → IndexedDB
         ↑
         Datos suben por selectores de Zustand
```

Para el motor de riesgo el flujo es:
```
feature/model → feature/api (lee IndexedDB)
              → feature/lib/calculator.ts (función pura)
              → feature/model (guarda resultado en store)
              → UI consume via selector
```

## Convención de Public API (index.ts)

Cada feature, entity y shared segment debe tener un `index.ts` que actúa como barrera de abstracción:

### Feature Flags

- `VITE_ENABLE_AI`: Habilita/deshabilita feature de IA (default: false)
- `VITE_GROQ_API_KEY`: API key de Groq (obligatoria si VITE_ENABLE_AI=true)
- Implementación: `shared/config/feature-flags.ts`
- Si `VITE_ENABLE_AI=false` → no se carga el módulo `ai-assistant`
- Si `VITE_GROQ_API_KEY` no configurada → se muestra mensaje de configuración
- **NO hay fallback** a otros proveedores de IA
- Las features opcionales deben ser completamente aisladas (no afectan el core)

```typescript
// features/students/index.ts — solo exportar lo que otras capas necesitan
export { StudentTable } from './ui/StudentTable';
export { useStudentStore } from './model/studentStore';
export type { StudentFilters } from './types';
// NO exportar internals como api/ o lib/ directamente
```

## Configuración de IndexedDB (Dexie.js)

```typescript
// shared/api/db.ts
import Dexie, { type Table } from 'dexie';

export class EduTrackDatabase extends Dexie {
  cohorts!: Table<Cohort>;
  students!: Table<Student>;
  attendance!: Table<AttendanceRecord>;
  progress!: Table<ProgressRecord>;
  dedication!: Table<DedicationRecord>;
  syllabus!: Table<SyllabusModule>;
  notes!: Table<Note>;
  uploadLogs!: Table<UploadLog>;

  constructor() {
    super('edutrack-ta');
    this.version(1).stores({
      cohorts:    '++id, name, startDate',
      students:   '++id, cohortId, externalId, status',
      attendance: '++id, studentId, date, [studentId+date]',
      progress:   '++id, studentId, activityName, [studentId+activityName]',
      dedication: '++id, studentId, date, [studentId+date+platform]',
      syllabus:   '++id, cohortId, moduleNumber, [cohortId+moduleNumber]',
      notes:      '++id, studentId, type, priority, isCompleted',
      uploadLogs: '++id, cohortId, fileType, uploadedAt',
    });
  }
}

export const db = new EduTrackDatabase();
```

## Utilidades Compartidas (shared/lib/)

### Contrato de cada módulo

| Módulo | Responsabilidad | Importa de |
|--------|----------------|------------|
| `collections.ts` | `groupBy`, `indexBy` para indexar arrays | Nada |
| `text-utils.ts` | Limpieza de encoding corrupto, normalización para búsqueda | Nada |
| `date-utils.ts` | Parsing multi-formato de fechas, normalización a ISO | `date-fns` |
| `logger.ts` | Logging con niveles, controlado por entorno | `import.meta.env` |
| `database.ts` | Instancia Dexie, schema de tablas | `dexie`, entities types |
| `database-helpers.ts` | Operaciones destructivas globales (clearAll, cleanInvalid) | `database.ts` |
| `validators.ts` | Schemas Zod para ingesta | `zod`, `date-utils.ts` |
| `utils.ts` | `cn()` helper (clsx + tailwind-merge) | `clsx`, `tailwind-merge` |

### Regla de Unicidad
- `DATE_FORMATS` solo existe en `date-utils.ts`
- `CHAR_MAP` (encoding corruption) solo existe en `text-utils.ts`
- `normalizeDate()` solo existe en `date-utils.ts`
- Cualquier duplicación de estas funciones en features/ es una violación

## Cálculo de Riesgo Batch (risk-engine)

### `computeCohortRisks` — Punto de entrada para cálculos masivos

```typescript
// features/risk-engine/lib/compute-cohort-risks.ts
export interface StudentRiskResult {
  student: Student;
  risk: RiskOutput;
}

export async function computeCohortRisks(cohortId: string): Promise<StudentRiskResult[]>
```

### Cuándo usar cada función

| Función | Usar cuando... |
|---------|---------------|
| `calculateRisk(input)` | Tienes los datos ya en memoria para 1 estudiante (ej: StudentDetailPage) |
| `computeCohortRisks(cohortId)` | Necesitas riesgo de múltiples estudiantes (Dashboard, Students, Analytics) |

### Regla
Las pages y widgets NUNCA deben hacer su propio batch-load + loop con `calculateRisk`. Siempre delegar a `computeCohortRisks`.

## Ingestion: Patrón de Procesamiento

### Flujo simplificado post-refactor

```
ingestion-store.processFiles()
  └─ for each file:
       └─ processFile(fileType, file, cohortId)
            ├─ Validar tamaño (< 50MB)
            ├─ Detectar formato (csv/xlsx)
            ├─ Parsear según tipo
            ├─ Validar con Zod si aplica
            ├─ Normalizar datos
            ├─ Persistir en IndexedDB
            └─ Retornar FileResult { status, counts, errors }
```

### Regla del Store
El `ingestion-store.ts` solo ORQUESTA. No contiene lógica de parsing, validación, ni normalización. Toda esa lógica vive en `lib/process-file.ts` y sus submódulos.

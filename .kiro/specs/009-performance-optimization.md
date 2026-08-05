# Spec: Performance Optimization

## Overview
Optimización del rendimiento de EduTrack TA para eliminar patrones N+1 en queries a IndexedDB, centralizar el cálculo de riesgo, y reducir tiempos de carga en Dashboard, Students page y el pipeline de matching post-ingesta. El objetivo es que la app sea responsiva con cohortes de hasta 100 estudiantes.

## Requirements

### Functional Requirements
- [x] REQ-001: Crear función utilitaria `groupBy<T>(items, key)` en `shared/lib/collections.ts` para indexar arrays por campo
- [ ] REQ-002: Crear función `computeCohortRisks(cohortId)` que calcule riesgo batch para todos los estudiantes activos de una cohorte
- [ ] REQ-003: Refactorizar Dashboard para usar `computeCohortRisks` en vez de calcular riesgo individualmente
- [ ] REQ-004: Refactorizar Students page para usar `computeCohortRisks` y eliminar `getPendingActivities` individual por alumno
- [ ] REQ-005: Refactorizar `analytics-api.ts` (`getCohortAnalytics`) para filtrar datos por cohorte en la query y usar `computeCohortRisks`
- [ ] REQ-006: Refactorizar `matchAllRecords` para cargar la lista de estudiantes una sola vez y usar búsqueda en memoria
- [ ] REQ-007: Refactorizar `getAllStudentMetrics` para cargar datos batch y calcular métricas en memoria
- [ ] REQ-008: Refactorizar `bulkDeleteStudents` para usar `anyOf` y `bulkDelete` en vez de loop secuencial
- [ ] REQ-009: Eliminar double-fetch en CRM store (calcular stats desde notas ya cargadas)
- [ ] REQ-010: Agregar validación de tamaño de archivo (50MB max) antes de `file.arrayBuffer()` en el pipeline de ingesta

### Non-Functional Requirements
- [ ] NFR-001: Dashboard debe cargar en < 300ms con 30 estudiantes
- [ ] NFR-002: Students page debe cargar en < 500ms con 30 estudiantes
- [ ] NFR-003: `matchAllRecords` con 200 registros debe completar en < 1s
- [ ] NFR-004: `computeCohortRisks` para 30 estudiantes debe completar en < 200ms
- [ ] NFR-005: Ningún cambio debe alterar los resultados del motor de riesgo (mismos inputs → mismos outputs)
- [ ] NFR-006: Los refactors deben mantener la cobertura de tests existente (no romper tests)

## Design

### Arquitectura de la Solución

```
┌─────────────────────────────────────────────────────────┐
│  Pages (Dashboard, Students, Analytics)                  │
│  Solo consumen datos — no cargan directamente de DB      │
├─────────────────────────────────────────────────────────┤
│  computeCohortRisks() — Punto único de cálculo batch     │
│  ┌─────────────┐  ┌──────────────┐  ┌───────────────┐  │
│  │ Batch Load  │→ │ groupBy(id)  │→ │ calculateRisk │  │
│  │ (1 query/   │  │ (Map index)  │  │ (per student) │  │
│  │  tabla)     │  │              │  │               │  │
│  └─────────────┘  └──────────────┘  └───────────────┘  │
├─────────────────────────────────────────────────────────┤
│  IndexedDB (Dexie.js) — anyOf() para batch queries       │
└─────────────────────────────────────────────────────────┘
```

### Archivos Nuevos
| Archivo | Propósito |
|---------|-----------|
| `shared/lib/collections.ts` | `groupBy`, `indexBy` utilities |
| `features/risk-engine/lib/compute-cohort-risks.ts` | Función batch de cálculo de riesgo |

### Archivos Modificados
| Archivo | Cambio |
|---------|--------|
| `pages/dashboard/index.tsx` | Usar `computeCohortRisks` |
| `pages/students/index.tsx` | Usar `computeCohortRisks`, eliminar `getPendingActivities` loop |
| `features/analytics/api/analytics-api.ts` | Filtrar por studentIds, usar batch |
| `features/students/lib/matcher.ts` | Cargar estudiantes 1 vez, `findStudentInMemory` pura |
| `features/students/api/students-api.ts` | Reescribir `getAllStudentMetrics` y `bulkDeleteStudents` |
| `features/crm/model/crm-store.ts` | Eliminar double-fetch de stats |
| `features/crm/api/crm-api.ts` | Extraer `computeStatsFromNotes` como función pura |
| `features/ingestion/model/ingestion-store.ts` | Agregar validación de tamaño de archivo |

## Tasks

### Slice 1: Infraestructura base (utilidades compartidas)

- [ ] Task 1.1: Crear `shared/lib/collections.ts` con funciones `groupBy` y `indexBy`
  - Implementar `groupBy<T>(items: T[], key: keyof T): Map<string, T[]>`
  - Implementar `indexBy<T>(items: T[], key: keyof T): Map<string, T>`
  - Exportar desde `shared/lib/index.ts`
  - Agregar tests unitarios en `shared/lib/collections.test.ts`

- [ ] Task 1.2: Crear `features/risk-engine/lib/compute-cohort-risks.ts`
  - Implementar `computeCohortRisks(cohortId: string): Promise<StudentRiskResult[]>`
  - Batch load de todas las tablas con `anyOf(studentIds)`
  - Usar `groupBy` para indexar datos por `studentId`
  - Iterar estudiantes activos y ejecutar `calculateRisk` para cada uno
  - Exportar `StudentRiskResult` interface y función desde `features/risk-engine/index.ts`

- [ ] Task 1.3: Crear `features/crm/lib/compute-stats.ts`
  - Extraer lógica de `getNotesStats` a función pura `computeStatsFromNotes(notes: Note[]): NotesStats`
  - Sin dependencia de DB — opera sobre array en memoria
  - Tests unitarios

### Slice 2: Refactorizar páginas principales

- [ ] Task 2.1: Refactorizar `pages/dashboard/index.tsx`
  - Reemplazar el bloque de `Promise.all` + `students.map(calculateRisk)` por `computeCohortRisks`
  - Mantener la misma interfaz de datos para el render (KPIs, chart, topRisk)
  - Verificar que el dashboard renderiza igual que antes

- [ ] Task 2.2: Refactorizar `pages/students/index.tsx`
  - Reemplazar el `Promise.all(students.map(async student => ...))` por `computeCohortRisks`
  - Eliminar las llamadas individuales a `getPendingActivities(student.id)` dentro del map
  - Si pending activities es necesario, batch-load en una sola query y agrupar
  - Verificar filtros, sorting, y virtualización siguen funcionando

- [ ] Task 2.3: Refactorizar `features/analytics/api/analytics-api.ts`
  - En `getCohortAnalytics`: cambiar `db.attendance.toArray()` por `db.attendance.where('studentId').anyOf(studentIds).toArray()`
  - Idem para `dedication` y `progress`
  - Usar `computeCohortRisks` en vez del cálculo manual de riesgo
  - Verificar que los datos de analytics siguen correctos

### Slice 3: Refactorizar APIs y stores

- [ ] Task 3.1: Refactorizar `features/students/api/students-api.ts` — `getAllStudentMetrics`
  - Cargar todos los datos batch al inicio (1 query por tabla)
  - Usar `groupBy` para indexar
  - Calcular métricas iterando en memoria sin queries adicionales
  - Mantener la misma interfaz de retorno `(Student & { metrics: StudentMetrics })[]`

- [ ] Task 3.2: Refactorizar `features/students/api/students-api.ts` — `bulkDeleteStudents`
  - Reemplazar loop secuencial por:
    ```typescript
    await db.students.bulkDelete(ids);
    await db.attendance.where('studentId').anyOf(ids).delete();
    await db.progress.where('studentId').anyOf(ids).delete();
    await db.dedication.where('studentId').anyOf(ids).delete();
    await db.notes.where('studentId').anyOf(ids).delete();
    await db.moduleGrades.where('studentId').anyOf(ids).delete();
    ```
  - Mantener dentro de transacción `db.transaction('rw', [...])`

- [ ] Task 3.3: Refactorizar `features/students/lib/matcher.ts`
  - Cargar `db.students.toArray()` UNA vez al inicio de `matchAllRecords`
  - Crear función pura `findStudentInMemory(name: string, students: Student[]): string | null`
  - Mover la lógica de matching fuzzy a la función pura (testeable)
  - Eliminar las queries individuales dentro de los loops
  - También batch-cargar los registros unmatchados con filtros de Dexie más eficientes

- [ ] Task 3.4: Refactorizar `features/crm/model/crm-store.ts`
  - En `loadNotes`: cargar notas una sola vez y calcular stats con `computeStatsFromNotes`
  - Eliminar la llamada paralela a `crmApi.getNotesStats(filters)`
  - Mantener la misma interfaz del store (notes + stats)

### Slice 4: Protecciones y limpieza

- [ ] Task 4.1: Agregar validación de tamaño de archivo en ingestion
  - En `ingestion-store.ts` → `processFiles`: validar `file.size <= 50MB` antes de procesar
  - Mostrar error descriptivo con el tamaño actual vs límite
  - Agregar constante `MAX_FILE_SIZE` en `features/ingestion/config/constants.ts`

- [ ] Task 4.2: Verificación de regresión
  - Ejecutar `npm run typecheck` — debe pasar sin errores
  - Ejecutar `npm run test` — todos los tests existentes deben pasar
  - Verificar manualmente: cargar datos desde data/private, confirmar Dashboard y Students muestran los mismos datos que antes
  - Confirmar que el cálculo de riesgo produce los mismos resultados (comparar 3 estudiantes antes/después)

## Acceptance Criteria

### Scenario: Dashboard carga rápido con datos reales
**Given** la cohorte tiene 25 estudiantes con datos de attendance, progress y dedication
**When** se navega al Dashboard
**Then** los KPIs, chart de distribución y tabla de riesgo se renderizan en menos de 500ms (sin skeleton visible por más de 300ms)

### Scenario: Students page no bloquea con cohorte grande
**Given** la cohorte tiene 25 estudiantes activos
**When** se navega a la página de Estudiantes
**Then** la tabla virtualizada muestra los datos con risk badges en menos de 500ms
**And** los filtros responden inmediatamente sin delay perceptible

### Scenario: Matcher procesa batch eficientemente
**Given** se cargan 150 registros de asistencia sin studentId (solo studentName)
**When** se ejecuta `matchAllRecords`
**Then** completa en menos de 1 segundo y reporta matched/unmatched correctamente

### Scenario: Eliminar estudiantes en bulk es atómico y rápido
**Given** se seleccionan 5 estudiantes para eliminar
**When** se confirma la eliminación
**Then** todos los registros relacionados se eliminan en una sola transacción en menos de 200ms

### Scenario: Archivo grande es rechazado antes de procesar
**Given** un usuario selecciona un archivo XLSX de 60MB
**When** se intenta procesar
**Then** se muestra un error toast indicando "Archivo excede el límite de 50MB" sin intentar leer el contenido

### Scenario: Los scores de riesgo no cambian post-refactor
**Given** los datos actuales de la cohorte RTD-24-01-06-0021-4
**When** se ejecuta `computeCohortRisks` con los mismos datos
**Then** los riskScores de cada estudiante son idénticos a los calculados con el método anterior (antes del refactor)

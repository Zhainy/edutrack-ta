# Performance Optimization Steering

## Principio General
EduTrack TA opera 100% en el navegador con IndexedDB. El rendimiento percibido depende de minimizar queries a Dexie.js y evitar recálculos redundantes. Con cohortes de 20-100 estudiantes, un enfoque naive (query por estudiante) se vuelve inaceptable rápidamente.

## Anti-Patrón: N+1 Queries en IndexedDB

### Prohibido
```typescript
// ❌ NUNCA hacer esto — N queries para N estudiantes
for (const student of students) {
  const attendance = await db.attendance.where('studentId').equals(student.id).toArray();
  const dedication = await db.dedication.where('studentId').equals(student.id).toArray();
  // ...
}
```

### Correcto: Batch Load + Filter en Memoria
```typescript
// ✅ Cargar todo una vez, filtrar en memoria
const [students, allAttendance, allDedication, allProgress, syllabus] = await Promise.all([
  db.students.where('cohortId').equals(cohortId).toArray(),
  db.attendance.where('studentId').anyOf(studentIds).toArray(),
  db.dedication.where('studentId').anyOf(studentIds).toArray(),
  db.progress.where('studentId').anyOf(studentIds).toArray(),
  db.syllabus.where('cohortId').equals(cohortId).toArray(),
]);

// Indexar por studentId para O(1) lookup
const attendanceByStudent = groupBy(allAttendance, 'studentId');
const dedicationByStudent = groupBy(allDedication, 'studentId');
const progressByStudent = groupBy(allProgress, 'studentId');
```

### Regla de Decisión
- **< 5 estudiantes**: queries individuales aceptables
- **≥ 5 estudiantes**: SIEMPRE batch load + filter en memoria
- **Todas las tablas de una cohorte**: usar `anyOf(studentIds)` de Dexie

## Función `groupBy` Utilitaria

Ubicación: `shared/lib/collections.ts`

```typescript
export function groupBy<T>(items: T[], key: keyof T): Map<string, T[]> {
  const map = new Map<string, T[]>();
  for (const item of items) {
    const k = String(item[key]);
    const group = map.get(k);
    if (group) group.push(item);
    else map.set(k, [item]);
  }
  return map;
}
```

## Centralización del Cálculo de Riesgo

### Problema
`calculateRisk()` se invoca en 4+ lugares con el mismo patrón boilerplate de filtrado de datos. Cada lugar re-implementa la misma lógica de preparación.

### Solución: `computeCohortRisks`
Ubicación: `features/risk-engine/lib/compute-cohort-risks.ts`

```typescript
export interface StudentRiskResult {
  student: Student;
  risk: RiskOutput;
}

/**
 * Calcula riesgo para todos los estudiantes activos de una cohorte.
 * Carga datos una sola vez (batch) y ejecuta calculateRisk por estudiante.
 */
export async function computeCohortRisks(cohortId: string): Promise<StudentRiskResult[]> {
  // 1. Batch load
  // 2. groupBy studentId
  // 3. map + calculateRisk
  // 4. return results
}
```

**Regla**: Todo componente o API que necesite riesgo de múltiples estudiantes DEBE usar `computeCohortRisks`. Solo `StudentDetailPage` (un estudiante) puede usar `calculateRisk` directamente.

## Matcher: Carga de Estudiantes en Memoria

### Problema
`findStudentId()` en `matcher.ts` ejecuta `db.students.toArray()` en cada invocación. Si hay 200 registros sin match, carga la tabla 200 veces.

### Solución
```typescript
export async function matchAllRecords(): Promise<MatchResult> {
  // Cargar TODOS los estudiantes UNA vez al inicio
  const allStudents = await db.students.toArray();
  
  // Pasar referencia a findStudentInMemory (función pura)
  for (const record of unmatchedRecords) {
    const id = findStudentInMemory(record.name, allStudents);
    // ...
  }
}
```

## Renders Redundantes en React

### Reglas
1. **`useMemo`** para derivar datos filtrados/ordenados de arrays grandes (>20 items)
2. **`useCallback`** solo cuando se pasa como prop a componentes memoizados
3. **NO** usar `useMemo` en cálculos triviales (strings, booleans simples)
4. **`dexie-react-hooks` / `useLiveQuery`**: Preferir sobre `useEffect` + `useState` para queries reactivas a IndexedDB

### Data Loading Pattern
```typescript
// ✅ Correcto: un solo useEffect que carga batch
useEffect(() => {
  let cancelled = false;
  async function load() {
    const data = await computeCohortRisks(cohortId);
    if (!cancelled) setData(data);
  }
  void load();
  return () => { cancelled = true; };
}, [cohortId]); // Recargar cuando cambie la cohorte

// ❌ Incorrecto: múltiples useEffects que cargan datos relacionados por separado
```

## CRM Store: Evitar Double-Fetch

### Problema
`getNotesStats()` internamente llama a `getAllNotes()`, y el store llama ambas en paralelo.

### Solución
```typescript
// Calcular stats desde los datos ya cargados
loadNotes: async () => {
  const notes = await crmApi.getAllNotes(filters);
  const stats = computeStatsFromNotes(notes); // función pura local
  set({ notes, stats });
}
```

## Validación de Archivos Pre-Procesamiento

Antes de llamar a `file.arrayBuffer()`:
```typescript
const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50MB
if (file.size > MAX_FILE_SIZE) {
  throw new Error(`Archivo excede el límite de 50MB: ${(file.size / 1024 / 1024).toFixed(1)}MB`);
}
```

## Métricas de Referencia (targets)

| Operación | Target | Actual (estimado) |
|-----------|--------|-------------------|
| Carga de Dashboard (30 alumnos) | < 300ms | ~2s (N+1) |
| Carga de Students page (30 alumnos) | < 500ms | ~3s (N+1 + pending) |
| `matchAllRecords` (200 registros) | < 1s | ~5s (200 queries) |
| Risk calculation (1 estudiante) | < 50ms | ~50ms ✅ |
| `computeCohortRisks` (30 alumnos) | < 200ms | N/A (nuevo) |

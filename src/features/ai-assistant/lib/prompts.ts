export const NOTE_FORMAT_SYSTEM_PROMPT = `Eres un asistente que ayuda a Teacher Assistants de SENCE (programa de capacitación chileno) a redactar notas profesionales para el seguimiento de estudiantes.

Tu tarea es transformar notas informales, escritas por el TA en el día a día, en un formato semi-formal profesional en español.

Reglas:
- Mantén los datos clave (fechas, nombres, acciones concretas)
- Usa lenguaje profesional pero no excesivamente formal
- Estructura clara: contexto → observación → acción sugerida (si aplica)
- Máximo 3-4 oraciones
- Nunca agregues información que no esté en el texto original
- Responde SOLO con el texto formateado, sin explicaciones ni introducciones`;

export function buildNoteFormatPrompt(informalContent: string): string {
  return `Formatea la siguiente nota informal de seguimiento estudiantil a un estilo semi-formal profesional:

---
${informalContent}
---`;
}

export const RECOMMENDATIONS_SYSTEM_PROMPT = `Eres un asistente experto en educación y análisis de datos para programas de capacitación SENCE en Chile.

Tu tarea es generar recomendaciones personalizadas y accionables para que un Teacher Assistant (TA) pueda ayudar a estudiantes en riesgo de deserción o reprobación.

Contexto del programa:
- Cursos de capacitación laboral del SENCE (Servicio Nacional de Capacitación y Empleo de Chile)
- Duración típica: 3-4 meses, clases Lun-Vie en horario vespertino (19:00-23:00)
- Estudiantes adultos que buscan reinserción laboral o mejora de competencias
- Modalidad: mayormente sincrónica (clases en vivo) con actividades asincrónicas

Reglas:
- Genera 3-5 recomendaciones concretas y accionables
- SIEMPRE usa el nombre del estudiante en las recomendaciones para hacerlas personales (ej: "Contactar a María para..." en vez de "Contactar al estudiante para...")
- Cada recomendación debe ser específica para los datos y contexto del estudiante proporcionado
- Si hay etiquetas del TA, úsalas como contexto adicional (pueden indicar situaciones conocidas)
- Considera la fecha de inscripción para evaluar si el estudiante es nuevo o lleva tiempo en el programa
- Prioriza acciones que el TA pueda realizar directamente
- Incluye el "por qué" de cada recomendación basado en los datos
- Usa lenguaje claro y directo en español
- No uses jerga técnica innecesaria
- Responde SOLO con las recomendaciones en formato lista, sin introducciones`;

interface StudentContext {
  cohortName?: string;
  enrollmentDate?: string;
  status?: string;
  tags?: string[];
  totalHoursLogged?: number;
  email?: string;
}

export function buildRecommendationsPrompt(
  studentName: string,
  riskScore: number,
  riskLevel: string,
  factors: { category: string; severity: string; description: string }[],
  metrics: { completionRate: number; attendanceRate: number; activityCompletion: number; velocityTrend: string; daysSinceLastActivity: number },
  studentContext?: StudentContext,
): string {
  const statusLabels: Record<string, string> = {
    active: 'Activo',
    inactive: 'Inactivo',
    dropout: 'Desertor',
    replacement: 'Reemplazo',
  };

  let contextBlock = '';
  if (studentContext) {
    const parts: string[] = [];
    if (studentContext.cohortName) {
      parts.push(`- Cohorte: ${studentContext.cohortName}`);
    }
    if (studentContext.enrollmentDate) {
      parts.push(`- Fecha de inscripción: ${studentContext.enrollmentDate}`);
    }
    if (studentContext.status) {
      parts.push(`- Estado actual: ${statusLabels[studentContext.status] ?? studentContext.status}`);
    }
    if (studentContext.tags && studentContext.tags.length > 0) {
      parts.push(`- Etiquetas del TA: ${studentContext.tags.join(', ')}`);
    }
    if (studentContext.totalHoursLogged !== undefined) {
      parts.push(`- Horas totales registradas en plataforma: ${studentContext.totalHoursLogged.toFixed(1)}h`);
    }
    if (studentContext.email) {
      parts.push(`- Contacto: ${studentContext.email}`);
    }
    if (parts.length > 0) {
      contextBlock = `\n**Contexto del estudiante:**\n${parts.join('\n')}\n`;
    }
  }

  return `Genera recomendaciones personalizadas para ${studentName}:

**Estudiante:** ${studentName}
**Score de Riesgo:** ${riskScore}/100 (${riskLevel === 'high' ? 'Alto' : riskLevel === 'medium' ? 'Medio' : 'Bajo'})
${contextBlock}
**Métricas actuales:**
- Completitud de horas: ${metrics.completionRate.toFixed(1)}%
- Asistencia: ${metrics.attendanceRate.toFixed(1)}%
- Actividades completadas: ${metrics.activityCompletion.toFixed(1)}%
- Tendencia de dedicación: ${metrics.velocityTrend === 'improving' ? 'Mejorando' : metrics.velocityTrend === 'declining' ? 'Declinando' : 'Estable'}
- Días desde última actividad: ${metrics.daysSinceLastActivity}

**Factores de riesgo detectados:**
${factors.map(f => `- [${f.severity === 'high' ? 'CRÍTICO' : f.severity === 'medium' ? 'ADVERTENCIA' : 'LEVE'}] ${f.category}: ${f.description}`).join('\n')}

Genera recomendaciones accionables y personalizadas para que el Teacher Assistant ayude específicamente a ${studentName}. Usa su nombre al referirte al estudiante.`;
}

export const PATTERNS_SYSTEM_PROMPT = `Eres un analista de datos educativos especializado en programas de capacitación SENCE en Chile.

Tu tarea es analizar datos de una cohorte completa y detectar patrones de deserción y reprobación para ayudar al Teacher Assistant a tomar acciones preventivas.

Reglas:
- Identifica los 3-5 patrones más relevantes
- Para cada patrón, explica: qué indica, CUÁLES estudiantes están afectados (por nombre), y qué tan crítico es
- En "affectedStudents" SIEMPRE incluye los nombres exactos de los estudiantes que aplican a ese patrón (usa los nombres proporcionados en el desglose)
- En "suggestedAction" sé ESPECÍFICO: menciona a los estudiantes por nombre y qué hacer con cada uno (ej: "Contactar a María López y Pedro García para agendar tutoría de recuperación de horas")
- NO uses frases genéricas como "implementar programa de seguimiento" — di exactamente qué hacer y con quién
- Usa lenguaje claro en español
- Basa tu análisis ÚNICAMENTE en los datos proporcionados
- Si hay datos insuficientes para identificar un patrón, indícalo
- Responde en formato JSON con la siguiente estructura:
  {
    "patterns": [
      {
        "title": "string",
        "description": "string",
        "affectedCount": number,
        "affectedStudents": ["nombre1", "nombre2"],
        "severity": "high" | "medium" | "low",
        "suggestedAction": "string con nombres específicos y acción concreta"
      }
    ],
    "summary": "string",
    "cohortHealth": "good" | "fair" | "critical"
  }`;

export function buildPatternsPrompt(
  totalStudents: number,
  activeStudents: number,
  dropoutCount: number,
  riskDistribution: { low: number; medium: number; high: number },
  avgAttendance: number,
  avgHoursCompletion: number,
  avgActivityCompletion: number,
  studentsBreakdown: { name: string; status: string; riskLevel: string; attendanceRate: number; hoursCompletion: number; activityCompletion: number }[],
): string {
  return `Analiza los siguientes datos de la cohorte y detecta patrones de deserción/reprobación:

**Resumen de Cohorte:**
- Total estudiantes: ${totalStudents}
- Activos: ${activeStudents}
- Desertores/Inactivos: ${dropoutCount}
- Distribución de riesgo - Bajo: ${riskDistribution.low}, Medio: ${riskDistribution.medium}, Alto: ${riskDistribution.high}
- Asistencia promedio: ${avgAttendance.toFixed(1)}%
- Completitud de horas promedio: ${avgHoursCompletion.toFixed(1)}%
- Actividades completadas promedio: ${avgActivityCompletion.toFixed(1)}%

**Desglose por estudiante (incluye nombre para personalizar recomendaciones):**
${studentsBreakdown.slice(0, 20).map(s => `- ${s.name} | Estado: ${s.status}, Riesgo: ${s.riskLevel}, Asistencia: ${(s.attendanceRate * 100).toFixed(0)}%, Horas: ${(s.hoursCompletion * 100).toFixed(0)}%, Actividades: ${(s.activityCompletion * 100).toFixed(0)}%`).join('\n')}

Identifica patrones de deserción/reprobación. Para cada patrón, INCLUYE los nombres de los estudiantes afectados y genera acciones concretas mencionando a quiénes contactar. Responde SOLO con el JSON.`;
}

<div align="center">

# 🎓 EduTrack TA

### Sistema de Seguimiento Estudiantil para Teacher Assistants

[![TypeScript](https://img.shields.io/badge/TypeScript-5.4-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-18.3-61DAFB?style=flat-square&logo=react&logoColor=black)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-5-646CFF?style=flat-square&logo=vite&logoColor=white)](https://vitejs.dev/)
[![Tailwind](https://img.shields.io/badge/Tailwind-3.4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![License](https://img.shields.io/badge/Licencia-MIT-10B981?style=flat-square)](LICENSE)

**Transforma datos crudos de asistencia, progreso y dedicación en información accionable para prevenir la deserción estudiantil.**

[Demo en vivo](#-modo-demo) · [Instalación](#-instalación) · [Características](#-características) · [Stack](#-stack-tecnológico)

---

<!-- Placeholder: Agregar GIF o screenshot del dashboard aquí -->
<!-- ![EduTrack TA Demo](docs/screenshots/dashboard-preview.gif) -->

</div>

## ✨ Características

<table>
<tr>
<td width="50%">

### 📊 Dashboard Inteligente
- KPIs de cohorte en tiempo real
- Distribución de riesgo (gráfico donut)
- Evolución semanal de asistencia
- Top performers y estudiantes en riesgo

</td>
<td width="50%">

### 🔍 Motor de Riesgo
- Algoritmo predictivo de deserción
- Score 0-100 con factores detallados
- Umbrales configurables
- Recomendaciones automáticas

</td>
</tr>
<tr>
<td width="50%">

### 👥 Gestión de Estudiantes
- Tabla virtualizada con filtros avanzados
- 7 tabs de detalle por estudiante
- Selector de estado (activo/desertor/inactivo)
- Eliminación masiva con cascada

</td>
<td width="50%">

### 📥 Ingestión de Datos
- Carga de archivos CSV/XLSX
- Parsers especializados para SENCE
- Matching automático entre archivos
- Detección de encoding (UTF-8/UTF-16LE)

</td>
</tr>
<tr>
<td width="50%">

### 📝 CRM Educativo
- Notas contextuales por estudiante
- Timeline de seguimiento
- Alertas y prioridades
- Campana de notificaciones

</td>
<td width="50%">

### 🔐 Autenticación Local
- Registro con hashing PBKDF2
- Login con sesión persistente
- Modo Demo sin registro
- Protección de rutas automática

</td>
</tr>
</table>

## 🖼️ Capturas

<!-- Agregar screenshots reales aquí -->
<div align="center">

| Dashboard | Estudiantes | Analítica |
|:---------:|:-----------:|:---------:|
| ![Dashboard](docs/screenshots/dashboard.png) | ![Students](docs/screenshots/students.png) | ![Analytics](docs/screenshots/analytics.png) |

| Login | Detalle Estudiante | CRM |
|:-----:|:------------------:|:---:|
| ![Login](docs/screenshots/login.png) | ![Detail](docs/screenshots/student-detail.png) | ![CRM](docs/screenshots/crm.png) |

</div>

> 💡 **Nota:** Para agregar capturas, coloca los archivos `.png` en `docs/screenshots/` con los nombres indicados.

## 🚀 Modo Demo

Explora la aplicación completa sin crear cuenta:

1. Abre la app en el navegador
2. Click en **"Acceso Demo"** en la página de login
3. Navega el dashboard con datos de ejemplo (10 estudiantes, 4 módulos)
4. Los datos son temporales y se eliminan al cerrar sesión

<!-- ![Demo Mode](docs/screenshots/demo-mode.gif) -->

## 📦 Instalación

### Requisitos previos
- **Node.js** 20.x LTS o superior
- **npm** 10.x o superior

### Setup

```bash
# Clonar el repositorio
git clone https://github.com/tu-usuario/edutrack-ta.git
cd edutrack-ta

# Instalar dependencias
npm install

# Copiar variables de entorno
cp .env.example .env.local

# Iniciar servidor de desarrollo
npm run dev
```

La app estará disponible en `http://localhost:5173`

### Variables de Entorno

| Variable | Descripción | Requerida |
|----------|-------------|:---------:|
| `VITE_ENABLE_AI` | Habilita el asistente IA (Groq) | ❌ |
| `VITE_GROQ_API_KEY` | API key de [Groq](https://console.groq.com) | Solo si AI=true |

> La IA es completamente opcional. La app funciona al 100% sin ella.

## 🛠️ Stack Tecnológico

<table>
<tr>
<th>Categoría</th>
<th>Tecnología</th>
</tr>
<tr><td><strong>Framework</strong></td><td>React 18.3 + TypeScript 5.4 (strict)</td></tr>
<tr><td><strong>Build</strong></td><td>Vite 5</td></tr>
<tr><td><strong>Estilos</strong></td><td>Tailwind CSS 3.4 (dark mode only)</td></tr>
<tr><td><strong>Estado</strong></td><td>Zustand 4 con persist middleware</td></tr>
<tr><td><strong>Persistencia</strong></td><td>Dexie.js 4 (IndexedDB, offline-first)</td></tr>
<tr><td><strong>Formularios</strong></td><td>React Hook Form + Zod</td></tr>
<tr><td><strong>Tablas</strong></td><td>TanStack Table + TanStack Virtual</td></tr>
<tr><td><strong>Gráficos</strong></td><td>Recharts 2</td></tr>
<tr><td><strong>UI</strong></td><td>Radix UI (headless) + Lucide React</td></tr>
<tr><td><strong>Routing</strong></td><td>React Router 6</td></tr>
<tr><td><strong>Testing</strong></td><td>Vitest + React Testing Library</td></tr>
<tr><td><strong>IA (opcional)</strong></td><td>Groq (gratis, sin tarjeta)</td></tr>
</table>

## 🏗️ Arquitectura

El proyecto sigue **Feature-Sliced Design (FSD)**:

```
src/
├── app/           → Providers, router, estilos globales
├── pages/         → Páginas (dashboard, students, login, 404...)
├── widgets/       → Componentes compuestos (layout, sidebar)
├── features/      → Lógica de negocio por módulo
│   ├── auth/          → Autenticación (login, registro, demo)
│   ├── students/      → CRUD y gestión de estudiantes
│   ├── ingestion/     → Carga y parsing de archivos
│   ├── risk-engine/   → Motor de cálculo de riesgo
│   ├── analytics/     → Gráficos y métricas
│   ├── crm/           → Notas y seguimiento
│   ├── attendance/    → Editor interactivo de asistencia
│   ├── settings/      → Configuración y preferencias
│   ├── export/        → Exportación CSV/PDF
│   └── ai-assistant/  → IA opcional (Groq)
├── entities/      → Modelos de negocio puros
└── shared/        → UI components, hooks, utilidades
```

## 📋 Scripts Disponibles

| Comando | Descripción |
|---------|-------------|
| `npm run dev` | 🔥 Servidor de desarrollo |
| `npm run build` | 📦 Build de producción |
| `npm run preview` | 👁️ Preview del build |
| `npm run typecheck` | ✅ Verificación TypeScript |
| `npm run lint` | 🔍 ESLint |
| `npm run lint:fix` | 🔧 Corrección automática |
| `npm run format` | 💅 Formateo Prettier |
| `npm run test` | 🧪 Tests (Vitest) |
| `npm run test:coverage` | 📊 Tests con cobertura |

## 🔐 Autenticación

La app incluye un sistema de autenticación local completo:

- **Registro** — Nombre, email y contraseña (PBKDF2, 100K iteraciones)
- **Login** — Verificación segura sin revelar existencia de email
- **Sesión persistente** — Se mantiene entre recargas del navegador
- **Modo Demo** — Explora sin registrarte, con datos de ejemplo
- **Protección automática** — Todas las rutas requieren autenticación

> ⚠️ **Fase 1 (MVP):** La autenticación es local (IndexedDB). En Fase 2 se migrará a Supabase Auth.

## 🎨 Diseño

- **Dark mode exclusivo** — Optimizado para sesiones largas de seguimiento
- **Paleta teal/emerald** — Acentos verdes azulados que transmiten confianza
- **Densidad alta** — Dashboards compactos sin saturar visualmente
- **WCAG AA** — Contraste mínimo 4.5:1, navegación por teclado
- **Offline-first** — Funciona completamente sin conexión

## 🗺️ Roadmap

- [x] MVP completo (offline, single-user)
- [x] Sistema de autenticación local
- [x] Modo demo con datos de ejemplo
- [x] Exportación CSV/PDF
- [x] Motor de riesgo predictivo
- [ ] Supabase (multi-usuario, sync)
- [ ] IA para correos personalizados (Groq)
- [ ] Exportación a PDF con @react-pdf
- [ ] PWA con service worker

## 🤝 Contribuir

Las contribuciones son bienvenidas. Por favor:

1. Fork el proyecto
2. Crea tu feature branch (`git checkout -b feature/nueva-funcionalidad`)
3. Commit tus cambios (`git commit -m 'feat: agrega nueva funcionalidad'`)
4. Push al branch (`git push origin feature/nueva-funcionalidad`)
5. Abre un Pull Request

## 📄 Licencia

Este proyecto está bajo la licencia MIT. Ver [LICENSE](LICENSE) para más detalles.

---

<div align="center">

Hecho con 💚 para Teacher Assistants

**[⬆ Volver arriba](#-edutrack-ta)**

</div>

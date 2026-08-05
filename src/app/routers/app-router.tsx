import { Routes, Route, Navigate } from 'react-router-dom';
import { MainLayout } from '@/widgets/layout/main-layout';
import { AuthGuard } from '@/features/auth/ui/auth-guard';
import { DemoBanner } from '@/features/auth/ui/demo-banner';
import { LoginPage } from '@/pages/login';
import { DashboardPage } from '@/pages/dashboard';
import { StudentsPage } from '@/pages/students';
import { StudentDetailPage } from '@/pages/students/[id]';
import { AttendancePage } from '@/pages/attendance';
import { IngestionPage } from '@/pages/ingestion';
import { AnalyticsPage } from '@/pages/analytics';
import { CrmPage } from '@/pages/crm';
import { SettingsPage } from '@/pages/settings';
import { AiInsightsPage } from '@/pages/ai-insights';
import { NotFoundPage } from '@/pages/not-found';

export function AppRouter() {
  return (
    <Routes>
      {/* Public routes */}
      <Route path="/login" element={<LoginPage />} />

      {/* Protected routes — wrapped in AuthGuard */}
      <Route
        element={
          <AuthGuard>
            <>
              <DemoBanner />
              <MainLayout />
            </>
          </AuthGuard>
        }
      >
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/students" element={<StudentsPage />} />
        <Route path="/students/:id" element={<StudentDetailPage />} />
        <Route path="/attendance" element={<AttendancePage />} />
        <Route path="/ingestion" element={<IngestionPage />} />
        <Route path="/analytics" element={<AnalyticsPage />} />
        <Route path="/crm" element={<CrmPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="/ai-insights" element={<AiInsightsPage />} />
      </Route>

      {/* 404 catch-all — outside AuthGuard */}
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}

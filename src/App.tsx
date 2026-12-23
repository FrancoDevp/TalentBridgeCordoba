import { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { I18nProvider } from './i18n/I18nContext';
import { ThemeProvider } from './theme/ThemeContext';
import { AccessibilityProvider } from './accessibility/AccessibilityContext';
import { AuthProvider } from './store/AuthContext';
import { AppProvider } from './store/AppContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import { PageTransitionLoader } from './components/PageTransitionLoader';
import { AccessibilityWidget, SkipToContent } from './components/AccessibilityWidget';
import { LandingPage } from './pages/LandingPage';

// Lazy-loaded portal & auth routes — reduces initial Landing JS bundle dramatically
const DemoEntryPage = lazy(() =>
  import('./pages/DemoEntryPage').then((m) => ({ default: m.DemoEntryPage }))
);
const StudentOnboardingPage = lazy(() =>
  import('./pages/student/StudentOnboardingPage').then((m) => ({
    default: m.StudentOnboardingPage,
  }))
);
const PendingApprovalPage = lazy(() =>
  import('./pages/student/PendingApprovalPage').then((m) => ({
    default: m.PendingApprovalPage,
  }))
);
const StudentOpportunitiesPage = lazy(() =>
  import('./pages/student/StudentOpportunitiesPage').then((m) => ({
    default: m.StudentOpportunitiesPage,
  }))
);
const StudentApplicationsPage = lazy(() =>
  import('./pages/student/StudentApplicationsPage').then((m) => ({
    default: m.StudentApplicationsPage,
  }))
);
const StudentProfilePage = lazy(() =>
  import('./pages/student/StudentProfilePage').then((m) => ({ default: m.StudentProfilePage }))
);
const CompanyCandidatesPage = lazy(() =>
  import('./pages/company/CompanyCandidatesPage').then((m) => ({
    default: m.CompanyCandidatesPage,
  }))
);
const CompanyVacanciesPage = lazy(() =>
  import('./pages/company/CompanyVacanciesPage').then((m) => ({ default: m.CompanyVacanciesPage }))
);
const CompanyNewVacancyPage = lazy(() =>
  import('./pages/company/CompanyNewVacancyPage').then((m) => ({
    default: m.CompanyNewVacancyPage,
  }))
);
const AdminInboxPage = lazy(() =>
  import('./pages/admin/AdminInboxPage').then((m) => ({ default: m.AdminInboxPage }))
);
const AdminDirectoryPage = lazy(() =>
  import('./pages/admin/AdminDirectoryPage').then((m) => ({ default: m.AdminDirectoryPage }))
);
const AdminAlertsPage = lazy(() =>
  import('./pages/admin/AdminAlertsPage').then((m) => ({ default: m.AdminAlertsPage }))
);
const AdminIndicatorsPage = lazy(() =>
  import('./pages/admin/AdminIndicatorsPage').then((m) => ({ default: m.AdminIndicatorsPage }))
);
const NotificationsPage = lazy(() =>
  import('./pages/shared/NotificationsPage').then((m) => ({ default: m.NotificationsPage }))
);

export default function App() {
  return (
    <ThemeProvider>
      <I18nProvider>
        <AccessibilityProvider>
          <AuthProvider>
            <AppProvider>
              <BrowserRouter>
                <SkipToContent />
                <PageTransitionLoader />
                <Suspense fallback={null}>
                <Routes>
                  <Route path="/" element={<LandingPage />} />
                  <Route path="/ingresar" element={<DemoEntryPage />} />
                  <Route
                    path="/verificacion-pendiente"
                    element={
                      <ProtectedRoute allowedRoles={['student', 'admin']} allowPending>
                        <PendingApprovalPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/onboarding"
                    element={
                      <ProtectedRoute
                        allowedRoles={['student', 'admin']}
                        unauthenticatedRedirect="/ingresar?mode=signup"
                      >
                        <StudentOnboardingPage />
                      </ProtectedRoute>
                    }
                  />

                  {/* Student Portal */}
                  <Route
                    path="/estudiante"
                    element={
                      <ProtectedRoute allowedRoles={['student']} requireLinkedStudent>
                        <StudentOpportunitiesPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/estudiante/postulaciones"
                    element={
                      <ProtectedRoute allowedRoles={['student']} requireLinkedStudent>
                        <StudentApplicationsPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/estudiante/avisos"
                    element={
                      <ProtectedRoute allowedRoles={['student']} requireLinkedStudent>
                        <NotificationsPage role="student" />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/estudiante/perfil"
                    element={
                      <ProtectedRoute allowedRoles={['student']} requireLinkedStudent>
                        <StudentProfilePage />
                      </ProtectedRoute>
                    }
                  />

                  {/* Company Portal */}
                  <Route
                    path="/empresa"
                    element={
                      <ProtectedRoute allowedRoles={['company']}>
                        <Navigate to="/empresa/candidatos" replace />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/empresa/candidatos"
                    element={
                      <ProtectedRoute allowedRoles={['company']}>
                        <CompanyCandidatesPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/empresa/vacantes"
                    element={
                      <ProtectedRoute allowedRoles={['company']}>
                        <CompanyVacanciesPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/empresa/vacantes/nueva"
                    element={
                      <ProtectedRoute allowedRoles={['company']}>
                        <CompanyNewVacancyPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/empresa/avisos"
                    element={
                      <ProtectedRoute allowedRoles={['company']}>
                        <NotificationsPage role="company" />
                      </ProtectedRoute>
                    }
                  />

                  {/* Coordinator / Admin Portal (Lisandro) */}
                  <Route
                    path="/admin"
                    element={
                      <ProtectedRoute allowedRoles={['admin']}>
                        <AdminInboxPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/admin/directorio"
                    element={
                      <ProtectedRoute allowedRoles={['admin']}>
                        <AdminDirectoryPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/admin/alertas"
                    element={
                      <ProtectedRoute allowedRoles={['admin']}>
                        <AdminAlertsPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/admin/indicadores"
                    element={
                      <ProtectedRoute allowedRoles={['admin']}>
                        <AdminIndicatorsPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/admin/avisos"
                    element={
                      <ProtectedRoute allowedRoles={['admin']}>
                        <NotificationsPage role="admin" />
                      </ProtectedRoute>
                    }
                  />

                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
                </Suspense>
                <AccessibilityWidget />
              </BrowserRouter>
            </AppProvider>
          </AuthProvider>
        </AccessibilityProvider>
      </I18nProvider>
    </ThemeProvider>
  );
}

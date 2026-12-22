import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { I18nProvider } from './i18n/I18nContext';
import { ThemeProvider } from './theme/ThemeContext';
import { AuthProvider } from './store/AuthContext';
import { AppProvider } from './store/AppContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import { PageTransitionLoader } from './components/PageTransitionLoader';
import { LandingPage } from './pages/LandingPage';
import { DemoEntryPage } from './pages/DemoEntryPage';
import { StudentOnboardingPage } from './pages/student/StudentOnboardingPage';
import { StudentOpportunitiesPage } from './pages/student/StudentOpportunitiesPage';
import { StudentApplicationsPage } from './pages/student/StudentApplicationsPage';
import { StudentProfilePage } from './pages/student/StudentProfilePage';
import { CompanyCandidatesPage } from './pages/company/CompanyCandidatesPage';
import { CompanyVacanciesPage } from './pages/company/CompanyVacanciesPage';
import { CompanyNewVacancyPage } from './pages/company/CompanyNewVacancyPage';
import { AdminInboxPage } from './pages/admin/AdminInboxPage';
import { AdminDirectoryPage } from './pages/admin/AdminDirectoryPage';
import { AdminAlertsPage } from './pages/admin/AdminAlertsPage';
import { AdminIndicatorsPage } from './pages/admin/AdminIndicatorsPage';
import { NotificationsPage } from './pages/shared/NotificationsPage';

export default function App() {
  return (
    <ThemeProvider>
      <I18nProvider>
        <AuthProvider>
          <AppProvider>
            <BrowserRouter>
              <PageTransitionLoader />
              <Routes>
                <Route path="/" element={<LandingPage />} />
                <Route path="/ingresar" element={<DemoEntryPage />} />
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
            </BrowserRouter>
          </AppProvider>
        </AuthProvider>
      </I18nProvider>
    </ThemeProvider>
  );
}

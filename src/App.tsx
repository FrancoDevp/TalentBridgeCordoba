import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { I18nProvider } from './i18n/I18nContext';
import { ThemeProvider } from './theme/ThemeContext';
import { AppProvider } from './store/AppContext';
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
        <AppProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/ingresar" element={<DemoEntryPage />} />
              <Route path="/onboarding" element={<StudentOnboardingPage />} />

              {/* Student Portal */}
              <Route path="/estudiante" element={<StudentOpportunitiesPage />} />
              <Route path="/estudiante/postulaciones" element={<StudentApplicationsPage />} />
              <Route path="/estudiante/avisos" element={<NotificationsPage role="student" />} />
              <Route path="/estudiante/perfil" element={<StudentProfilePage />} />

              {/* Company Portal */}
              <Route path="/empresa" element={<Navigate to="/empresa/candidatos" replace />} />
              <Route path="/empresa/candidatos" element={<CompanyCandidatesPage />} />
              <Route path="/empresa/vacantes" element={<CompanyVacanciesPage />} />
              <Route path="/empresa/vacantes/nueva" element={<CompanyNewVacancyPage />} />
              <Route path="/empresa/avisos" element={<NotificationsPage role="company" />} />

              {/* Coordinator / Admin Portal (Lisandro) */}
              <Route path="/admin" element={<AdminInboxPage />} />
              <Route path="/admin/directorio" element={<AdminDirectoryPage />} />
              <Route path="/admin/alertas" element={<AdminAlertsPage />} />
              <Route path="/admin/indicadores" element={<AdminIndicatorsPage />} />
              <Route path="/admin/avisos" element={<NotificationsPage role="admin" />} />

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </AppProvider>
      </I18nProvider>
    </ThemeProvider>
  );
}

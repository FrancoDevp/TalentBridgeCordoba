import React from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  BarChart3,
  Bell,
  Briefcase,
  FileCheck2,
  FolderSearch,
  Inbox,
  LogOut,
  PlusCircle,
  UserCircle2,
  Users,
} from 'lucide-react';
import { TalentBridgeLogo } from './TalentBridgeLogo';
import { GlobalControls } from './GlobalControls';
import { DemoSwitcher } from './DemoSwitcher';
import { useApp } from '../store/AppContext';
import { useI18n } from '../i18n/I18nContext';
import type { UserRole } from '../types/domain';

interface NavItem {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number;
  end?: boolean;
}

export function PortalLayout({
  role,
  children,
}: {
  role: UserRole;
  children: React.ReactNode;
}) {
  const { state, activeStudent, activeCompany } = useApp();
  const { t } = useI18n();
  const navigate = useNavigate();

  const unreadCount = state.notifications.filter(
    (n) =>
      n.targetRole === role &&
      !n.isRead &&
      (role === 'admin' ||
        !n.targetEntityId ||
        (role === 'student' && n.targetEntityId === activeStudent.id) ||
        (role === 'company' && n.targetEntityId === activeCompany.id))
  ).length;

  const isV1 = state.workflowConfig.requireCoordinatorValidation;

  const navItems: NavItem[] =
    role === 'student'
      ? [
          { to: '/estudiante', label: t.studentNav.opportunities, icon: Briefcase, end: true },
          { to: '/estudiante/postulaciones', label: t.studentNav.applications, icon: FileCheck2 },
          { to: '/estudiante/avisos', label: t.studentNav.notifications, icon: Bell, badge: unreadCount },
          { to: '/estudiante/perfil', label: t.studentNav.profile, icon: UserCircle2 },
        ]
      : role === 'company'
      ? [
          { to: '/empresa/candidatos', label: t.companyNav.candidates, icon: Users },
          { to: '/empresa/vacantes', label: t.companyNav.vacancies, icon: Briefcase },
          { to: '/empresa/vacantes/nueva', label: t.companyNav.newVacancy, icon: PlusCircle },
          { to: '/empresa/avisos', label: t.companyNav.notifications, icon: Bell, badge: unreadCount },
        ]
      : [
          { to: '/admin', label: t.adminNav.inbox, icon: Inbox, end: true },
          { to: '/admin/directorio', label: t.adminNav.directory, icon: FolderSearch },
          { to: '/admin/alertas', label: t.adminNav.alerts, icon: AlertTriangle },
          { to: '/admin/indicadores', label: t.adminNav.indicators, icon: BarChart3 },
          { to: '/admin/avisos', label: t.adminNav.notifications, icon: Bell, badge: unreadCount },
        ];

  const actorLabel =
    role === 'student'
      ? `${activeStudent.firstName} ${activeStudent.lastName}`
      : role === 'company'
      ? activeCompany.name
      : t.roles.admin;

  const actorSub =
    role === 'student'
      ? activeStudent.career
      : role === 'company'
      ? activeCompany.contactName
      : isV1
      ? t.nav.workflowV1
      : t.nav.workflowV2;

  return (
    <div className="min-h-screen bg-bg text-text flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-border bg-surface">
        <div className="flex h-16 items-center px-5 border-b border-border">
          <Link to="/" className="focus:outline-none">
            <TalentBridgeLogo />
          </Link>
        </div>

        {/* Role & workflow indicator */}
        <div className="mx-4 mt-4 rounded-xl border border-gold-border bg-gold-soft px-3.5 py-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-gold">
              {t.roles[role]}
            </span>
            <span className="rounded bg-surface px-1.5 py-0.5 text-[10px] font-semibold text-text border border-border">
              {isV1 ? 'V1' : 'V2'}
            </span>
          </div>
          <p className="mt-1 text-xs font-semibold text-text truncate">{actorLabel}</p>
          <p className="text-[11px] text-text-muted truncate">{actorSub}</p>
        </div>

        <nav className="mt-4 flex-1 space-y-1 px-3">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-navy text-navy-fg shadow-xs'
                      : 'text-text-muted hover:bg-surface-subtle hover:text-text'
                  }`
                }
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </span>
                {item.badge !== undefined && item.badge > 0 && (
                  <span className="rounded-full bg-gold px-1.5 py-0.5 text-[10px] font-bold text-white">
                    {item.badge}
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>

        <div className="border-t border-border p-4 space-y-3">
          <GlobalControls />
          <button
            type="button"
            onClick={() => navigate('/')}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-border px-3 py-2 text-xs font-medium text-text-muted hover:border-danger/40 hover:bg-danger-soft hover:text-danger transition-colors cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            {t.nav.logout}
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-h-screen">
        {/* Mobile Top Bar (includes accessible logout + theme + language) */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border bg-surface/95 px-4 backdrop-blur lg:hidden">
          <Link to="/" className="flex items-center gap-2">
            <TalentBridgeLogo compact />
            <span className="font-academic text-base font-bold text-text">{t.brand.name}</span>
          </Link>
          <div className="flex items-center gap-2">
            <GlobalControls />
            <button
              type="button"
              onClick={() => navigate('/')}
              aria-label={t.nav.logout}
              title={t.nav.logout}
              className="rounded-lg border border-border p-1.5 text-text-muted hover:text-danger hover:bg-danger-soft cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </header>

        <main className="flex-1 mx-auto w-full max-w-[1520px] px-5 py-6 pb-24 sm:px-8 lg:px-10 lg:py-8 lg:pb-12">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="fixed bottom-0 inset-x-0 z-30 flex items-center justify-around border-t border-border bg-surface px-2 py-1.5 lg:hidden">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `relative flex flex-col items-center gap-0.5 rounded-lg px-2.5 py-1 text-[10px] font-medium ${
                  isActive ? 'text-gold font-semibold' : 'text-text-muted'
                }`
              }
            >
              <Icon className="h-4 w-4" />
              <span className="truncate max-w-[78px]">{item.label.split(' ')[0]}</span>
              {item.badge !== undefined && item.badge > 0 && (
                <span className="absolute top-0.5 right-1.5 h-4 min-w-4 rounded-full bg-gold px-1 text-center text-[9px] font-bold leading-4 text-white">
                  {item.badge}
                </span>
              )}
            </NavLink>
          );
        })}
      </nav>

      <DemoSwitcher />
    </div>
  );
}

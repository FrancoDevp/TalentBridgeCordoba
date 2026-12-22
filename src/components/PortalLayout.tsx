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
import { useAuth } from '../store/AuthContext';
import { useI18n } from '../i18n/I18nContext';
import type { UserRole } from '../types/domain';

interface NavItem {
  to: string;
  label: string;
  mobileLabel?: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number;
  end?: boolean;
}

function cleanMobileLabel(label: string): string {
  const withoutPossessive = label.replace(/^(Mis|Mi|My|Minhas|Meu)\s+/i, '');
  return withoutPossessive.charAt(0).toUpperCase() + withoutPossessive.slice(1);
}

export function PortalLayout({
  role,
  children,
}: {
  role: UserRole;
  children: React.ReactNode;
}) {
  const { state, activeStudent, activeCompany } = useApp();
  const { authEnabled, signOut } = useAuth();
  const { t } = useI18n();
  const navigate = useNavigate();

  const handleLogout = async () => {
    if (authEnabled) {
      await signOut();
      navigate('/ingresar', { replace: true });
    } else {
      navigate('/');
    }
  };

  const unreadCount = state.notifications.filter(
    (n) =>
      n.targetRole === role &&
      !n.isRead &&
      (role === 'admin' ||
        !n.targetEntityId ||
        (role === 'student' && n.targetEntityId === activeStudent.id) ||
        (role === 'company' && n.targetEntityId === activeCompany.id))
  ).length;

  const navItems: NavItem[] =
    role === 'student'
      ? [
          {
            to: '/estudiante',
            label: t.studentNav.opportunities,
            mobileLabel: t.studentNav.opportunities,
            icon: Briefcase,
            end: true,
          },
          {
            to: '/estudiante/postulaciones',
            label: t.studentNav.applications,
            mobileLabel: cleanMobileLabel(t.studentNav.applications),
            icon: FileCheck2,
          },
          {
            to: '/estudiante/avisos',
            label: t.studentNav.notifications,
            mobileLabel: t.studentNav.notifications,
            icon: Bell,
            badge: unreadCount,
          },
          {
            to: '/estudiante/perfil',
            label: t.studentNav.profile,
            mobileLabel: cleanMobileLabel(t.studentNav.profile),
            icon: UserCircle2,
          },
        ]
      : role === 'company'
      ? [
          {
            to: '/empresa/candidatos',
            label: t.companyNav.candidates,
            mobileLabel: t.companyNav.candidates,
            icon: Users,
          },
          {
            to: '/empresa/vacantes',
            label: t.companyNav.vacancies,
            mobileLabel: t.companyNav.vacancies,
            icon: Briefcase,
          },
          {
            to: '/empresa/vacantes/nueva',
            label: t.companyNav.newVacancy,
            mobileLabel: t.companyNav.newVacancy,
            icon: PlusCircle,
          },
          {
            to: '/empresa/avisos',
            label: t.companyNav.notifications,
            mobileLabel: t.companyNav.notifications,
            icon: Bell,
            badge: unreadCount,
          },
        ]
      : [
          {
            to: '/admin',
            label: t.adminNav.inbox,
            mobileLabel: t.adminNav.inbox.split(' ')[0],
            icon: Inbox,
            end: true,
          },
          {
            to: '/admin/directorio',
            label: t.adminNav.directory,
            mobileLabel: t.adminNav.directory,
            icon: FolderSearch,
          },
          {
            to: '/admin/alertas',
            label: t.adminNav.alerts,
            mobileLabel: t.adminNav.alerts,
            icon: AlertTriangle,
          },
          {
            to: '/admin/indicadores',
            label: t.adminNav.indicators,
            mobileLabel: t.adminNav.indicators,
            icon: BarChart3,
          },
          {
            to: '/admin/avisos',
            label: t.adminNav.notifications,
            mobileLabel: t.adminNav.notifications,
            icon: Bell,
            badge: unreadCount,
          },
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
      : 'Study Córdoba';

  return (
    <div className="min-h-screen bg-bg text-text flex flex-col lg:flex-row">
      {/* Desktop Sidebar — Clean academic masthead + hairline separation */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-border bg-surface">
        <div className="flex h-18 items-center px-4 border-b border-border overflow-hidden">
          <Link to="/" className="min-w-0 max-w-full focus:outline-none">
            <TalentBridgeLogo sidebar />
          </Link>
        </div>

        {/* Clean typographic actor context (no nested box-in-box) */}
        <div className="border-b border-border px-5 py-4">
          <span className="text-xs font-medium text-gold">{t.roles[role]}</span>
          <p className="mt-1 text-sm font-medium text-text truncate">{actorLabel}</p>
          <p className="mt-0.5 text-xs text-text-muted truncate">{actorSub}</p>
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
                  `flex items-center justify-between rounded-lg px-3 py-2.5 text-sm transition-colors duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    isActive
                      ? 'bg-navy text-navy-fg font-medium'
                      : 'text-text-muted font-normal hover:bg-surface-subtle hover:text-text'
                  }`
                }
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </span>
                {item.badge !== undefined && item.badge > 0 && (
                  <span className="tabular-nums-clean rounded-full bg-gold px-1.5 py-0.5 text-[11px] font-semibold leading-none text-white">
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
            onClick={() => void handleLogout()}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-border px-3 py-2 text-xs font-medium text-text-muted hover:border-danger/40 hover:bg-danger-soft hover:text-danger transition-colors duration-200 cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            {t.nav.logout}
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-h-screen">
        {/* Mobile Top Bar (includes accessible logout + theme + language) */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-1.5 border-b border-border bg-surface/95 px-3 sm:px-4 backdrop-blur-md lg:hidden">
          <Link to="/" className="flex items-center min-w-0">
            <TalentBridgeLogo />
          </Link>
          <div className="flex items-center gap-1.5 shrink-0">
            <GlobalControls />
            <button
              type="button"
              onClick={() => void handleLogout()}
              aria-label={t.nav.logout}
              title={t.nav.logout}
              className="rounded-lg border border-border p-1.5 text-text-muted hover:text-danger hover:bg-danger-soft transition-colors duration-200 cursor-pointer shrink-0"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </header>

        <main className="flex-1 mx-auto w-full max-w-[1520px] px-3.5 py-6 pb-24 sm:px-8 lg:px-12 lg:py-10 lg:pb-14">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="fixed bottom-0 inset-x-0 z-30 flex items-center justify-around border-t border-border bg-surface px-1 py-1.5 lg:hidden">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `relative flex min-w-0 flex-1 flex-col items-center gap-0.5 rounded-lg px-1 py-1 text-[10px] min-[375px]:text-[11px] font-medium transition-colors duration-200 ${
                  isActive ? 'text-gold' : 'text-text-muted'
                }`
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="max-w-full truncate text-center leading-tight">
                {item.mobileLabel ?? item.label}
              </span>
              {item.badge !== undefined && item.badge > 0 && (
                <span className="tabular-nums-clean absolute top-0.5 right-1.5 h-4 min-w-4 rounded-full bg-gold px-1 text-center text-[10px] font-semibold leading-4 text-white">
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

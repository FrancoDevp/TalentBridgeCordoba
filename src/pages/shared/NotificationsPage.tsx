import { useNavigate } from 'react-router-dom';
import { ArrowRight, Bell, CheckCheck } from 'lucide-react';
import { PortalLayout } from '../../components/PortalLayout';
import { useApp } from '../../store/AppContext';
import { useI18n } from '../../i18n/I18nContext';
import type { UserRole } from '../../types/domain';

export function NotificationsPage({ role }: { role: UserRole }) {
  const { state, activeStudent, activeCompany, markNotificationRead, markAllNotificationsRead } =
    useApp();
  const { t } = useI18n();
  const navigate = useNavigate();

  const items = state.notifications.filter(
    (n) =>
      n.targetRole === role &&
      (role === 'admin' ||
        !n.targetEntityId ||
        (role === 'student' && n.targetEntityId === activeStudent.id) ||
        (role === 'company' && n.targetEntityId === activeCompany.id))
  );

  return (
    <PortalLayout role={role}>
      <div className="space-y-6 max-w-4xl">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-academic text-2xl font-bold text-text sm:text-3xl">
              {t.studentNav.notifications}
            </h1>
          </div>
          {items.some((n) => !n.isRead) && (
            <button
              type="button"
              onClick={() => markAllNotificationsRead(role)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3.5 py-2 text-xs font-semibold text-text hover:border-gold cursor-pointer"
            >
              <CheckCheck className="h-3.5 w-3.5 text-gold" />
              {t.common.markAllRead}
            </button>
          )}
        </div>

        {items.length === 0 ? (
          <div className="rounded-xl border border-border bg-surface p-8 text-center text-sm text-text-muted">
            {t.common.noItems}
          </div>
        ) : (
          <div className="space-y-3">
            {items.map((n) => (
              <div
                key={n.id}
                className={`rounded-xl border p-4 flex flex-wrap items-center justify-between gap-4 transition-colors ${
                  n.isRead
                    ? 'border-border bg-surface'
                    : 'border-gold-border bg-gold-soft/60'
                }`}
              >
                <div className="flex items-start gap-3 min-w-0 flex-1">
                  <div
                    className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                      n.isRead
                        ? 'bg-surface-subtle text-text-muted'
                        : 'bg-gold-soft border border-gold-border text-gold'
                    }`}
                  >
                    <Bell className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-text">{n.title}</p>
                    <p className="mt-0.5 text-xs text-text-muted">{n.body}</p>
                    <p className="mt-1 text-[11px] text-text-muted">
                      {new Date(n.createdAt).toLocaleString()}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    markNotificationRead(n.id);
                    navigate(n.deepLink);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-navy hover:border-gold cursor-pointer shrink-0"
                >
                  <span>{t.common.view}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </PortalLayout>
  );
}

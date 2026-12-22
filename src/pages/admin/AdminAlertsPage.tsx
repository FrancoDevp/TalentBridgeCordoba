import { useSearchParams } from 'react-router-dom';
import { AlertTriangle, Calendar, CheckCircle2, ShieldAlert, Users } from 'lucide-react';
import { PortalLayout } from '../../components/PortalLayout';
import { StatusBadge } from '../../components/Badges';
import { useApp } from '../../store/AppContext';
import { useI18n } from '../../i18n/I18nContext';
import { calculateMatch } from '../../lib/matching';

export function AdminAlertsPage() {
  const { state, currentNow, resolveStudentDeletion, confirmPlacement } = useApp();
  const { t } = useI18n();
  const [params, setParams] = useSearchParams();

  const tab = (params.get('tab') as 'sla' | 'supply' | 'interviews' | 'privacy') || 'sla';

  const overdueApps = state.applications.filter(
    (a) =>
      a.status !== 'vinculada' &&
      a.status !== 'feedback_enviado' &&
      new Date(a.slaDueAt).getTime() < currentNow.getTime()
  );

  const lowSupplyVacancies = state.vacancies.filter((v) => {
    if (v.status !== 'active') return false;
    const compat = state.students.filter((s) => calculateMatch(s, v).score >= 65).length;
    return compat < 2;
  });

  const pendingInterviews = state.applications.filter(
    (a) => a.status === 'entrevista_agendada' || a.status === 'interes_empresa'
  );

  const privacyRequests = state.students.filter((s) => Boolean(s.deletionRequestedAt));

  return (
    <PortalLayout role="admin">
      <div className="space-y-6">
        <div>
          <h1 className="font-academic text-2xl font-bold text-text sm:text-3xl">
            {t.admin.alertsTitle}
          </h1>
          <p className="mt-1 text-sm text-text-muted">{t.admin.alertsSubtitle}</p>
        </div>

        {/* Category Tabs (replaces 37-card wall!) */}
        <div className="flex flex-wrap gap-2 border-b border-border pb-3">
          {(
            [
              { key: 'sla', label: `${t.admin.alertTabSla} (${overdueApps.length})`, icon: AlertTriangle },
              {
                key: 'supply',
                label: `${t.admin.alertTabNoCandidates} (${lowSupplyVacancies.length})`,
                icon: Users,
              },
              {
                key: 'interviews',
                label: `${t.admin.alertTabInterviews} (${pendingInterviews.length})`,
                icon: Calendar,
              },
              {
                key: 'privacy',
                label: `${t.admin.alertTabPrivacy} (${privacyRequests.length})`,
                icon: ShieldAlert,
              },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setParams({ tab: item.key })}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold cursor-pointer ${
                  tab === item.key
                    ? 'bg-navy text-navy-fg'
                    : 'border border-border bg-surface text-text-muted hover:text-text'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>

        {/* Tab content */}
        {tab === 'sla' && (
          <div className="space-y-3">
            {overdueApps.length === 0 ? (
              <div className="rounded-xl border border-border bg-surface p-8 text-center text-sm text-text-muted">
                No hay procesos con SLA vencido hoy. (Podés simular +5 días desde el panel Demo).
              </div>
            ) : (
              overdueApps.map((app) => {
                const stu = state.students.find((s) => s.id === app.studentId);
                const vac = state.vacancies.find((v) => v.id === app.vacancyId);
                const comp = state.companies.find((c) => c.id === vac?.companyId);
                return (
                  <div
                    key={app.id}
                    className="rounded-xl border border-danger/30 bg-surface p-4 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div>
                      <p className="text-sm font-semibold text-text">
                        {stu?.firstName} {stu?.lastName} → {vac?.title}
                      </p>
                      <p className="text-xs text-text-muted">
                        {comp?.name} · Venció el {new Date(app.slaDueAt).toLocaleDateString()}
                      </p>
                    </div>
                    <StatusBadge status={app.status} />
                  </div>
                );
              })
            )}
          </div>
        )}

        {tab === 'supply' && (
          <div className="space-y-3">
            {lowSupplyVacancies.length === 0 ? (
              <div className="rounded-xl border border-border bg-surface p-8 text-center text-sm text-text-muted">
                Todas las vacantes activas tienen al menos 2 candidatos compatibles.
              </div>
            ) : (
              lowSupplyVacancies.map((v) => {
                const comp = state.companies.find((c) => c.id === v.companyId);
                return (
                  <div
                    key={v.id}
                    className="rounded-xl border border-warn/30 bg-surface p-4 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div>
                      <p className="text-sm font-semibold text-text">{v.title}</p>
                      <p className="text-xs text-text-muted">
                        {comp?.name} · Cupos: {v.slotsTotal} · Skills clave:{' '}
                        {v.requiredSkills.map((s) => s.displayName).join(', ')}
                      </p>
                    </div>
                    <span className="rounded-full bg-warn-soft px-3 py-1 text-xs font-semibold text-warn">
                      Revisar niveles 1–10
                    </span>
                  </div>
                );
              })
            )}
          </div>
        )}

        {tab === 'interviews' && (
          <div className="space-y-3">
            {pendingInterviews.length === 0 ? (
              <div className="rounded-xl border border-border bg-surface p-8 text-center text-sm text-text-muted">
                {t.common.noItems}
              </div>
            ) : (
              pendingInterviews.map((app) => {
                const stu = state.students.find((s) => s.id === app.studentId);
                const vac = state.vacancies.find((v) => v.id === app.vacancyId);
                const comp = state.companies.find((c) => c.id === vac?.companyId);
                return (
                  <div
                    key={app.id}
                    className="rounded-xl border border-border bg-surface p-4 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div>
                      <p className="text-sm font-semibold text-text">
                        {stu?.firstName} {stu?.lastName} · {comp?.name}
                      </p>
                      <p className="text-xs text-text-muted">
                        {vac?.title}{' '}
                        {app.interviewAt && `· ${new Date(app.interviewAt).toLocaleString()}`}
                        {app.rriNotified && ' · RRI notificada'}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge status={app.status} />
                      {app.status === 'entrevista_agendada' && (
                        <button
                          type="button"
                          onClick={() => confirmPlacement(app.id)}
                          className="inline-flex items-center gap-1 rounded-lg bg-success px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Vincular
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {tab === 'privacy' && (
          <div className="space-y-3">
            {privacyRequests.length === 0 ? (
              <div className="rounded-xl border border-border bg-surface p-8 text-center text-sm text-text-muted">
                No hay solicitudes pendientes de privacidad (Ley 25.326).
              </div>
            ) : (
              privacyRequests.map((s) => (
                <div
                  key={s.id}
                  className="rounded-xl border border-gold-border bg-surface p-4 flex flex-wrap items-center justify-between gap-3"
                >
                  <div>
                    <p className="text-sm font-semibold text-text">
                      {s.firstName} {s.lastName} ({s.email})
                    </p>
                    <p className="text-xs text-text-muted">
                      Solicitud registrada el{' '}
                      {s.deletionRequestedAt
                        ? new Date(s.deletionRequestedAt).toLocaleString()
                        : ''}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => resolveStudentDeletion(s.id)}
                    className="rounded-lg bg-navy px-4 py-2 text-xs font-semibold text-navy-fg hover:bg-navy-hover cursor-pointer"
                  >
                    {t.admin.resolvePrivacy}
                  </button>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </PortalLayout>
  );
}

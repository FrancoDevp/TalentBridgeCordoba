import { Link } from 'react-router-dom';
import { ArrowRight, Pause, Play, PlusCircle, XCircle } from 'lucide-react';
import { PortalLayout } from '../../components/PortalLayout';
import { useApp } from '../../store/AppContext';
import { useI18n } from '../../i18n/I18nContext';
import { calculateMatch } from '../../lib/matching';

export function CompanyVacanciesPage() {
  const { state, activeCompany, clusters, currentNow, updateVacancyStatus } = useApp();
  const { t } = useI18n();

  const vacancies = state.vacancies.filter((v) => v.companyId === activeCompany.id);

  return (
    <PortalLayout role="company">
      <div className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="font-academic text-2xl font-bold text-text sm:text-3xl">
              {t.company.vacanciesTitle}
            </h1>
            <p className="mt-1 text-sm text-text-muted">{t.company.vacanciesSubtitle}</p>
          </div>
          <Link
            to="/empresa/vacantes/nueva"
            className="inline-flex items-center gap-1.5 rounded-lg bg-navy px-4 py-2.5 text-xs font-semibold text-navy-fg hover:bg-navy-hover"
          >
            <PlusCircle className="h-4 w-4 text-gold" />
            {t.companyNav.newVacancy}
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {vacancies.map((vac) => {
            const cluster = clusters.find((c) => c.id === vac.clusterId);
            const apps = state.applications.filter(
              (a) =>
                a.vacancyId === vac.id &&
                a.status !== 'en_validacion' &&
                a.status !== 'ajuste_solicitado'
            );
            const pendingReply = apps.filter((a) => a.status === 'enviada_empresa').length;
            const compatibleCount = state.students.filter(
              (s) => calculateMatch(s, vac).score >= 65
            ).length;
            const daysLeft = Math.ceil(
              (new Date(vac.deadlineAt).getTime() - currentNow.getTime()) / (1000 * 60 * 60 * 24)
            );

            return (
              <div
                key={vac.id}
                className="rounded-xl border border-border bg-surface p-5 shadow-xs flex flex-col justify-between space-y-5"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-[11px] font-semibold text-gold">{cluster?.name}</p>
                      <h2 className="mt-0.5 font-academic text-lg font-bold text-text">
                        {vac.title}
                      </h2>
                      <p className="text-xs text-text-muted">
                        {t.programs[vac.programType]} · {t.modalities[vac.modality]} ·{' '}
                        {vac.hoursPerWeek} h/sem
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                        vac.status === 'active'
                          ? 'border-success/25 bg-success-soft text-success'
                          : vac.status === 'paused'
                          ? 'border-warn/25 bg-warn-soft text-warn'
                          : 'border-border bg-surface-subtle text-text-muted'
                      }`}
                    >
                      {vac.status === 'active'
                        ? 'Activa'
                        : vac.status === 'paused'
                        ? 'Pausada'
                        : 'Cerrada'}
                    </span>
                  </div>

                  {/* Clean responsive 3-stat grid (fixes Vercel desktop clipping bug!) */}
                  <div className="grid grid-cols-3 gap-2.5">
                    <div className="rounded-lg border border-border bg-surface-subtle p-3 text-center">
                      <p className="font-academic text-xl font-bold text-text">{compatibleCount}</p>
                      <p className="text-[11px] text-text-muted leading-tight mt-0.5">
                        {t.company.compatibleLabel}
                      </p>
                    </div>
                    <div className="rounded-lg border border-border bg-surface-subtle p-3 text-center">
                      <p className="font-academic text-xl font-bold text-text">{apps.length}</p>
                      <p className="text-[11px] text-text-muted leading-tight mt-0.5">
                        {t.company.inProcessLabel}
                      </p>
                    </div>
                    <div className="rounded-lg border border-gold-border bg-gold-soft p-3 text-center">
                      <p className="font-academic text-xl font-bold text-gold">{pendingReply}</p>
                      <p className="text-[11px] text-text leading-tight mt-0.5">
                        {t.company.pendingRespLabel}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-text-muted">
                    <span>
                      {t.company.slotsLabel}:{' '}
                      <strong className="text-text">
                        {vac.slotsFilled} / {vac.slotsTotal}
                      </strong>
                    </span>
                    <span className={daysLeft < 0 ? 'font-semibold text-danger' : ''}>
                      {daysLeft < 0 ? t.common.overdue : `${daysLeft} ${t.common.daysLeft}`}
                    </span>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3.5">
                  <div className="flex items-center gap-1.5">
                    {vac.status === 'active' ? (
                      <button
                        type="button"
                        onClick={() => updateVacancyStatus(vac.id, 'paused')}
                        className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1.5 text-xs font-medium text-text-muted hover:border-gold hover:text-text cursor-pointer"
                      >
                        <Pause className="h-3.5 w-3.5" />
                        {t.company.pause}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => updateVacancyStatus(vac.id, 'active')}
                        className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1.5 text-xs font-medium text-text-muted hover:border-gold hover:text-text cursor-pointer"
                      >
                        <Play className="h-3.5 w-3.5" />
                        {t.company.activate}
                      </button>
                    )}
                    {vac.status !== 'closed' && (
                      <button
                        type="button"
                        onClick={() => updateVacancyStatus(vac.id, 'closed')}
                        className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1.5 text-xs font-medium text-text-muted hover:border-danger hover:text-danger cursor-pointer"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        {t.company.close}
                      </button>
                    )}
                  </div>

                  <Link
                    to={`/empresa/candidatos?vacancy=${vac.id}`}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-navy px-3.5 py-1.5 text-xs font-semibold text-navy-fg hover:bg-navy-hover"
                  >
                    <span>{t.company.viewCandidates}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </PortalLayout>
  );
}

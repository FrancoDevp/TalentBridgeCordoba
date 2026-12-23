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
      <div className="space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-6">
          <div className="space-y-1">
            <h1 className="font-academic text-2xl font-medium tracking-tight text-text sm:text-3xl">
              {t.company.vacanciesTitle}
            </h1>
            <p className="text-sm text-text-muted">{t.company.vacanciesSubtitle}</p>
          </div>
          <Link
            to="/empresa/vacantes/nueva"
            className="inline-flex items-center gap-1.5 rounded-lg bg-navy px-4 py-2.5 text-xs font-medium text-navy-fg hover:bg-navy-hover transition-colors duration-200"
          >
            <PlusCircle className="h-4 w-4" />
            {t.companyNav.newVacancy}
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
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
              <article
                key={vac.id}
                className="rounded-xl border border-border bg-surface p-6 flex flex-col justify-between space-y-6 hover:border-gold-border transition-colors duration-200"
              >
                <div className="space-y-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-gold truncate">{cluster?.name}</p>
                      <h2 className="mt-1 font-academic text-lg font-medium text-text">
                        {vac.title}
                      </h2>
                      <p className="mt-0.5 text-xs text-text-muted">
                        {t.programs[vac.programType]} · {t.modalities[vac.modality]} ·{' '}
                        {vac.hoursPerWeek} h/sem
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-md border px-2.5 py-0.5 text-xs font-medium ${
                        vac.status === 'active'
                          ? 'border-success/20 bg-success-soft text-success'
                          : vac.status === 'paused'
                          ? 'border-warn/20 bg-warn-soft text-warn'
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

                  {/* Clean hairline-divided metric strip (no nested mini-boxes) */}
                  <div className="grid grid-cols-3 divide-x divide-border border-y border-border py-3.5">
                    <div className="pr-3">
                      <p className="font-academic tabular-nums-clean text-2xl font-medium text-text">
                        {compatibleCount}
                      </p>
                      <p className="text-xs text-text-muted mt-0.5">{t.company.compatibleLabel}</p>
                    </div>
                    <div className="px-2.5 sm:px-4">
                      <p className="font-academic tabular-nums-clean text-2xl font-medium text-text">
                        {apps.length}
                      </p>
                      <p className="text-xs text-text-muted mt-0.5">{t.company.inProcessLabel}</p>
                    </div>
                    <div className="pl-2.5 sm:pl-4">
                      <p className="font-academic tabular-nums-clean text-2xl font-medium text-gold">
                        {pendingReply}
                      </p>
                      <p className="text-xs text-text-muted mt-0.5">{t.company.pendingRespLabel}</p>
                    </div>
                  </div>

                  <div className="tabular-nums-clean flex flex-wrap items-center justify-between gap-2 text-xs text-text-muted">
                    <span>
                      {t.company.slotsLabel}:{' '}
                      <strong className="font-medium text-text">
                        {vac.slotsFilled} / {vac.slotsTotal}
                      </strong>
                    </span>
                    <span className={daysLeft < 0 ? 'font-medium text-danger' : ''}>
                      {daysLeft < 0 ? t.common.overdue : `${daysLeft} ${t.common.daysLeft}`}
                    </span>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
                  <div className="flex items-center gap-3 text-xs">
                    {vac.status === 'active' ? (
                      <button
                        type="button"
                        onClick={() => updateVacancyStatus(vac.id, 'paused')}
                        className="inline-flex items-center gap-1 font-medium text-text-muted hover:text-text transition-colors duration-200 cursor-pointer"
                      >
                        <Pause className="h-3.5 w-3.5" />
                        {t.company.pause}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => updateVacancyStatus(vac.id, 'active')}
                        className="inline-flex items-center gap-1 font-medium text-text-muted hover:text-text transition-colors duration-200 cursor-pointer"
                      >
                        <Play className="h-3.5 w-3.5" />
                        {t.company.activate}
                      </button>
                    )}
                    {vac.status !== 'closed' && (
                      <button
                        type="button"
                        onClick={() => updateVacancyStatus(vac.id, 'closed')}
                        className="inline-flex items-center gap-1 font-medium text-text-muted hover:text-danger transition-colors duration-200 cursor-pointer"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        {t.company.close}
                      </button>
                    )}
                  </div>

                  <Link
                    to={`/empresa/candidatos?vacancy=${vac.id}`}
                    className="group inline-flex items-center gap-1.5 rounded-lg bg-navy px-4 py-2 text-xs font-medium text-navy-fg hover:bg-navy-hover transition-colors duration-200"
                  >
                    <span>{t.company.viewCandidates}</span>
                    <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </PortalLayout>
  );
}

import { useSearchParams } from 'react-router-dom';
import { Building2, Calendar, Check, ExternalLink, Mail, MessageSquareText } from 'lucide-react';
import { PortalLayout } from '../../components/PortalLayout';
import { MatchBadge, StatusBadge } from '../../components/Badges';
import { useApp } from '../../store/AppContext';
import { useI18n } from '../../i18n/I18nContext';
import { calculateMatch } from '../../lib/matching';
import { buildCancelMatchMailto } from '../../lib/cancelMailto';
import { sanitizeSafeUrl } from '../../lib/security';
import type { ApplicationStatus } from '../../types/domain';

function getFlowStepIndex(status: ApplicationStatus): number {
  // 1 = Postulación enviada, 2 = Validación Lisandro, 3 = Veredicto Empresa, 4 = Devolución / Entrevista
  switch (status) {
    case 'en_validacion':
    case 'ajuste_solicitado':
    case 'rechazada_coord':
      return 2;
    case 'enviada_empresa':
    case 'micro_prueba_solicitada':
      return 3;
    case 'interes_empresa':
    case 'descartada_empresa':
    case 'entrevista_agendada':
    case 'vinculada':
    case 'feedback_enviado':
      return 4;
    default:
      return 1;
  }
}

export function StudentApplicationsPage() {
  const { state, activeStudent } = useApp();
  const { t, locale } = useI18n();
  const [params] = useSearchParams();
  const highlightedAppId = params.get('app');

  const myApps = state.applications.filter((a) => a.studentId === activeStudent.id);

  const flowSteps =
    locale === 'en'
      ? [
          'Applied',
          'Validated by Coordination',
          'Company verdict',
          'Feedback / Interview',
        ]
      : locale === 'pt'
      ? [
          'Candidatura',
          'Validação Coordenação',
          'Veredito da empresa',
          'Retorno / Entrevista',
        ]
      : [
          'Postulación',
          'Validación Lisandro',
          'Veredicto empresa',
          'Devolución / Entrevista',
        ];

  return (
    <PortalLayout role="student">
      <div className="space-y-8 max-w-5xl">
        <div className="border-b border-border pb-6 space-y-1">
          <h1 className="font-academic text-2xl font-medium tracking-tight text-text sm:text-3xl">
            {t.student.appsTitle}
          </h1>
          <p className="text-sm text-text-muted max-w-[64ch]">{t.student.appsSubtitle}</p>
        </div>

        {myApps.length === 0 ? (
          <p className="py-12 text-center text-sm text-text-muted">{t.common.noItems}</p>
        ) : (
          <div className="space-y-6">
            {myApps.map((app) => {
              const vacancy = state.vacancies.find((v) => v.id === app.vacancyId);
              const company = state.companies.find((c) => c.id === vacancy?.companyId);
              const match = vacancy ? calculateMatch(activeStudent, vacancy) : null;
              const isHighlighted = highlightedAppId === app.id;
              const currentStep = getFlowStepIndex(app.status);
              const isClosed =
                app.status === 'vinculada' ||
                app.status === 'feedback_enviado' ||
                app.status === 'entrevista_agendada';

              const visibleFeedback =
                app.coordinatorFeedbackText ||
                (!state.workflowConfig.requireCoordinatorValidation
                  ? app.companyFeedbackText
                  : undefined);

              return (
                <article
                  key={app.id}
                  className={`rounded-2xl border bg-surface p-6 sm:p-7 shadow-xs space-y-6 transition-colors duration-200 ${
                    isHighlighted
                      ? 'border-gold ring-2 ring-gold/20'
                      : 'border-border hover:border-gold-border'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="space-y-1.5">
                      <h2 className="font-academic text-xl font-medium text-text">
                        {vacancy?.title ?? 'Vacante'}
                      </h2>
                      <p className="flex flex-wrap items-center gap-2 text-xs text-text-muted">
                        <Building2 className="h-3.5 w-3.5 text-gold" />
                        <span className="font-medium text-text">{company?.name}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums-clean">
                          {new Date(app.createdAt).toLocaleDateString()}
                        </span>
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {match && <MatchBadge score={match.score} label={match.label} />}
                      <StatusBadge status={app.status} />
                    </div>
                  </div>

                  {/* Clean 4-step workflow tracker clarifying Lisandro's validation role */}
                  <div className="grid grid-cols-2 gap-4 pt-1 sm:grid-cols-4">
                    {flowSteps.map((stepLabel, index) => {
                      const stepNum = index + 1;
                      const done = stepNum < currentStep || (stepNum === 4 && isClosed);
                      const active = stepNum === currentStep && !done;
                      return (
                        <div key={stepLabel} className="space-y-2">
                          <div
                            className={`h-1.5 w-full rounded-full ${
                              done ? 'bg-success' : active ? 'bg-gold' : 'bg-border'
                            }`}
                          />
                          <p
                            className={`flex items-center gap-1 text-xs ${
                              done
                                ? 'text-success font-medium'
                                : active
                                ? 'text-text font-medium'
                                : 'text-text-muted'
                            }`}
                          >
                            {done && <Check className="h-3 w-3 shrink-0" />}
                            <span className="truncate">{stepLabel}</span>
                          </p>
                        </div>
                      );
                    })}
                  </div>

                  {/* Scheduled interview strip */}
                  {app.interviewAt && (
                    <div className="border-l-2 border-success pl-4 py-1 flex flex-wrap items-center justify-between gap-3">
                      <div className="space-y-0.5">
                        <p className="text-xs font-medium text-success flex items-center gap-1.5">
                          <Calendar className="h-3.5 w-3.5" />
                          {t.student.interviewScheduled}
                        </p>
                        <p className="tabular-nums-clean text-sm text-text">
                          {new Date(app.interviewAt).toLocaleString()}
                        </p>
                      </div>
                      {sanitizeSafeUrl(app.interviewLink) && (
                        <a
                          href={sanitizeSafeUrl(app.interviewLink)!}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-lg bg-navy px-4 py-2 text-xs font-medium text-navy-fg hover:bg-navy-hover transition-colors duration-200"
                        >
                          <span>Abrir reunión</span>
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      )}
                    </div>
                  )}

                  {/* Feedback received */}
                  {visibleFeedback && (
                    <div className="border-l-2 border-gold pl-4 py-1 space-y-1.5">
                      <p className="text-xs font-medium text-gold flex items-center gap-1.5">
                        <MessageSquareText className="h-3.5 w-3.5" />
                        {t.student.feedbackTitle}
                      </p>
                      {app.feedbackReasons.length > 0 && (
                        <p className="text-xs font-medium text-text">
                          {app.feedbackReasons
                            .map(
                              (r) =>
                                (t.feedbackPositive as Record<string, string>)[r] ||
                                (t.feedbackNegative as Record<string, string>)[r] ||
                                r
                            )
                            .join(' · ')}
                        </p>
                      )}
                      <p className="text-sm leading-relaxed text-text-muted max-w-[62ch]">
                        {visibleFeedback}
                      </p>
                    </div>
                  )}
                  {/* Direct email link to Lisandro to request cancellation (all students, non-closed apps) */}
                  {app.status !== 'feedback_enviado' && app.status !== 'rechazada_coord' && (
                    <div className="border-t border-border/70 pt-4 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="text-text-muted">{t.student.cancelMatchPrompt}</span>
                      <a
                        href={buildCancelMatchMailto({
                          locale,
                          student: activeStudent,
                          vacancyTitle: vacancy?.title ?? 'Postulación',
                          companyName: company?.name ?? 'Empresa',
                          statusLabel: t.statuses[app.status],
                        })}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 font-medium text-text underline decoration-gold-border underline-offset-4 hover:text-gold hover:decoration-gold transition-colors duration-200"
                      >
                        <Mail className="h-3.5 w-3.5 text-gold shrink-0" />
                        <span>{t.student.cancelMatchLink}</span>
                      </a>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>
    </PortalLayout>
  );
}

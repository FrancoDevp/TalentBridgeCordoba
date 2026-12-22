import { useSearchParams } from 'react-router-dom';
import { Building2, Calendar, ExternalLink, MessageSquareText } from 'lucide-react';
import { PortalLayout } from '../../components/PortalLayout';
import { MatchBadge, StatusBadge } from '../../components/Badges';
import { useApp } from '../../store/AppContext';
import { useI18n } from '../../i18n/I18nContext';
import { calculateMatch } from '../../lib/matching';

export function StudentApplicationsPage() {
  const { state, activeStudent } = useApp();
  const { t } = useI18n();
  const [params] = useSearchParams();
  const highlightedAppId = params.get('app');

  const myApps = state.applications.filter((a) => a.studentId === activeStudent.id);

  return (
    <PortalLayout role="student">
      <div className="space-y-8 max-w-5xl">
        <div className="border-b border-border pb-6 space-y-1">
          <h1 className="font-academic text-2xl font-medium tracking-tight text-text sm:text-3xl">
            {t.student.appsTitle}
          </h1>
          <p className="text-sm text-text-muted max-w-[60ch]">{t.student.appsSubtitle}</p>
        </div>

        {myApps.length === 0 ? (
          <p className="py-12 text-center text-sm text-text-muted">{t.common.noItems}</p>
        ) : (
          <div className="divide-y divide-border border-y border-border bg-surface rounded-xl">
            {myApps.map((app) => {
              const vacancy = state.vacancies.find((v) => v.id === app.vacancyId);
              const company = state.companies.find((c) => c.id === vacancy?.companyId);
              const match = vacancy ? calculateMatch(activeStudent, vacancy) : null;
              const isHighlighted = highlightedAppId === app.id;

              const visibleFeedback =
                app.coordinatorFeedbackText ||
                (!state.workflowConfig.requireCoordinatorValidation
                  ? app.companyFeedbackText
                  : undefined);

              return (
                <article
                  key={app.id}
                  className={`p-6 space-y-4 transition-colors duration-200 ${
                    isHighlighted ? 'bg-gold-soft/45' : ''
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="space-y-1">
                      <h2 className="font-academic text-lg font-medium text-text">
                        {vacancy?.title ?? 'Vacante'}
                      </h2>
                      <p className="flex flex-wrap items-center gap-2 text-xs text-text-muted">
                        <Building2 className="h-3.5 w-3.5" />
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
                      {app.interviewLink && (
                        <a
                          href={app.interviewLink}
                          target="_blank"
                          rel="noreferrer"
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
                </article>
              );
            })}
          </div>
        )}
      </div>
    </PortalLayout>
  );
}

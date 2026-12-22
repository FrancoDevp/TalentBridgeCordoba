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
      <div className="space-y-6">
        <div>
          <h1 className="font-academic text-2xl font-bold text-text sm:text-3xl">
            {t.student.appsTitle}
          </h1>
          <p className="mt-1 text-sm text-text-muted">{t.student.appsSubtitle}</p>
        </div>

        {myApps.length === 0 ? (
          <div className="rounded-xl border border-border bg-surface p-8 text-center text-sm text-text-muted">
            {t.common.noItems}
          </div>
        ) : (
          <div className="space-y-4">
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
                <div
                  key={app.id}
                  className={`rounded-xl border bg-surface p-5 shadow-xs transition-colors ${
                    isHighlighted ? 'border-gold ring-2 ring-gold/25' : 'border-border'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h2 className="font-academic text-lg font-bold text-text">
                        {vacancy?.title ?? 'Vacante'}
                      </h2>
                      <p className="mt-0.5 flex items-center gap-1.5 text-xs text-text-muted">
                        <Building2 className="h-3.5 w-3.5" />
                        <span>{company?.name}</span>
                        <span>·</span>
                        <span>{new Date(app.createdAt).toLocaleDateString()}</span>
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {match && <MatchBadge score={match.score} label={match.label} />}
                      <StatusBadge status={app.status} />
                    </div>
                  </div>

                  {/* Scheduled interview box */}
                  {app.interviewAt && (
                    <div className="mt-4 rounded-xl border border-success/30 bg-success-soft p-4 flex flex-wrap items-center justify-between gap-3">
                      <div className="space-y-0.5">
                        <p className="text-xs font-bold text-success flex items-center gap-1.5">
                          <Calendar className="h-4 w-4" />
                          {t.student.interviewScheduled}
                        </p>
                        <p className="text-xs text-text">
                          {new Date(app.interviewAt).toLocaleString()}
                        </p>
                      </div>
                      {app.interviewLink && (
                        <a
                          href={app.interviewLink}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-lg bg-navy px-3.5 py-2 text-xs font-semibold text-navy-fg hover:bg-navy-hover"
                        >
                          <span>Abrir reunión</span>
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      )}
                    </div>
                  )}

                  {/* Feedback box (positive or negative) */}
                  {visibleFeedback && (
                    <div className="mt-4 rounded-xl border border-gold-border bg-gold-soft p-4 space-y-1.5">
                      <p className="text-xs font-bold text-gold flex items-center gap-1.5">
                        <MessageSquareText className="h-4 w-4" />
                        {t.student.feedbackTitle}
                      </p>
                      {app.feedbackReasons.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {app.feedbackReasons.map((r) => (
                            <span
                              key={r}
                              className="rounded-md border border-gold-border bg-surface px-2 py-0.5 text-[11px] font-medium text-text"
                            >
                              {(t.feedbackPositive as Record<string, string>)[r] ||
                                (t.feedbackNegative as Record<string, string>)[r] ||
                                r}
                            </span>
                          ))}
                        </div>
                      )}
                      <p className="text-xs leading-relaxed text-text">{visibleFeedback}</p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </PortalLayout>
  );
}

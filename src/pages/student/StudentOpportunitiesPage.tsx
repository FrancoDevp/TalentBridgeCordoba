import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Accessibility,
  ArrowRight,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  Globe,
  Mail,
  MapPin,
  X,
} from 'lucide-react';
import { PortalLayout } from '../../components/PortalLayout';
import { MatchBadge, SkillBarCompare } from '../../components/Badges';
import { useApp } from '../../store/AppContext';
import { useI18n } from '../../i18n/I18nContext';
import { calculateMatch } from '../../lib/matching';
import { buildCancelMatchMailto } from '../../lib/cancelMailto';
import type { MatchResult, Vacancy } from '../../types/domain';

export function StudentOpportunitiesPage() {
  const { state, activeStudent, clusters, applyToVacancy } = useApp();
  const { t, locale } = useI18n();

  const [filterLabel, setFilterLabel] = useState<'all' | 'strong' | 'low_gap'>('all');
  const [selected, setSelected] = useState<{ vacancy: Vacancy; match: MatchResult } | null>(null);

  useEffect(() => {
    if (!selected) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelected(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selected]);

  const ranked = useMemo(() => {
    return state.vacancies
      .filter((v) => v.status === 'active')
      .map((vacancy) => ({
        vacancy,
        company: state.companies.find((c) => c.id === vacancy.companyId),
        cluster: clusters.find((cl) => cl.id === vacancy.clusterId),
        match: calculateMatch(activeStudent, vacancy),
        application: state.applications.find(
          (a) => a.studentId === activeStudent.id && a.vacancyId === vacancy.id
        ),
      }))
      .sort((a, b) => b.match.score - a.match.score);
  }, [state.vacancies, state.companies, state.applications, activeStudent, clusters]);

  const counts = {
    all: ranked.length,
    strong: ranked.filter((r) => r.match.label === 'strong').length,
    low_gap: ranked.filter((r) => r.match.label === 'low_gap').length,
  };

  const visible =
    filterLabel === 'all' ? ranked : ranked.filter((r) => r.match.label === filterLabel);

  return (
    <PortalLayout role="student">
      <div className="space-y-8">
        {/* Clean workspace header */}
        <div className="flex flex-col gap-4 border-b border-border pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-1">
            <h1 className="font-academic text-2xl font-medium tracking-tight text-text sm:text-3xl">
              {t.student.oppsTitle}
            </h1>
            <p className="text-sm text-text-muted max-w-[60ch]">{t.student.oppsSubtitle}</p>
          </div>
          <Link
            to="/onboarding"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-text underline decoration-gold-border underline-offset-4 hover:text-gold hover:decoration-gold transition-colors duration-200 self-start"
          >
            <span>{t.studentNav.onboardingBtn}</span>
            <ArrowRight className="h-4 w-4 text-gold" />
          </Link>
        </div>

        {/* Connected Segmented Filter Control (replaces pill wall) */}
        <div className="flex items-center justify-between gap-4">
          <div
            role="tablist"
            aria-label="Filtro de afinidad"
            className="inline-flex max-w-full flex-wrap items-center rounded-lg border border-border bg-surface p-1 text-xs font-medium"
          >
            {(
              [
                { key: 'all', label: `${t.student.filterAll} (${counts.all})` },
                { key: 'strong', label: `${t.matchLabels.strong} (${counts.strong})` },
                { key: 'low_gap', label: `${t.matchLabels.low_gap} (${counts.low_gap})` },
              ] as const
            ).map((f) => (
              <button
                key={f.key}
                type="button"
                role="tab"
                aria-selected={filterLabel === f.key}
                onClick={() => setFilterLabel(f.key)}
                className={`tabular-nums-clean rounded-md px-3.5 py-1.5 transition-colors duration-200 cursor-pointer ${
                  filterLabel === f.key
                    ? 'bg-navy text-navy-fg'
                    : 'text-text-muted hover:text-text'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {/* Clean 2-Column Editorial Grid */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
          {visible.map(({ vacancy, company, cluster, match, application }) => (
            <article
              key={vacancy.id}
              className="flex flex-col justify-between rounded-xl border border-border bg-surface p-6 hover:border-gold-border transition-colors duration-200"
            >
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-gold truncate">
                      {cluster?.name ?? vacancy.area}
                    </p>
                    <h2 className="mt-1 font-academic text-lg font-medium text-text leading-snug">
                      {vacancy.title}
                    </h2>
                    <p className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-text-muted">
                      <Building2 className="h-3.5 w-3.5 shrink-0" />
                      <span className="font-medium text-text">{company?.name}</span>
                      <span aria-hidden="true">·</span>
                      <span>{t.programs[vacancy.programType]}</span>
                    </p>
                  </div>
                  <MatchBadge score={match.score} label={match.label} />
                </div>

                <p className="text-sm leading-relaxed text-text-muted line-clamp-2 max-w-[60ch]">
                  {vacancy.description}
                </p>

                {/* Clean inline metadata row */}
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-text-muted">
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-gold" />
                    {t.modalities[vacancy.modality]}
                  </span>
                  <span className="tabular-nums-clean inline-flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5 text-gold" />
                    {vacancy.hoursPerWeek} h/sem
                  </span>
                  <span className="tabular-nums-clean inline-flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 text-gold" />
                    {vacancy.startDate} → {vacancy.endDate}
                  </span>
                </div>

                {/* Clean typographic skill summary (no cluttered pill walls) */}
                <div className="border-t border-border pt-3 text-xs text-text-muted leading-6">
                  {match.skillComparisons.slice(0, 4).map((sc, i) => (
                    <span key={sc.slug} className="inline-flex items-center">
                      <span
                        className={
                          sc.status === 'met'
                            ? 'text-success font-medium'
                            : sc.status === 'low_gap'
                            ? 'text-warn font-medium'
                            : 'text-text-muted'
                        }
                      >
                        {sc.status === 'met' ? '✓' : '△'} {sc.displayName}{' '}
                        <span className="tabular-nums-clean opacity-80">
                          {sc.studentLevel}/{sc.requiredLevel}
                        </span>
                      </span>
                      {i < Math.min(3, match.skillComparisons.length - 1) && (
                        <span aria-hidden="true" className="mx-2 text-border-strong">
                          ·
                        </span>
                      )}
                    </span>
                  ))}
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between gap-3 border-t border-border pt-4">
                <button
                  type="button"
                  onClick={() => setSelected({ vacancy, match })}
                  className="group inline-flex items-center gap-1 text-xs font-medium text-text hover:text-gold transition-colors duration-200 cursor-pointer"
                >
                  <span>{t.student.viewDetails}</span>
                  <ArrowRight className="h-3.5 w-3.5 text-gold transition-transform duration-200 group-hover:translate-x-0.5" />
                </button>

                {application ? (
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-success">
                    <CheckCircle2 className="h-4 w-4" />
                    {t.student.alreadyApplied}
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => applyToVacancy(activeStudent.id, vacancy.id)}
                    className="rounded-lg bg-navy px-4 py-2 text-xs font-medium text-navy-fg hover:bg-navy-hover transition-colors duration-200 cursor-pointer"
                  >
                    {t.student.applyOneClick}
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      </div>

      {/* Clean Slide-over Opportunity Detail Drawer (hairline dividers, no nested boxes) */}
      {selected && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-[2px]">
          <div
            role="dialog"
            aria-modal="true"
            className="relative h-full w-full max-w-lg overflow-y-auto border-l border-border bg-surface p-6 pb-16 shadow-2xl space-y-6"
          >
            <div className="flex items-start justify-between gap-3 border-b border-border pb-5">
              <div className="space-y-1">
                <p className="text-xs font-medium text-gold">
                  {state.companies.find((c) => c.id === selected.vacancy.companyId)?.name}
                </p>
                <h2 className="font-academic text-xl font-medium text-text">
                  {selected.vacancy.title}
                </h2>
                <div className="pt-1.5">
                  <MatchBadge score={selected.match.score} label={selected.match.label} />
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label={t.common.close}
                className="rounded-lg p-1.5 text-text-muted hover:bg-surface-subtle hover:text-text transition-colors duration-200 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-6">
              <div className="space-y-1.5">
                <h3 className="text-xs font-medium text-text-muted">{t.student.roleSummary}</h3>
                <p className="text-sm leading-relaxed text-text max-w-[58ch]">
                  {selected.vacancy.description}
                </p>
              </div>

              <div className="border-l-2 border-gold pl-4 space-y-1">
                <h3 className="text-xs font-medium text-gold">{t.student.firstWeek}</h3>
                <p className="text-sm leading-relaxed text-text">
                  {selected.vacancy.firstWeekTasks}
                </p>
              </div>

              {/* Single clean visual comparison block */}
              <div className="border-t border-border pt-5 space-y-4">
                <h3 className="text-xs font-medium text-text-muted">{t.student.requestedVsYou}</h3>
                <div className="space-y-3.5">
                  {selected.match.skillComparisons.map((item) => (
                    <SkillBarCompare key={item.slug} item={item} />
                  ))}
                </div>
              </div>

              {/* Conditions & Languages */}
              <div className="border-t border-border pt-5 space-y-2.5 text-sm">
                <h3 className="text-xs font-medium text-text-muted">{t.student.requirements}</h3>
                <p className="tabular-nums-clean text-xs text-text">
                  {t.modalities[selected.vacancy.modality]} · {selected.vacancy.hoursPerWeek} h/sem
                  {' · '}
                  {selected.vacancy.startDate} → {selected.vacancy.endDate}
                </p>
                <div className="flex flex-wrap gap-3 pt-1">
                  {selected.match.languagesMet.map((l) => (
                    <span
                      key={l.language}
                      className={`inline-flex items-center gap-1.5 text-xs font-medium ${
                        l.met ? 'text-success' : 'text-warn'
                      }`}
                    >
                      <Globe className="h-3.5 w-3.5" />
                      {l.language} {l.minLevel} ({l.studentLevel ?? '—'})
                    </span>
                  ))}
                </div>
              </div>

              {selected.vacancy.accessibilityNotes?.trim() && (
                <div className="rounded-xl border border-gold-border bg-gold-soft/50 p-4 space-y-1.5">
                  <h3 className="flex items-center gap-1.5 text-xs font-semibold text-gold">
                    <Accessibility className="h-3.5 w-3.5 shrink-0" />
                    <span>{t.accessibility.vacancyNotesLabel}</span>
                  </h3>
                  <p className="text-xs leading-relaxed text-text whitespace-pre-line">
                    {selected.vacancy.accessibilityNotes}
                  </p>
                </div>
              )}

              {/* Single Primary CTA + Direct Email to Lisandro to cancel match */}
              <div className="border-t border-border pt-5 space-y-4">
                {(() => {
                  const existingApp = state.applications.find(
                    (a) =>
                      a.studentId === activeStudent.id && a.vacancyId === selected.vacancy.id
                  );
                  const compName =
                    state.companies.find((c) => c.id === selected.vacancy.companyId)?.name ??
                    'Empresa';
                  const cancelHref = buildCancelMatchMailto({
                    locale,
                    student: activeStudent,
                    vacancyTitle: selected.vacancy.title,
                    companyName: compName,
                    statusLabel: existingApp ? t.statuses[existingApp.status] : undefined,
                  });

                  return (
                    <>
                      {existingApp ? (
                        <p className="text-center text-sm font-medium text-success">
                          ✓ {t.student.alreadyApplied}
                        </p>
                      ) : (
                        <button
                          type="button"
                          onClick={() => applyToVacancy(activeStudent.id, selected.vacancy.id)}
                          className="w-full rounded-lg bg-navy py-3 text-sm font-medium text-navy-fg hover:bg-navy-hover transition-colors duration-200 cursor-pointer"
                        >
                          {t.student.applyOneClick}
                        </button>
                      )}

                      {/* Direct pre-filled email link to Lisandro (never an instant cancel button) */}
                      <div className="border-t border-border pt-4 space-y-1 text-xs">
                        <p className="text-text-muted">{t.student.cancelMatchPrompt}</p>
                        <a
                          href={cancelHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 font-medium text-text underline decoration-gold-border underline-offset-4 hover:text-gold hover:decoration-gold transition-colors duration-200"
                        >
                          <Mail className="h-3.5 w-3.5 text-gold shrink-0" />
                          <span>{t.student.cancelMatchLink}</span>
                        </a>
                        <p className="text-[11px] text-text-muted leading-relaxed">
                          {t.student.cancelMatchHint}
                        </p>
                      </div>
                    </>
                  );
                })()}
              </div>
            </div>
          </div>
        </div>
      )}
    </PortalLayout>
  );
}

import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  Columns3,
  Download,
  Globe,
  Mail,
  MessageSquare,
  Phone,
  ThumbsDown,
  ThumbsUp,
  X,
} from 'lucide-react';
import { PortalLayout } from '../../components/PortalLayout';
import { MatchBadge, SkillBarCompare, StatusBadge } from '../../components/Badges';
import { useApp } from '../../store/AppContext';
import { useI18n } from '../../i18n/I18nContext';
import { calculateMatch } from '../../lib/matching';
import { downloadStudentCvPdf } from '../../lib/cvPdfGenerator';
import type { Application, MatchResult, StudentProfile } from '../../types/domain';

interface CandidateRow {
  application: Application;
  student: StudentProfile;
  match: MatchResult;
}

export function CompanyCandidatesPage() {
  const {
    state,
    activeCompany,
    universities,
    currentNow,
    submitCompanyDecision,
  } = useApp();
  const { t, locale } = useI18n();
  const [params, setParams] = useSearchParams();

  const companyVacancies = useMemo(
    () => state.vacancies.filter((v) => v.companyId === activeCompany.id),
    [state.vacancies, activeCompany.id]
  );

  const selectedVacancyId =
    params.get('vacancy') && companyVacancies.some((v) => v.id === params.get('vacancy'))
      ? params.get('vacancy')!
      : companyVacancies[0]?.id ?? '';

  const selectedVacancy = companyVacancies.find((v) => v.id === selectedVacancyId);

  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'advanced' | 'discarded'>(
    'all'
  );
  const [sortBy, setSortBy] = useState<'match' | 'gap'>('match');
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);
  const [drawerAppId, setDrawerAppId] = useState<string | null>(null);

  // Decision modal state (mandatory selectable reasons + mandatory detailed text feedback)
  const [decisionModal, setDecisionModal] = useState<{
    applicationId: string;
    decision: 'ok' | 'micro_test' | 'discarded';
  } | null>(null);
  const [selectedReasons, setSelectedReasons] = useState<string[]>([]);
  const [feedbackText, setFeedbackText] = useState('');
  const [directInterviewAt, setDirectInterviewAt] = useState('2026-08-29T15:00');
  const [directInterviewLink, setDirectInterviewLink] = useState('https://meet.google.com/tb-cba-demo');
  const [formError, setFormError] = useState<string | null>(null);

  const isV2Direct = !state.workflowConfig.requireCoordinatorValidation;

  const rows: CandidateRow[] = useMemo(() => {
    if (!selectedVacancy) return [];
    return state.applications
      .filter(
        (a) =>
          a.vacancyId === selectedVacancy.id &&
          a.status !== 'en_validacion' &&
          a.status !== 'ajuste_solicitado' &&
          a.status !== 'rechazada_coord'
      )
      .map((application) => {
        const student = state.students.find((s) => s.id === application.studentId);
        if (!student) return null;
        return {
          application,
          student,
          match: calculateMatch(student, selectedVacancy),
        };
      })
      .filter((x): x is CandidateRow => x !== null)
      .filter((row) => {
        if (statusFilter === 'pending') {
          return (
            row.application.status === 'enviada_empresa' ||
            row.application.status === 'micro_prueba_solicitada'
          );
        }
        if (statusFilter === 'advanced') {
          return (
            row.application.status === 'interes_empresa' ||
            row.application.status === 'entrevista_agendada' ||
            row.application.status === 'vinculada'
          );
        }
        if (statusFilter === 'discarded') {
          return (
            row.application.status === 'descartada_empresa' ||
            row.application.status === 'feedback_enviado'
          );
        }
        return true;
      })
      .sort((a, b) =>
        sortBy === 'match'
          ? b.match.score - a.match.score
          : a.match.maxKeyGap - b.match.maxKeyGap || b.match.score - a.match.score
      );
  }, [state.applications, state.students, selectedVacancy, statusFilter, sortBy]);

  const activeRow = rows.find((r) => r.application.id === drawerAppId) ?? null;
  const compareRows = rows.filter((r) => compareIds.includes(r.application.id));

  const toggleCompare = (appId: string) => {
    setCompareIds((prev) =>
      prev.includes(appId)
        ? prev.filter((id) => id !== appId)
        : prev.length < 3
        ? [...prev, appId]
        : prev
    );
  };

  const openDecisionModal = (applicationId: string, decision: 'ok' | 'micro_test' | 'discarded') => {
    setDecisionModal({ applicationId, decision });
    setSelectedReasons([]);
    setFeedbackText('');
    setFormError(null);
  };

  const toggleReason = (key: string) => {
    setSelectedReasons((prev) =>
      prev.includes(key) ? prev.filter((r) => r !== key) : [...prev, key]
    );
  };

  const handleConfirmDecision = () => {
    if (!decisionModal) return;
    if (decisionModal.decision !== 'micro_test' && selectedReasons.length === 0) {
      setFormError(t.company.reasonRequiredError);
      return;
    }
    if (feedbackText.trim().length < 15) {
      setFormError(t.company.feedbackMinError);
      return;
    }

    submitCompanyDecision({
      applicationId: decisionModal.applicationId,
      decision: decisionModal.decision,
      reasons: selectedReasons,
      feedbackText: feedbackText.trim(),
      microTestPrompt: decisionModal.decision === 'micro_test' ? feedbackText.trim() : undefined,
      directInterviewAt:
        isV2Direct && decisionModal.decision === 'ok'
          ? new Date(directInterviewAt).toISOString()
          : undefined,
      directInterviewLink:
        isV2Direct && decisionModal.decision === 'ok' ? directInterviewLink.trim() : undefined,
    });
    setDecisionModal(null);
  };

  const downloadSimulatedCv = (student: StudentProfile) => {
    downloadStudentCvPdf({ student, universities, locale });
  };

  const daysRemaining = selectedVacancy
    ? Math.ceil(
        (new Date(selectedVacancy.deadlineAt).getTime() - currentNow.getTime()) /
          (1000 * 60 * 60 * 24)
      )
    : 0;

  return (
    <PortalLayout role="company">
      <div className="space-y-7">
        {/* Clean Header */}
        <div className="flex flex-col gap-4 border-b border-border pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-1">
            <h1 className="font-academic text-2xl font-medium tracking-tight text-text sm:text-3xl">
              {t.company.candidatesTitle}
            </h1>
            <p className="text-sm text-text-muted max-w-[62ch]">{t.company.candidatesSubtitle}</p>
          </div>

          {compareIds.length >= 2 && (
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setCompareOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-navy px-4 py-2 text-xs font-medium text-navy-fg hover:bg-navy-hover transition-colors duration-200 cursor-pointer"
              >
                <Columns3 className="h-3.5 w-3.5" />
                {t.company.compareBtn} ({compareIds.length})
              </button>
              <button
                type="button"
                onClick={() => setCompareIds([])}
                className="text-xs font-medium text-text-muted hover:text-text transition-colors duration-200 cursor-pointer"
              >
                {t.company.clearCompare}
              </button>
            </div>
          )}
        </div>

        {/* Vacancy selector + clean typographic status strip */}
        {selectedVacancy ? (
          <div className="flex flex-col gap-4 border-b border-border pb-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="flex-1 max-w-md">
              <label className="block text-xs font-medium text-text-muted">
                {t.company.selectVacancy}
              </label>
              <select
                value={selectedVacancy.id}
                onChange={(e) => {
                  setParams({ vacancy: e.target.value });
                  setCompareIds([]);
                  setDrawerAppId(null);
                }}
                className="mt-1.5 w-full rounded-lg border border-border bg-surface px-3.5 py-2.5 text-sm font-medium text-text focus:border-gold focus:outline-none"
              >
                {companyVacancies.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.title} ({v.slotsFilled}/{v.slotsTotal})
                  </option>
                ))}
              </select>
            </div>

            <div className="tabular-nums-clean flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-text-muted">
              <span>
                {t.company.slotsLabel}:{' '}
                <strong className="font-semibold text-text">
                  {selectedVacancy.slotsFilled}/{selectedVacancy.slotsTotal}
                </strong>
              </span>
              <span aria-hidden="true" className="text-border-strong">·</span>
              <span className={daysRemaining < 0 ? 'font-semibold text-danger' : 'text-text font-medium'}>
                {daysRemaining < 0 ? t.common.overdue : `${daysRemaining} ${t.common.daysLeft}`}
              </span>
              <span aria-hidden="true" className="text-border-strong">·</span>
              <span>
                {t.modalities[selectedVacancy.modality]} · {selectedVacancy.hoursPerWeek} h/sem
              </span>
            </div>
          </div>
        ) : (
          <p className="py-12 text-center text-sm text-text-muted">{t.common.noItems}</p>
        )}

        {/* Connected Segmented Status Filter + Sort Select */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div
            role="tablist"
            aria-label="Filtrar por estado"
            className="inline-flex flex-wrap items-center rounded-lg border border-border bg-surface p-1 text-xs font-medium"
          >
            {(
              [
                { key: 'all', label: t.company.allStatuses },
                { key: 'pending', label: t.company.pendingDecision },
                { key: 'advanced', label: t.company.advanced },
                { key: 'discarded', label: t.company.discarded },
              ] as const
            ).map((f) => (
              <button
                key={f.key}
                type="button"
                role="tab"
                aria-selected={statusFilter === f.key}
                onClick={() => setStatusFilter(f.key)}
                className={`rounded-md px-3 py-1.5 transition-colors duration-200 cursor-pointer ${
                  statusFilter === f.key
                    ? 'bg-navy text-navy-fg'
                    : 'text-text-muted hover:text-text'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'match' | 'gap')}
            className="rounded-lg border border-border bg-surface px-3 py-2 text-xs font-medium text-text focus:border-gold focus:outline-none"
          >
            <option value="match">{t.company.sortByMatch}</option>
            <option value="gap">{t.company.sortByGap}</option>
          </select>
        </div>

        {/* Precision Editorial Candidate Table (Sentence-case headers, tabular-nums, zero anonymization) */}
        <div className="overflow-x-auto rounded-xl border border-border bg-surface">
          {rows.length === 0 ? (
            <p className="p-10 text-center text-sm text-text-muted">{t.common.noItems}</p>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-border bg-surface-subtle text-xs font-medium text-text-muted">
                  <th className="py-3.5 pl-4 pr-2 w-8">
                    <span className="sr-only">Comparar</span>
                  </th>
                  <th className="py-3.5 px-3">{t.company.colCandidate}</th>
                  <th className="py-3.5 px-3">{t.company.colMatch}</th>
                  <th className="py-3.5 px-3">{t.company.colTopSkills}</th>
                  <th className="py-3.5 px-3">{t.company.colAvailability}</th>
                  <th className="py-3.5 px-3">{t.company.colStatus}</th>
                  <th className="py-3.5 pl-3 pr-4 text-right whitespace-nowrap">
                    {t.company.colAction}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border text-xs">
                {rows.map(({ application, student, match }) => {
                  const uni = universities.find((u) => u.id === student.universityId);
                  const checked = compareIds.includes(application.id);
                  return (
                    <tr
                      key={application.id}
                      onClick={() => setDrawerAppId(application.id)}
                      className="hover:bg-surface-subtle/60 transition-colors duration-150 cursor-pointer"
                    >
                      <td
                        className="py-4 pl-4 pr-2"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleCompare(application.id)}
                          aria-label={`Comparar ${student.firstName}`}
                          className="h-4 w-4 cursor-pointer"
                        />
                      </td>
                      <td className="py-4 px-3 max-w-[230px]">
                        <p className="font-medium text-text text-sm truncate">
                          {student.firstName} {student.lastName}
                        </p>
                        <p className="mt-0.5 text-xs text-text-muted truncate">
                          {student.career} · {uni?.shortName ?? student.universityOther ?? 'Cba'}
                        </p>
                      </td>
                      <td className="py-4 px-3">
                        <MatchBadge score={match.score} label={match.label} />
                      </td>
                      <td className="py-4 px-3 max-w-[260px]">
                        <p className="tabular-nums-clean text-xs leading-relaxed">
                          {match.skillComparisons.slice(0, 3).map((sc, idx) => (
                            <span key={sc.slug}>
                              <span
                                className={
                                  sc.status === 'met'
                                    ? 'text-success font-medium'
                                    : sc.status === 'low_gap'
                                    ? 'text-warn font-medium'
                                    : 'text-danger font-medium'
                                }
                              >
                                {sc.displayName} {sc.studentLevel}/{sc.requiredLevel}
                              </span>
                              {idx < Math.min(2, match.skillComparisons.length - 1) && (
                                <span aria-hidden="true" className="mx-1.5 text-border-strong">
                                  ·
                                </span>
                              )}
                            </span>
                          ))}
                        </p>
                      </td>
                      <td className="py-4 px-3 text-xs text-text-muted whitespace-nowrap">
                        <p className="tabular-nums-clean font-medium text-text">
                          {student.hoursPerWeek} h/sem
                        </p>
                        <p className="mt-0.5">
                          {student.languages
                            .slice(0, 2)
                            .map((l) => `${l.language.slice(0, 2).toUpperCase()} ${l.isNative ? 'Nat' : l.level}`)
                            .join(' · ')}
                        </p>
                      </td>
                      <td className="py-4 px-3">
                        <StatusBadge status={application.status} />
                      </td>
                      <td
                        className="py-4 pl-3 pr-4 text-right whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => setDrawerAppId(application.id)}
                          className="group inline-flex items-center gap-1 text-xs font-medium text-text hover:text-gold transition-colors duration-200 cursor-pointer whitespace-nowrap"
                        >
                          <span>{t.company.openSheet}</span>
                          <ArrowRight className="h-3.5 w-3.5 text-gold transition-transform duration-200 group-hover:translate-x-0.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* SLIDE-OVER DRAWER: "CV en 1 vistazo" — Clean hairlines, zero nested card cages */}
      {activeRow && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-[2px]">
          <div
            role="dialog"
            aria-modal="true"
            className="relative h-full w-full max-w-xl overflow-y-auto border-l border-border bg-surface p-7 pb-16 shadow-2xl space-y-6"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-3 border-b border-border pb-5">
              <div className="space-y-1">
                <p className="text-xs font-medium text-gold">{t.company.drawerTitle}</p>
                <h2 className="font-academic text-2xl font-medium text-text">
                  {activeRow.student.firstName} {activeRow.student.lastName}
                </h2>
                <p className="text-xs text-text-muted">
                  {activeRow.student.career} ·{' '}
                  {universities.find((u) => u.id === activeRow.student.universityId)?.name ??
                    activeRow.student.universityOther}{' '}
                  ({activeRow.student.country})
                </p>
                <div className="pt-2 flex flex-wrap items-center gap-2">
                  <MatchBadge score={activeRow.match.score} label={activeRow.match.label} />
                  <StatusBadge status={activeRow.application.status} />
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDrawerAppId(null)}
                className="rounded-lg p-1.5 text-text-muted hover:bg-surface-subtle hover:text-text transition-colors duration-200 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Direct Contact & CV (Unmasked per student consent) */}
            <div className="space-y-4 border-b border-border pb-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1.5 text-xs">
                  <p className="flex items-center gap-2 font-medium text-text">
                    <Mail className="h-3.5 w-3.5 text-gold" />
                    <a href={`mailto:${activeRow.student.email}`} className="hover:underline">
                      {activeRow.student.email}
                    </a>
                  </p>
                  <p className="tabular-nums-clean flex items-center gap-2 font-medium text-text">
                    <Phone className="h-3.5 w-3.5 text-gold" />
                    <span>{activeRow.student.phone}</span>
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {activeRow.student.customCvDataUrl && activeRow.student.customCvFilename && (
                    <a
                      href={activeRow.student.customCvDataUrl}
                      download={activeRow.student.customCvFilename}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-navy px-3.5 py-2 text-xs font-medium text-navy-fg hover:bg-navy-hover transition-colors duration-200"
                    >
                      <Download className="h-3.5 w-3.5" />
                      CV adjunto ({activeRow.student.customCvFilename.slice(0, 18)})
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => downloadSimulatedCv(activeRow.student)}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium transition-colors duration-200 cursor-pointer ${
                      activeRow.student.customCvDataUrl
                        ? 'border border-gold-border bg-surface text-text hover:border-gold'
                        : 'bg-navy text-navy-fg hover:bg-navy-hover'
                    }`}
                  >
                    <Download
                      className={`h-3.5 w-3.5 ${
                        activeRow.student.customCvDataUrl ? 'text-gold' : ''
                      }`}
                    />
                    {activeRow.student.customCvDataUrl
                      ? 'Ficha Talent Bridge (PDF)'
                      : t.company.downloadCv}
                  </button>
                </div>
              </div>
              <p className="text-sm leading-relaxed text-text-muted max-w-[58ch]">
                {activeRow.student.cvSummary}
              </p>
            </div>

            {/* Availability & Languages Strip (hairline split) */}
            <div className="grid grid-cols-1 gap-4 border-b border-border pb-6 sm:grid-cols-2 sm:divide-x sm:divide-border text-xs">
              <div className="space-y-1 sm:pr-4">
                <p className="font-medium text-text-muted flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-gold" />
                  Disponibilidad
                </p>
                <p className="tabular-nums-clean font-medium text-text">
                  {activeRow.student.availableFrom} → {activeRow.student.availableTo}
                </p>
                <p className="text-text-muted">
                  {activeRow.student.hoursPerWeek} h/sem ·{' '}
                  {activeRow.student.modalities.map((m) => t.modalities[m]).join(', ')}
                </p>
              </div>
              <div className="space-y-1 sm:pl-4">
                <p className="font-medium text-text-muted flex items-center gap-1.5">
                  <Globe className="h-3.5 w-3.5 text-gold" />
                  {t.onboarding.languages}
                </p>
                <p className="text-text leading-relaxed">
                  {activeRow.student.languages
                    .map((l) => `${l.language} (${l.isNative ? t.onboarding.native : l.level})`)
                    .join(' · ')}
                </p>
              </div>
            </div>

            {/* Visual 1-10 Comparison: Required vs. Has */}
            <div className="space-y-4 border-b border-border pb-6">
              <h3 className="text-xs font-medium text-text-muted">
                {t.company.skillCompareTitle}
              </h3>
              <div className="space-y-3.5">
                {activeRow.match.skillComparisons.map((item) => (
                  <SkillBarCompare key={item.slug} item={item} />
                ))}
              </div>
            </div>

            {/* Extra skills added by student */}
            {activeRow.match.extraStudentSkills.length > 0 && (
              <div className="space-y-2 border-b border-border pb-6">
                <h3 className="text-xs font-medium text-text-muted">
                  {t.company.extraSkillsTitle}
                </h3>
                <p className="tabular-nums-clean text-xs leading-6 text-text">
                  {activeRow.match.extraStudentSkills.map((s, idx) => (
                    <span key={s.slug}>
                      {s.displayName}{' '}
                      <strong className="font-medium text-gold">{s.level}/10</strong>
                      {idx < activeRow.match.extraStudentSkills.length - 1 && (
                        <span aria-hidden="true" className="mx-2 text-border-strong">·</span>
                      )}
                    </span>
                  ))}
                </p>
              </div>
            )}

            {/* Existing company feedback if already decided */}
            {activeRow.application.companyFeedbackText && (
              <div className="border-l-2 border-gold pl-4 space-y-1">
                <p className="text-xs font-medium text-gold">Feedback enviado</p>
                <p className="text-sm leading-relaxed text-text-muted">
                  {activeRow.application.companyFeedbackText}
                </p>
              </div>
            )}

            {/* 3 Clear Decision Buttons */}
            <div className="space-y-3 pt-1">
              <h3 className="text-xs font-medium text-text-muted">{t.company.decisionTitle}</h3>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                <button
                  type="button"
                  onClick={() => openDecisionModal(activeRow.application.id, 'ok')}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-success px-3.5 py-2.5 text-xs font-medium text-white hover:opacity-90 transition-opacity duration-200 cursor-pointer"
                >
                  <ThumbsUp className="h-3.5 w-3.5" />
                  {t.company.btnOk}
                </button>
                <button
                  type="button"
                  onClick={() => openDecisionModal(activeRow.application.id, 'micro_test')}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-border-strong bg-surface px-3.5 py-2.5 text-xs font-medium text-text hover:border-gold transition-colors duration-200 cursor-pointer"
                >
                  <MessageSquare className="h-3.5 w-3.5 text-gold" />
                  {t.company.btnMicroTest}
                </button>
                <button
                  type="button"
                  onClick={() => openDecisionModal(activeRow.application.id, 'discarded')}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-danger/35 bg-danger-soft px-3.5 py-2.5 text-xs font-medium text-danger hover:border-danger transition-colors duration-200 cursor-pointer"
                >
                  <ThumbsDown className="h-3.5 w-3.5" />
                  {t.company.btnDiscard}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MANDATORY FEEDBACK MODAL (Selectable reasons + Required detailed text) */}
      {decisionModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/55 p-4 backdrop-blur-[2px]">
          <div
            role="dialog"
            aria-modal="true"
            className="w-full max-w-lg rounded-2xl border border-border bg-surface p-6 shadow-2xl space-y-5"
          >
            <div className="flex items-start justify-between gap-2 border-b border-border pb-3">
              <h2 className="font-academic text-xl font-medium text-text">
                {decisionModal.decision === 'ok'
                  ? t.company.modalOkTitle
                  : decisionModal.decision === 'discarded'
                  ? t.company.modalDiscardTitle
                  : t.company.btnMicroTest}
              </h2>
              <button
                type="button"
                onClick={() => setDecisionModal(null)}
                className="rounded-md p-1 text-text-muted hover:text-text cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Accessible Selectable Reason Chips */}
            {decisionModal.decision !== 'micro_test' && (
              <div className="space-y-2.5">
                <p className="text-xs font-medium text-text-muted">{t.company.selectReasons} *</p>
                <div className="flex flex-wrap gap-2">
                  {Object.entries(
                    decisionModal.decision === 'ok' ? t.feedbackPositive : t.feedbackNegative
                  ).map(([key, label]) => {
                    const active = selectedReasons.includes(key);
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => toggleReason(key)}
                        className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors duration-150 cursor-pointer ${
                          active
                            ? decisionModal.decision === 'ok'
                              ? 'border-success bg-success-soft text-success'
                              : 'border-danger bg-danger-soft text-danger'
                            : 'border-border bg-surface-subtle text-text hover:border-gold'
                        }`}
                      >
                        {active ? '✓ ' : ''}
                        {label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Mandatory Written Feedback */}
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-text-muted">
                {t.company.mandatoryFeedbackLabel} *
              </label>
              <textarea
                rows={4}
                value={feedbackText}
                onChange={(e) => {
                  setFeedbackText(e.target.value);
                  setFormError(null);
                }}
                placeholder={
                  decisionModal.decision === 'ok'
                    ? t.company.mandatoryFeedbackPlaceholderOk
                    : t.company.mandatoryFeedbackPlaceholderDiscard
                }
                className="w-full rounded-xl border border-border bg-surface-subtle p-3 text-sm text-text focus:border-gold focus:outline-none"
              />
              <div className="flex items-center justify-between text-xs text-text-muted">
                <span>
                  {isV2Direct
                    ? 'Modo V2: este feedback llegará directo al estudiante.'
                    : 'Modo V1: este feedback llega a Lisandro para comunicarlo al estudiante.'}
                </span>
                <span className="tabular-nums-clean">{feedbackText.trim().length} / 15+</span>
              </div>
            </div>

            {/* Direct interview scheduling in V2 mode */}
            {isV2Direct && decisionModal.decision === 'ok' && (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 border-t border-border pt-4">
                <div>
                  <label className="block text-xs font-medium text-text-muted">
                    {t.company.directInterviewLabel}
                  </label>
                  <input
                    type="datetime-local"
                    value={directInterviewAt}
                    onChange={(e) => setDirectInterviewAt(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-border bg-surface-subtle px-2.5 py-2 text-xs text-text"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-text-muted">
                    {t.company.directInterviewLink}
                  </label>
                  <input
                    type="url"
                    value={directInterviewLink}
                    onChange={(e) => setDirectInterviewLink(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-border bg-surface-subtle px-2.5 py-2 text-xs text-text"
                  />
                </div>
              </div>
            )}

            {formError && (
              <p className="rounded-lg bg-danger-soft px-3 py-2 text-xs font-medium text-danger">
                {formError}
              </p>
            )}

            <div className="flex items-center justify-end gap-2.5 border-t border-border pt-4">
              <button
                type="button"
                onClick={() => setDecisionModal(null)}
                className="rounded-lg border border-border px-4 py-2 text-xs font-medium text-text hover:border-gold transition-colors duration-200 cursor-pointer"
              >
                {t.company.cancel}
              </button>
              <button
                type="button"
                onClick={handleConfirmDecision}
                className="inline-flex items-center gap-1.5 rounded-lg bg-navy px-5 py-2 text-xs font-medium text-navy-fg hover:bg-navy-hover transition-colors duration-200 cursor-pointer"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                {t.company.confirmDecision}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SIDE-BY-SIDE COMPARE MODAL (up to 3 candidates) */}
      {compareOpen && compareRows.length >= 2 && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-[2px]">
          <div
            role="dialog"
            aria-modal="true"
            className="w-full max-w-5xl max-h-[88vh] overflow-y-auto rounded-2xl border border-border bg-surface p-6 shadow-2xl space-y-5"
          >
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h2 className="font-academic text-xl font-medium text-text">
                {t.common.compareModalTitle} ({compareRows.length})
              </h2>
              <button
                type="button"
                onClick={() => setCompareOpen(false)}
                className="rounded-md p-1 text-text-muted hover:text-text cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-6 divide-y divide-border md:grid-cols-2 lg:grid-cols-3 md:divide-y-0 md:divide-x">
              {compareRows.map(({ application, student, match }, idx) => (
                <div
                  key={application.id}
                  className={`space-y-4 pt-4 md:pt-0 ${idx > 0 ? 'md:pl-6' : ''}`}
                >
                  <div>
                    <h3 className="font-academic text-lg font-medium text-text">
                      {student.firstName} {student.lastName}
                    </h3>
                    <p className="text-xs text-text-muted">
                      {student.career} · {student.country}
                    </p>
                    <div className="mt-2">
                      <MatchBadge score={match.score} label={match.label} />
                    </div>
                  </div>

                  <div className="tabular-nums-clean text-xs text-text-muted space-y-0.5">
                    <p>
                      <strong className="font-medium text-text">{student.hoursPerWeek} h/sem</strong>{' '}
                      · {student.availableFrom} → {student.availableTo}
                    </p>
                    <p>
                      {student.languages
                        .map((l) => `${l.language} (${l.isNative ? 'Nat' : l.level})`)
                        .join(', ')}
                    </p>
                  </div>

                  <div className="space-y-3 border-t border-border pt-3">
                    {match.skillComparisons.map((item) => (
                      <SkillBarCompare key={item.slug} item={item} />
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setCompareOpen(false);
                      setDrawerAppId(application.id);
                    }}
                    className="w-full rounded-lg bg-navy py-2 text-xs font-medium text-navy-fg hover:bg-navy-hover transition-colors duration-200 cursor-pointer"
                  >
                    {t.company.openSheet}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </PortalLayout>
  );
}

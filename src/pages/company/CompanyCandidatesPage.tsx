import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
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
  const { t } = useI18n();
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

  // Decision modal state (mandatory reasons + mandatory detailed text feedback)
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

  // In V1, company only sees applications AFTER Lisandro validated (status !== en_validacion && !== ajuste_solicitado && !== rechazada_coord)
  // In V2, direct applications arrive directly in enviada_empresa!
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
    const content = `CURRICULUM VITAE — ${student.firstName} ${student.lastName}
Email: ${student.email} | Tel: ${student.phone} | País: ${student.country}
Carrera: ${student.career}
Resumen: ${student.cvSummary}
Habilidades (1-10):
${student.skills.map((s) => `- ${s.displayName}: ${s.level}/10`).join('\n')}
Idiomas:
${student.languages.map((l) => `- ${l.language}: ${l.isNative ? 'Nativo' : l.level}`).join('\n')}
Disponibilidad: ${student.availableFrom} a ${student.availableTo} (${student.hoursPerWeek} h/sem)
`;
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = student.cvFilename.replace(/\.pdf$/i, '.txt');
    a.click();
    URL.revokeObjectURL(url);
  };

  const daysRemaining = selectedVacancy
    ? Math.ceil(
        (new Date(selectedVacancy.deadlineAt).getTime() - currentNow.getTime()) /
          (1000 * 60 * 60 * 24)
      )
    : 0;

  return (
    <PortalLayout role="company">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-academic text-2xl font-bold text-text sm:text-3xl">
              {t.company.candidatesTitle}
            </h1>
            <p className="mt-1 text-sm text-text-muted">{t.company.candidatesSubtitle}</p>
          </div>

          {compareIds.length >= 2 && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setCompareOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-navy px-4 py-2 text-xs font-semibold text-navy-fg hover:bg-navy-hover cursor-pointer"
              >
                <Columns3 className="h-3.5 w-3.5 text-gold" />
                {t.company.compareBtn} ({compareIds.length})
              </button>
              <button
                type="button"
                onClick={() => setCompareIds([])}
                className="text-xs font-medium text-text-muted hover:text-text cursor-pointer"
              >
                {t.company.clearCompare}
              </button>
            </div>
          )}
        </div>

        {/* Vacancy selector + compact status bar */}
        {selectedVacancy ? (
          <div className="rounded-xl border border-border bg-surface p-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex-1 max-w-md">
              <label className="block text-[10px] font-bold uppercase tracking-wider text-text-muted">
                {t.company.selectVacancy}
              </label>
              <select
                value={selectedVacancy.id}
                onChange={(e) => {
                  setParams({ vacancy: e.target.value });
                  setCompareIds([]);
                  setDrawerAppId(null);
                }}
                className="mt-1 w-full rounded-lg border border-border bg-surface-subtle px-3 py-2 text-sm font-semibold text-text"
              >
                {companyVacancies.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.title} ({v.slotsFilled}/{v.slotsTotal})
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-3 text-xs">
              <span className="rounded-full border border-gold-border bg-gold-soft px-3 py-1 font-semibold text-gold">
                {t.company.slotsLabel}: {selectedVacancy.slotsFilled}/{selectedVacancy.slotsTotal}
              </span>
              <span
                className={`rounded-full border px-3 py-1 font-semibold ${
                  daysRemaining < 0
                    ? 'border-danger/30 bg-danger-soft text-danger'
                    : 'border-border bg-surface-subtle text-text'
                }`}
              >
                {daysRemaining < 0 ? t.common.overdue : `${daysRemaining} ${t.common.daysLeft}`}
              </span>
              <span className="rounded-full border border-border bg-surface-subtle px-3 py-1 font-medium text-text-muted">
                {t.modalities[selectedVacancy.modality]} · {selectedVacancy.hoursPerWeek} h/sem
              </span>
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-border bg-surface p-8 text-center text-sm text-text-muted">
            {t.common.noItems}
          </div>
        )}

        {/* Filters & Sort */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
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
                onClick={() => setStatusFilter(f.key)}
                className={`rounded-full border px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                  statusFilter === f.key
                    ? 'border-navy bg-navy text-navy-fg'
                    : 'border-border bg-surface text-text-muted hover:border-gold hover:text-text'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'match' | 'gap')}
            className="rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-medium text-text"
          >
            <option value="match">{t.company.sortByMatch}</option>
            <option value="gap">{t.company.sortByGap}</option>
          </select>
        </div>

        {/* Practical Scannable Candidate Table (ZERO anonymization, ZERO repeated banners) */}
        <div className="overflow-x-auto rounded-xl border border-border bg-surface shadow-xs">
          {rows.length === 0 ? (
            <div className="p-8 text-center text-sm text-text-muted">{t.common.noItems}</div>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-border bg-surface-subtle text-[11px] font-bold uppercase tracking-wider text-text-muted">
                  <th className="py-3 pl-3 pr-1.5 w-8">
                    <span className="sr-only">Comparar</span>
                  </th>
                  <th className="py-3 px-2.5">{t.company.colCandidate}</th>
                  <th className="py-3 px-2.5">{t.company.colMatch}</th>
                  <th className="py-3 px-2.5">{t.company.colTopSkills}</th>
                  <th className="py-3 px-2.5">{t.company.colAvailability}</th>
                  <th className="py-3 px-2.5">{t.company.colStatus}</th>
                  <th className="py-3 pl-2 pr-3 text-right whitespace-nowrap">{t.company.colAction}</th>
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
                      className="hover:bg-surface-subtle/70 transition-colors cursor-pointer"
                    >
                      <td
                        className="py-3 pl-3 pr-1.5"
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
                      <td className="py-3 px-2.5 max-w-[200px]">
                        <p className="font-semibold text-text text-sm truncate">
                          {student.firstName} {student.lastName}
                        </p>
                        <p className="text-[11px] text-text-muted truncate">
                          {student.career} · {uni?.shortName ?? student.universityOther ?? 'Cba'}
                        </p>
                      </td>
                      <td className="py-3 px-2.5">
                        <MatchBadge score={match.score} label={match.label} />
                      </td>
                      <td className="py-3 px-2.5 max-w-[230px]">
                        <div className="flex flex-wrap gap-1">
                          {match.skillComparisons.slice(0, 3).map((sc) => (
                            <span
                              key={sc.slug}
                              className={`rounded border px-1.5 py-0.5 text-[10.5px] font-semibold whitespace-nowrap ${
                                sc.status === 'met'
                                  ? 'border-success/25 bg-success-soft text-success'
                                  : sc.status === 'low_gap'
                                  ? 'border-warn/25 bg-warn-soft text-warn'
                                  : 'border-danger/25 bg-danger-soft text-danger'
                              }`}
                            >
                              {sc.displayName} {sc.studentLevel}/{sc.requiredLevel}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="py-3 px-2.5 text-[11px] text-text-muted whitespace-nowrap">
                        <p className="font-medium text-text">{student.hoursPerWeek} h/sem</p>
                        <p>
                          {student.languages
                            .slice(0, 2)
                            .map((l) => `${l.language.slice(0, 2).toUpperCase()} ${l.isNative ? 'Nat' : l.level}`)
                            .join(' · ')}
                        </p>
                      </td>
                      <td className="py-3 px-2.5">
                        <StatusBadge status={application.status} />
                      </td>
                      <td
                        className="py-3 pl-2 pr-3 text-right whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => setDrawerAppId(application.id)}
                          className="rounded-lg border border-gold-border bg-gold-soft px-3 py-1.5 text-xs font-semibold text-text hover:border-gold cursor-pointer whitespace-nowrap"
                        >
                          {t.company.openSheet}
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

      {/* SLIDE-OVER DRAWER: "CV en 1 vistazo" — Full Unmasked Profile + Quick Decision */}
      {activeRow && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-[2px]">
          <div
            role="dialog"
            aria-modal="true"
            className="relative h-full w-full max-w-xl overflow-y-auto border-l border-border bg-surface p-6 pb-16 shadow-2xl space-y-6"
          >
            {/* Top header */}
            <div className="flex items-start justify-between gap-3 border-b border-border pb-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-gold">
                  {t.company.drawerTitle}
                </p>
                <h2 className="mt-0.5 font-academic text-2xl font-bold text-text">
                  {activeRow.student.firstName} {activeRow.student.lastName}
                </h2>
                <p className="text-xs text-text-muted">
                  {activeRow.student.career} ·{' '}
                  {universities.find((u) => u.id === activeRow.student.universityId)?.name ??
                    activeRow.student.universityOther}{' '}
                  ({activeRow.student.country})
                </p>
                <div className="mt-2.5 flex flex-wrap items-center gap-2">
                  <MatchBadge score={activeRow.match.score} label={activeRow.match.label} />
                  <StatusBadge status={activeRow.application.status} />
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDrawerAppId(null)}
                className="rounded-lg p-1.5 text-text-muted hover:bg-surface-subtle hover:text-text cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Direct Contact & CV (Unmasked per student consent) */}
            <div className="rounded-xl border border-gold-border bg-gold-soft/50 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1 text-xs">
                  <p className="flex items-center gap-2 font-medium text-text">
                    <Mail className="h-3.5 w-3.5 text-gold" />
                    <a href={`mailto:${activeRow.student.email}`} className="hover:underline">
                      {activeRow.student.email}
                    </a>
                  </p>
                  <p className="flex items-center gap-2 font-medium text-text">
                    <Phone className="h-3.5 w-3.5 text-gold" />
                    <span>{activeRow.student.phone}</span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => downloadSimulatedCv(activeRow.student)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-navy px-3.5 py-2 text-xs font-semibold text-navy-fg hover:bg-navy-hover cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5 text-gold" />
                  {t.company.downloadCv}
                </button>
              </div>
              <p className="text-xs leading-relaxed text-text border-t border-gold-border/60 pt-2.5">
                {activeRow.student.cvSummary}
              </p>
            </div>

            {/* Availability & Languages Strip */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs">
              <div className="rounded-lg border border-border bg-surface-subtle p-3">
                <p className="text-[10px] font-bold uppercase tracking-wider text-text-muted flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5 text-gold" />
                  Disponibilidad
                </p>
                <p className="mt-1 font-semibold text-text">
                  {activeRow.student.availableFrom} → {activeRow.student.availableTo}
                </p>
                <p className="text-text-muted">
                  {activeRow.student.hoursPerWeek} h/sem ·{' '}
                  {activeRow.student.modalities.map((m) => t.modalities[m]).join(', ')}
                </p>
              </div>
              <div className="rounded-lg border border-border bg-surface-subtle p-3">
                <p className="text-[10px] font-bold uppercase tracking-wider text-text-muted flex items-center gap-1">
                  <Globe className="h-3.5 w-3.5 text-gold" />
                  {t.onboarding.languages}
                </p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {activeRow.student.languages.map((l, i) => (
                    <span
                      key={i}
                      className="rounded border border-border bg-surface px-2 py-0.5 text-[11px] font-medium text-text"
                    >
                      {l.language}: <strong>{l.isNative ? t.onboarding.native : l.level}</strong>
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Visual 1-10 Comparison: Required vs. Has */}
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-text-muted">
                {t.company.skillCompareTitle}
              </h3>
              <div className="mt-3 space-y-3.5">
                {activeRow.match.skillComparisons.map((item) => (
                  <SkillBarCompare key={item.slug} item={item} />
                ))}
              </div>
            </div>

            {/* Extra skills added by student (including custom ones) */}
            {activeRow.match.extraStudentSkills.length > 0 && (
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-text-muted">
                  {t.company.extraSkillsTitle}
                </h3>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {activeRow.match.extraStudentSkills.map((s) => (
                    <span
                      key={s.slug}
                      className="rounded-full border border-border bg-surface-subtle px-3 py-1 text-xs font-medium text-text"
                    >
                      {s.displayName} · <strong className="text-gold">{s.level}/10</strong>
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Existing company feedback if already decided */}
            {activeRow.application.companyFeedbackText && (
              <div className="rounded-xl border border-border bg-surface-subtle p-4 space-y-1.5">
                <p className="text-xs font-bold text-text">Feedback enviado</p>
                <p className="text-xs leading-relaxed text-text-muted">
                  {activeRow.application.companyFeedbackText}
                </p>
              </div>
            )}

            {/* 3 Clear Decision Buttons */}
            <div className="border-t border-border pt-4 space-y-2.5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-text-muted">
                {t.company.decisionTitle}
              </h3>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <button
                  type="button"
                  onClick={() => openDecisionModal(activeRow.application.id, 'ok')}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-success px-3 py-2.5 text-xs font-semibold text-white hover:opacity-90 cursor-pointer"
                >
                  <ThumbsUp className="h-3.5 w-3.5" />
                  {t.company.btnOk}
                </button>
                <button
                  type="button"
                  onClick={() => openDecisionModal(activeRow.application.id, 'micro_test')}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-gold-border bg-gold-soft px-3 py-2.5 text-xs font-semibold text-text hover:border-gold cursor-pointer"
                >
                  <MessageSquare className="h-3.5 w-3.5 text-gold" />
                  {t.company.btnMicroTest}
                </button>
                <button
                  type="button"
                  onClick={() => openDecisionModal(activeRow.application.id, 'discarded')}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-danger/30 bg-danger-soft px-3 py-2.5 text-xs font-semibold text-danger hover:border-danger cursor-pointer"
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
            className="w-full max-w-lg rounded-2xl border border-border bg-surface p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-start justify-between gap-2">
              <h2 className="font-academic text-xl font-bold text-text">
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
              <div className="space-y-2">
                <p className="text-xs font-semibold text-text-muted">{t.company.selectReasons} *</p>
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
                        className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                          active
                            ? decisionModal.decision === 'ok'
                              ? 'border-success bg-success-soft text-success font-semibold'
                              : 'border-danger bg-danger-soft text-danger font-semibold'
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
              <label className="block text-xs font-semibold text-text-muted">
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
                className="w-full rounded-xl border border-border bg-surface-subtle p-3 text-xs text-text focus:border-gold focus:outline-none"
              />
              <div className="flex items-center justify-between text-[11px] text-text-muted">
                <span>
                  {isV2Direct
                    ? 'Modo V2: este feedback llegará directo al estudiante.'
                    : 'Modo V1: este feedback llega a Lisandro para comunicarlo al estudiante.'}
                </span>
                <span>{feedbackText.trim().length} / 15+</span>
              </div>
            </div>

            {/* Direct interview scheduling in V2 mode */}
            {isV2Direct && decisionModal.decision === 'ok' && (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 rounded-xl border border-gold-border bg-gold-soft p-3.5">
                <div>
                  <label className="block text-[11px] font-semibold text-text">
                    {t.company.directInterviewLabel}
                  </label>
                  <input
                    type="datetime-local"
                    value={directInterviewAt}
                    onChange={(e) => setDirectInterviewAt(e.target.value)}
                    className="mt-1 w-full rounded-md border border-border bg-surface px-2.5 py-1.5 text-xs text-text"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-text">
                    {t.company.directInterviewLink}
                  </label>
                  <input
                    type="url"
                    value={directInterviewLink}
                    onChange={(e) => setDirectInterviewLink(e.target.value)}
                    className="mt-1 w-full rounded-md border border-border bg-surface px-2.5 py-1.5 text-xs text-text"
                  />
                </div>
              </div>
            )}

            {formError && (
              <p className="rounded-lg bg-danger-soft px-3 py-2 text-xs font-semibold text-danger">
                {formError}
              </p>
            )}

            <div className="flex items-center justify-end gap-2 border-t border-border pt-4">
              <button
                type="button"
                onClick={() => setDecisionModal(null)}
                className="rounded-lg border border-border px-4 py-2 text-xs font-semibold text-text hover:border-gold cursor-pointer"
              >
                {t.company.cancel}
              </button>
              <button
                type="button"
                onClick={handleConfirmDecision}
                className="inline-flex items-center gap-1.5 rounded-lg bg-navy px-5 py-2 text-xs font-semibold text-navy-fg hover:bg-navy-hover cursor-pointer"
              >
                <CheckCircle2 className="h-3.5 w-3.5 text-gold" />
                {t.company.confirmDecision}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SIDE-BY-SIDE COMPARE MODAL (up to 3 candidates) */}
      {compareOpen && compareRows.length >= 2 && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-[2px]">
          <div className="w-full max-w-5xl max-h-[88vh] overflow-y-auto rounded-2xl border border-border bg-surface p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h2 className="font-academic text-xl font-bold text-text">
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

            <div className={`grid grid-cols-1 gap-4 md:grid-cols-${compareRows.length}`}>
              {compareRows.map(({ application, student, match }) => (
                <div
                  key={application.id}
                  className="rounded-xl border border-border bg-surface-subtle p-4 space-y-4"
                >
                  <div>
                    <h3 className="font-academic text-lg font-bold text-text">
                      {student.firstName} {student.lastName}
                    </h3>
                    <p className="text-xs text-text-muted">
                      {student.career} · {student.country}
                    </p>
                    <div className="mt-2">
                      <MatchBadge score={match.score} label={match.label} />
                    </div>
                  </div>

                  <div className="text-xs text-text-muted space-y-0.5">
                    <p>
                      <strong className="text-text">{student.hoursPerWeek} h/sem</strong> ·{' '}
                      {student.availableFrom} → {student.availableTo}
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
                    className="w-full rounded-lg bg-navy py-2 text-xs font-semibold text-navy-fg hover:bg-navy-hover cursor-pointer"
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

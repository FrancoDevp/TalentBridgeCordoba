import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Building2,
  Calendar,
  CheckCheck,
  CheckCircle2,
  Download,
  Eye,
  MessageSquareText,
  Send,
  X,
} from 'lucide-react';
import { PortalLayout } from '../../components/PortalLayout';
import { MatchBadge, StatusBadge } from '../../components/Badges';
import { CandidateSheetDrawer } from '../../components/CandidateSheetDrawer';
import { useApp } from '../../store/AppContext';
import { useI18n } from '../../i18n/I18nContext';
import { calculateMatch } from '../../lib/matching';
import { downloadStudentCvPdf } from '../../lib/cvPdfGenerator';
import { sanitizeSafeUrl } from '../../lib/security';
import { openCustomCvSecurely } from '../../lib/supabaseRepo';

export function AdminInboxPage() {
  const {
    state,
    universities,
    validateApplication,
    validateAllPending,
    requestProfileFix,
    scheduleInterviewByCoord,
    sendFeedbackByCoord,
    confirmPlacement,
  } = useApp();
  const { t, locale } = useI18n();
  const [params, setParams] = useSearchParams();

  const activeTab = params.get('tab') === 'responses' ? 'responses' : 'validation';

  const pendingValidations = state.applications.filter((a) => a.status === 'en_validacion');
  const companyReplies = state.applications.filter(
    (a) =>
      a.status === 'interes_empresa' ||
      a.status === 'descartada_empresa' ||
      a.status === 'entrevista_agendada'
  );
  const readyActionCount = state.applications.filter(
    (a) => a.status === 'interes_empresa' || a.status === 'descartada_empresa'
  ).length;

  const [fixModalAppId, setFixModalAppId] = useState<string | null>(null);
  const [fixNote, setFixNote] = useState('');
  const [inspectAppId, setInspectAppId] = useState<string | null>(null);

  const [sentPopup, setSentPopup] = useState<{
    title: string;
    studentName?: string;
    companyName?: string;
    vacancyTitle?: string;
    bulkCount?: number;
  } | null>(null);

  useEffect(() => {
    if (!sentPopup) return;
    const timer = setTimeout(() => setSentPopup(null), 3900);
    return () => clearTimeout(timer);
  }, [sentPopup]);

  const handleValidateSingle = (appId: string) => {
    const app = state.applications.find((a) => a.id === appId);
    const stu = app ? state.students.find((s) => s.id === app.studentId) : undefined;
    const vac = app ? state.vacancies.find((v) => v.id === app.vacancyId) : undefined;
    const comp = vac ? state.companies.find((c) => c.id === vac.companyId) : undefined;

    validateApplication(appId);
    setSentPopup({
      title: 'Solicitud validada y enviada',
      studentName: stu ? `${stu.firstName} ${stu.lastName}` : 'El postulante',
      companyName: comp?.name ?? 'la empresa',
      vacancyTitle: vac?.title ?? 'la vacante',
    });
  };

  const handleValidateAll = () => {
    const count = pendingValidations.length;
    if (count === 0) return;
    validateAllPending();
    setSentPopup({
      title: `${count} solicitudes validadas y enviadas`,
      bulkCount: count,
    });
  };

  const [interviewModalAppId, setInterviewModalAppId] = useState<string | null>(null);
  const [interviewAt, setInterviewAt] = useState('2026-08-28T15:00');
  const [interviewLink, setInterviewLink] = useState('https://meet.google.com/study-cba-entrevista');
  const [interviewNote, setInterviewNote] = useState('');

  const [feedbackModalAppId, setFeedbackModalAppId] = useState<string | null>(null);
  const [feedbackDraft, setFeedbackDraft] = useState('');

  useEffect(() => {
    if (!fixModalAppId && !interviewModalAppId && !feedbackModalAppId && !sentPopup) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (fixModalAppId) setFixModalAppId(null);
        else if (interviewModalAppId) setInterviewModalAppId(null);
        else if (feedbackModalAppId) setFeedbackModalAppId(null);
        else if (sentPopup) setSentPopup(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [fixModalAppId, interviewModalAppId, feedbackModalAppId, sentPopup]);

  const openFeedbackRelay = (appId: string, defaultText: string) => {
    setFeedbackModalAppId(appId);
    setFeedbackDraft(defaultText);
  };

  return (
    <PortalLayout role="admin">
      <div className="space-y-8">
        {/* Clean Header */}
        <div className="border-b border-border pb-6 space-y-1">
          <h1 className="font-academic text-2xl font-medium tracking-tight text-text sm:text-3xl">
            {t.admin.inboxTitle}
          </h1>
          <p className="text-sm text-text-muted max-w-[62ch]">{t.admin.inboxSubtitle}</p>
        </div>

        {/* Unified 3-column hairline metric strip */}
        <div className="grid grid-cols-1 gap-y-4 border-b border-border pb-6 sm:grid-cols-3 sm:divide-x sm:divide-border">
          <div className="sm:pr-6">
            <p className="text-xs font-medium text-text-muted">{t.admin.kpiToValidate}</p>
            <div className="mt-1 flex items-baseline gap-2.5">
              <span className="font-academic tabular-nums-clean text-3xl font-medium text-text">
                {pendingValidations.length}
              </span>
              <span className="text-xs font-medium text-gold">En espera de revisión</span>
            </div>
          </div>

          <div className="sm:px-6">
            <p className="text-xs font-medium text-text-muted">{t.admin.kpiCompanyReplies}</p>
            <div className="mt-1 flex items-baseline gap-2.5">
              <span className="font-academic tabular-nums-clean text-3xl font-medium text-text">
                {companyReplies.length}
              </span>
              <span className="text-xs text-text-muted">OK y descartes</span>
            </div>
          </div>

          <div className="sm:pl-6">
            <p className="text-xs font-medium text-text-muted">{t.admin.kpiReadyAction}</p>
            <div className="mt-1 flex items-baseline gap-2.5">
              <span className="font-academic tabular-nums-clean text-3xl font-medium text-gold">
                {readyActionCount}
              </span>
              <span className="text-xs text-warn font-medium">Requieren acción</span>
            </div>
          </div>
        </div>

        {/* Connected Segmented Tabs + Bulk Action */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div
            role="tablist"
            aria-label="Cola operativa"
            className="inline-flex max-w-full flex-wrap items-center rounded-lg border border-border bg-surface p-1 text-xs font-medium"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'validation'}
              onClick={() => setParams({ tab: 'validation' })}
              className={`tabular-nums-clean rounded-md px-4 py-1.5 transition-colors duration-200 cursor-pointer ${
                activeTab === 'validation'
                  ? 'bg-navy text-navy-fg'
                  : 'text-text-muted hover:text-text'
              }`}
            >
              {t.admin.tabValidation} ({pendingValidations.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'responses'}
              onClick={() => setParams({ tab: 'responses' })}
              className={`tabular-nums-clean rounded-md px-4 py-1.5 transition-colors duration-200 cursor-pointer ${
                activeTab === 'responses'
                  ? 'bg-navy text-navy-fg'
                  : 'text-text-muted hover:text-text'
              }`}
            >
              {t.admin.tabResponses} ({companyReplies.length})
            </button>
          </div>

          {activeTab === 'validation' && pendingValidations.length > 1 && (
            <button
              type="button"
              onClick={handleValidateAll}
              className="inline-flex items-center gap-1.5 rounded-lg border border-gold-border bg-surface px-4 py-2 text-xs font-medium text-text hover:border-gold transition-colors duration-200 cursor-pointer"
            >
              <CheckCheck className="h-4 w-4 text-gold" />
              {t.admin.approveAll} ({pendingValidations.length})
            </button>
          )}
        </div>

        {/* TAB 1: Validation Queue */}
        {activeTab === 'validation' && (
          <div className="space-y-4">
            {pendingValidations.length === 0 ? (
              <p className="py-12 text-center text-sm text-text-muted">{t.common.noItems}</p>
            ) : (
              <div className="space-y-5">
                {pendingValidations.map((app) => {
                  const student = state.students.find((s) => s.id === app.studentId);
                  const vacancy = state.vacancies.find((v) => v.id === app.vacancyId);
                  const company = state.companies.find((c) => c.id === vacancy?.companyId);
                  if (!student || !vacancy) return null;
                  const match = calculateMatch(student, vacancy);
                  const uni = universities.find((u) => u.id === student.universityId);

                  return (
                    <article
                      key={app.id}
                      className="rounded-2xl border border-border bg-surface p-6 shadow-xs space-y-4 hover:border-gold-border transition-colors duration-200"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div className="space-y-1">
                          <p className="text-xs font-medium text-gold">
                            {company?.name} · {vacancy.title}
                          </p>
                          <h2 className="font-academic text-lg font-medium text-text">
                            {student.firstName} {student.lastName}{' '}
                            <span className="font-sans text-xs font-normal text-text-muted">
                              ({student.country})
                            </span>
                          </h2>
                          <p className="text-xs text-text-muted flex flex-wrap items-center gap-2">
                            <span>
                              {student.career} · {uni?.shortName ?? student.universityOther} ·
                            </span>
                            {student.customCvDataUrl && student.customCvFilename && (
                              <button
                                type="button"
                                onClick={() =>
                                  void openCustomCvSecurely(
                                    student.customCvDataUrl,
                                    student.customCvFilename || 'CV.pdf'
                                  )
                                }
                                className="inline-flex items-center gap-1 font-medium text-gold underline decoration-gold-border underline-offset-2 hover:text-text cursor-pointer"
                              >
                                <Download className="h-3 w-3" />
                                CV adjunto: {student.customCvFilename}
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() =>
                                void downloadStudentCvPdf({ student, universities, locale })
                              }
                              className="inline-flex items-center gap-1 font-medium text-text underline decoration-gold-border underline-offset-2 hover:text-gold cursor-pointer"
                            >
                              <Download className="h-3 w-3 text-gold" />
                              Ficha PDF
                            </button>
                          </p>
                        </div>
                        <MatchBadge score={match.score} label={match.label} />
                      </div>

                      {/* Clean typographic skills list */}
                      <p className="tabular-nums-clean text-xs leading-6 text-text">
                        {student.skills.map((s, idx) => (
                          <span key={s.slug}>
                            {s.displayName}{' '}
                            <strong className="font-medium text-gold">{s.level}/10</strong>
                            {idx < student.skills.length - 1 && (
                              <span aria-hidden="true" className="mx-2 text-border-strong">·</span>
                            )}
                          </span>
                        ))}
                      </p>

                      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
                        <span className="text-xs text-success font-medium">
                          ✓ Consentimiento de datos aceptado (visible completo para empresa)
                        </span>
                        <div className="flex flex-wrap items-center gap-2.5">
                          <button
                            type="button"
                            onClick={() => setInspectAppId(app.id)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-gold-border bg-surface px-3.5 py-2 text-xs font-medium text-text hover:border-gold transition-colors duration-200 cursor-pointer"
                          >
                            <Eye className="h-3.5 w-3.5 text-gold" />
                            Ver ficha completa
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setFixModalAppId(app.id);
                              setFixNote('');
                            }}
                            className="px-2 py-2 text-xs font-medium text-text-muted hover:text-warn transition-colors duration-200 cursor-pointer"
                          >
                            {t.admin.requestFix}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleValidateSingle(app.id)}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-navy px-4 py-2 text-xs font-medium text-navy-fg hover:bg-navy-hover transition-colors duration-200 cursor-pointer"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            {t.admin.validateAndSend}
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: Company Responses (hairline-separated list) */}
        {activeTab === 'responses' && (
          <div>
            {companyReplies.length === 0 ? (
              <p className="py-12 text-center text-sm text-text-muted">{t.common.noItems}</p>
            ) : (
              <div className="space-y-5">
                {companyReplies.map((app) => {
                  const student = state.students.find((s) => s.id === app.studentId);
                  const vacancy = state.vacancies.find((v) => v.id === app.vacancyId);
                  const company = state.companies.find((c) => c.id === vacancy?.companyId);
                  if (!student || !vacancy) return null;

                  return (
                    <article
                      key={app.id}
                      className="rounded-2xl border border-border bg-surface p-6 shadow-xs space-y-4 hover:border-gold-border transition-colors duration-200"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div className="space-y-1">
                          <p className="text-xs font-medium text-gold">
                            {company?.name} · {vacancy.title}
                          </p>
                          <h2 className="font-academic text-lg font-medium text-text">
                            {student.firstName} {student.lastName}
                          </h2>
                          <p className="tabular-nums-clean text-xs text-text-muted">
                            {student.email} · {student.phone}
                          </p>
                        </div>
                        <StatusBadge status={app.status} />
                      </div>

                      {app.companyFeedbackText && (
                        <div className="border-l-2 border-gold pl-4 space-y-1.5">
                          <p className="text-xs font-medium text-gold flex items-center gap-1.5">
                            <MessageSquareText className="h-3.5 w-3.5" />
                            Feedback de {company?.name}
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
                            {app.companyFeedbackText}
                          </p>
                        </div>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4">
                        <button
                          type="button"
                          onClick={() => setInspectAppId(app.id)}
                          className="inline-flex items-center gap-1.5 text-xs font-medium text-text hover:text-gold transition-colors duration-200 cursor-pointer"
                        >
                          <Eye className="h-3.5 w-3.5 text-gold" />
                          Ver ficha completa
                        </button>
                        <div className="flex flex-wrap items-center gap-2">
                        {app.status === 'interes_empresa' && (
                          <button
                            type="button"
                            onClick={() => {
                              setInterviewModalAppId(app.id);
                              setInterviewNote(app.companyFeedbackText ?? '');
                            }}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-navy px-4 py-2 text-xs font-medium text-navy-fg hover:bg-navy-hover transition-colors duration-200 cursor-pointer"
                          >
                            <Calendar className="h-3.5 w-3.5" />
                            {t.admin.scheduleInterview}
                          </button>
                        )}

                        {app.status === 'descartada_empresa' && (
                          <button
                            type="button"
                            onClick={() =>
                              openFeedbackRelay(app.id, app.companyFeedbackText ?? '')
                            }
                            className="inline-flex items-center gap-1.5 rounded-lg bg-navy px-4 py-2 text-xs font-medium text-navy-fg hover:bg-navy-hover transition-colors duration-200 cursor-pointer"
                          >
                            <Send className="h-3.5 w-3.5" />
                            {t.admin.sendFeedbackToStudent}
                          </button>
                        )}

                        {app.status === 'entrevista_agendada' && (
                          <button
                            type="button"
                            onClick={() => confirmPlacement(app.id)}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-success px-4 py-2 text-xs font-medium text-white hover:opacity-90 transition-opacity duration-200 cursor-pointer"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Confirmar vinculación / convenio
                          </button>
                        )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Full Candidate Validation Sheet (Identical to what Companies see) */}
      {inspectAppId &&
        (() => {
          const app = state.applications.find((a) => a.id === inspectAppId);
          const student = app ? state.students.find((s) => s.id === app.studentId) : undefined;
          const vacancy = app ? state.vacancies.find((v) => v.id === app.vacancyId) : undefined;
          const company = vacancy
            ? state.companies.find((c) => c.id === vacancy.companyId)
            : undefined;
          if (!app || !student || !vacancy) return null;
          const match = calculateMatch(student, vacancy);

          return (
            <CandidateSheetDrawer
              student={student}
              application={app}
              vacancy={vacancy}
              companyName={company?.name}
              match={match}
              universities={universities}
              subtitleLabel="Validación completa de ficha (vista idéntica a Empresa)"
              onClose={() => setInspectAppId(null)}
              footer={
                app.status === 'en_validacion' ? (
                  <div className="space-y-2.5">
                    <p className="text-xs font-medium text-text-muted">
                      Acción de validación (Coordinación)
                    </p>
                    <div className="flex flex-wrap items-center justify-end gap-2.5">
                      <button
                        type="button"
                        onClick={() => {
                          setInspectAppId(null);
                          setFixModalAppId(app.id);
                          setFixNote('');
                        }}
                        className="rounded-lg border border-border-strong px-4 py-2.5 text-xs font-medium text-text hover:border-warn hover:text-warn transition-colors duration-200 cursor-pointer"
                      >
                        {t.admin.requestFix}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setInspectAppId(null);
                          handleValidateSingle(app.id);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-navy px-5 py-2.5 text-xs font-medium text-navy-fg hover:bg-navy-hover transition-colors duration-200 cursor-pointer"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {t.admin.validateAndSend}
                      </button>
                    </div>
                  </div>
                ) : undefined
              }
            />
          );
        })()}

      {/* Animated Confirmation Pop-up when Lisandro validates & sends to Company */}
      {sentPopup && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
          onClick={() => setSentPopup(null)}
        >
          <div
            role="status"
            aria-live="polite"
            onClick={(e) => e.stopPropagation()}
            className="tb-animate-pop relative w-full max-w-md overflow-hidden rounded-2xl border border-gold-border bg-surface p-7 text-center shadow-2xl space-y-4"
          >
            <button
              type="button"
              onClick={() => setSentPopup(null)}
              aria-label={t.common.close}
              className="absolute right-4 top-4 rounded-md p-1 text-text-muted hover:text-text cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>

            {/* Animated Checkmark Seal with Halo Pulse */}
            <div className="relative mx-auto flex h-16 w-16 items-center justify-center">
              <span
                aria-hidden="true"
                className="tb-animate-ring absolute inset-0 rounded-full border-2 border-gold/70 bg-success-soft"
              />
              <div className="relative flex h-16 w-16 items-center justify-center rounded-full border-2 border-success bg-success-soft">
                <svg
                  width="32"
                  height="32"
                  viewBox="0 0 32 32"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  aria-hidden="true"
                >
                  <path
                    d="M8.5 16.5L13.8 21.8L24 10.8"
                    className="tb-animate-check stroke-success"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
            </div>

            <div className="space-y-1.5">
              <h3 className="font-academic text-xl font-medium text-text">{sentPopup.title}</h3>
              {sentPopup.bulkCount ? (
                <p className="text-sm leading-relaxed text-text-muted">
                  Las <strong className="font-medium text-text">{sentPopup.bulkCount}</strong>{' '}
                  postulaciones fueron validadas y enviadas a sus respectivas empresas para esperar
                  su veredicto.
                </p>
              ) : (
                <p className="text-sm leading-relaxed text-text-muted">
                  La ficha completa de{' '}
                  <strong className="font-medium text-text">{sentPopup.studentName}</strong> ya fue
                  enviada a{' '}
                  <strong className="font-medium text-text">{sentPopup.companyName}</strong> para{' '}
                  <span className="text-text">{sentPopup.vacancyTitle}</span>.
                </p>
              )}
            </div>

            {!sentPopup.bulkCount && (
              <div className="inline-flex items-center gap-2 rounded-lg border border-border bg-surface-subtle px-3.5 py-2 text-xs text-text-muted">
                <Building2 className="h-3.5 w-3.5 text-gold shrink-0" />
                <span>La empresa ya puede revisar el perfil completo y enviar su veredicto.</span>
              </div>
            )}

            <div className="pt-1">
              <button
                type="button"
                onClick={() => setSentPopup(null)}
                className="rounded-lg bg-navy px-6 py-2.5 text-xs font-medium text-navy-fg hover:bg-navy-hover transition-colors duration-200 cursor-pointer"
              >
                Entendido
              </button>
            </div>

            {/* Subtle auto-dismiss progress bar */}
            <div className="absolute bottom-0 left-0 right-0 h-1 bg-surface-subtle">
              <div className="tb-animate-drain h-full w-full bg-gold" />
            </div>
          </div>
        </div>
      )}

      {/* Modal: Request Profile Fix */}
      {fixModalAppId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4">
          <div
            role="dialog"
            aria-modal="true"
            className="w-full max-w-md rounded-2xl border border-border bg-surface p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-academic text-lg font-medium text-text">{t.admin.requestFix}</h3>
              <button
                type="button"
                onClick={() => setFixModalAppId(null)}
                aria-label={t.common.close}
                className="text-text-muted hover:text-text cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <textarea
              rows={3}
              value={fixNote}
              onChange={(e) => setFixNote(e.target.value)}
              placeholder="Indicá qué dato o habilidad necesita completar/ajustar el estudiante..."
              className="w-full rounded-lg border border-border bg-surface-subtle p-3 text-sm text-text"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setFixModalAppId(null)}
                className="rounded-lg border border-border px-3.5 py-2 text-xs font-medium text-text cursor-pointer"
              >
                {t.company.cancel}
              </button>
              <button
                type="button"
                disabled={fixNote.trim().length < 5}
                onClick={() => {
                  requestProfileFix(fixModalAppId, fixNote.trim());
                  setFixModalAppId(null);
                }}
                className="rounded-lg bg-navy px-4 py-2 text-xs font-medium text-navy-fg disabled:opacity-40 cursor-pointer"
              >
                Enviar solicitud
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Schedule Interview */}
      {interviewModalAppId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4">
          <div
            role="dialog"
            aria-modal="true"
            className="w-full max-w-md rounded-2xl border border-border bg-surface p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-academic text-lg font-medium text-text">
                {t.admin.scheduleInterview}
              </h3>
              <button
                type="button"
                onClick={() => setInterviewModalAppId(null)}
                aria-label={t.common.close}
                className="text-text-muted hover:text-text cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-medium text-text-muted">Fecha y hora</label>
                <input
                  type="datetime-local"
                  value={interviewAt}
                  onChange={(e) => setInterviewAt(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-border bg-surface-subtle px-3 py-2 text-text"
                />
              </div>
              <div>
                <label className="block font-medium text-text-muted">Enlace de reunión</label>
                <input
                  type="url"
                  value={interviewLink}
                  onChange={(e) => setInterviewLink(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-border bg-surface-subtle px-3 py-2 text-text"
                />
              </div>
              <div>
                <label className="block font-medium text-text-muted">
                  Mensaje / feedback para el estudiante (notifica también a RRI)
                </label>
                <textarea
                  rows={3}
                  value={interviewNote}
                  onChange={(e) => setInterviewNote(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-border bg-surface-subtle p-2.5 text-sm text-text"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setInterviewModalAppId(null)}
                className="rounded-lg border border-border px-3.5 py-2 text-xs font-medium text-text cursor-pointer"
              >
                {t.company.cancel}
              </button>
              <button
                type="button"
                disabled={
                  !interviewAt ||
                  Number.isNaN(new Date(interviewAt).getTime()) ||
                  (Boolean(interviewLink.trim()) && !sanitizeSafeUrl(interviewLink))
                }
                onClick={() => {
                  const parsed = new Date(interviewAt);
                  if (Number.isNaN(parsed.getTime())) return;
                  scheduleInterviewByCoord({
                    applicationId: interviewModalAppId,
                    interviewAt: parsed.toISOString(),
                    interviewLink,
                    note: interviewNote,
                  });
                  setInterviewModalAppId(null);
                }}
                className="rounded-lg bg-navy px-4 py-2 text-xs font-medium text-navy-fg disabled:opacity-40 cursor-pointer"
              >
                Confirmar y notificar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Send Feedback to Student */}
      {feedbackModalAppId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4">
          <div
            role="dialog"
            aria-modal="true"
            className="w-full max-w-md rounded-2xl border border-border bg-surface p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-academic text-lg font-medium text-text">
                {t.admin.sendFeedbackToStudent}
              </h3>
              <button
                type="button"
                onClick={() => setFeedbackModalAppId(null)}
                aria-label={t.common.close}
                className="text-text-muted hover:text-text cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-xs text-text-muted">
              Podés editar o complementar la devolución de la empresa antes de enviarla al estudiante.
            </p>
            <textarea
              rows={4}
              value={feedbackDraft}
              onChange={(e) => setFeedbackDraft(e.target.value)}
              className="w-full rounded-lg border border-border bg-surface-subtle p-3 text-sm text-text"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setFeedbackModalAppId(null)}
                className="rounded-lg border border-border px-3.5 py-2 text-xs font-medium text-text cursor-pointer"
              >
                {t.company.cancel}
              </button>
              <button
                type="button"
                disabled={feedbackDraft.trim().length < 5}
                onClick={() => {
                  sendFeedbackByCoord(feedbackModalAppId, feedbackDraft.trim());
                  setFeedbackModalAppId(null);
                }}
                className="rounded-lg bg-navy px-4 py-2 text-xs font-medium text-navy-fg disabled:opacity-40 cursor-pointer"
              >
                Enviar devolución
              </button>
            </div>
          </div>
        </div>
      )}
    </PortalLayout>
  );
}

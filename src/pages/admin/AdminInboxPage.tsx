import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Calendar,
  CheckCheck,
  CheckCircle2,
  MessageSquareText,
  Send,
  ToggleLeft,
  ToggleRight,
  X,
} from 'lucide-react';
import { PortalLayout } from '../../components/PortalLayout';
import { MatchBadge, StatusBadge } from '../../components/Badges';
import { useApp } from '../../store/AppContext';
import { useI18n } from '../../i18n/I18nContext';
import { calculateMatch } from '../../lib/matching';

export function AdminInboxPage() {
  const {
    state,
    universities,
    toggleWorkflowMode,
    validateApplication,
    validateAllPending,
    requestProfileFix,
    scheduleInterviewByCoord,
    sendFeedbackByCoord,
    confirmPlacement,
  } = useApp();
  const { t } = useI18n();
  const [params, setParams] = useSearchParams();

  const activeTab = params.get('tab') === 'responses' ? 'responses' : 'validation';
  const isV1 = state.workflowConfig.requireCoordinatorValidation;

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

  // Modals for Lisandro's quick actions
  const [fixModalAppId, setFixModalAppId] = useState<string | null>(null);
  const [fixNote, setFixNote] = useState('');

  const [interviewModalAppId, setInterviewModalAppId] = useState<string | null>(null);
  const [interviewAt, setInterviewAt] = useState('2026-08-28T15:00');
  const [interviewLink, setInterviewLink] = useState('https://meet.google.com/study-cba-entrevista');
  const [interviewNote, setInterviewNote] = useState('');

  const [feedbackModalAppId, setFeedbackModalAppId] = useState<string | null>(null);
  const [feedbackDraft, setFeedbackDraft] = useState('');

  const openFeedbackRelay = (appId: string, defaultText: string) => {
    setFeedbackModalAppId(appId);
    setFeedbackDraft(defaultText);
  };

  return (
    <PortalLayout role="admin">
      <div className="space-y-6">
        {/* Clean Header + Workflow Switch */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-academic text-2xl font-bold text-text sm:text-3xl">
              {t.admin.inboxTitle}
            </h1>
            <p className="mt-1 text-sm text-text-muted">{t.admin.inboxSubtitle}</p>
          </div>

          <button
            type="button"
            onClick={toggleWorkflowMode}
            className="inline-flex items-center gap-2 rounded-lg border border-gold-border bg-gold-soft px-3.5 py-2 text-xs font-semibold text-text hover:border-gold cursor-pointer self-start"
          >
            {isV1 ? (
              <ToggleLeft className="h-4 w-4 text-gold" />
            ) : (
              <ToggleRight className="h-4 w-4 text-success" />
            )}
            <span>{isV1 ? t.nav.workflowV1 : t.nav.workflowV2}</span>
          </button>
        </div>

        {/* ONLY 3 Compact Actionable Counters above the fold */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-gold-border bg-surface p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-text-muted">{t.admin.kpiToValidate}</p>
              <p className="mt-1 font-academic text-3xl font-bold text-text">
                {pendingValidations.length}
              </p>
            </div>
            <span className="rounded-lg bg-gold-soft px-2.5 py-1 text-xs font-bold text-gold">
              {isV1 ? 'Activo' : 'V2 Omitido'}
            </span>
          </div>

          <div className="rounded-xl border border-border bg-surface p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-text-muted">{t.admin.kpiCompanyReplies}</p>
              <p className="mt-1 font-academic text-3xl font-bold text-text">
                {companyReplies.length}
              </p>
            </div>
            <span className="rounded-lg bg-surface-subtle px-2.5 py-1 text-xs font-semibold text-text-muted">
              OK / Desc.
            </span>
          </div>

          <div className="rounded-xl border border-border bg-surface p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-text-muted">{t.admin.kpiReadyAction}</p>
              <p className="mt-1 font-academic text-3xl font-bold text-gold">{readyActionCount}</p>
            </div>
            <span className="rounded-lg bg-warn-soft px-2.5 py-1 text-xs font-semibold text-warn">
              Pendiente
            </span>
          </div>
        </div>

        {/* Section Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setParams({ tab: 'validation' })}
              className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                activeTab === 'validation'
                  ? 'bg-navy text-navy-fg'
                  : 'border border-border bg-surface text-text-muted hover:text-text'
              }`}
            >
              {t.admin.tabValidation} ({pendingValidations.length})
            </button>
            <button
              type="button"
              onClick={() => setParams({ tab: 'responses' })}
              className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                activeTab === 'responses'
                  ? 'bg-navy text-navy-fg'
                  : 'border border-border bg-surface text-text-muted hover:text-text'
              }`}
            >
              {t.admin.tabResponses} ({companyReplies.length})
            </button>
          </div>

          {activeTab === 'validation' && pendingValidations.length > 1 && (
            <button
              type="button"
              onClick={validateAllPending}
              className="inline-flex items-center gap-1.5 rounded-lg border border-gold-border bg-gold-soft px-3.5 py-2 text-xs font-semibold text-text hover:border-gold cursor-pointer"
            >
              <CheckCheck className="h-4 w-4 text-gold" />
              {t.admin.approveAll} ({pendingValidations.length})
            </button>
          )}
        </div>

        {/* TAB 1: Validation Queue */}
        {activeTab === 'validation' && (
          <div className="space-y-3">
            {!isV1 && (
              <div className="rounded-xl border border-success/30 bg-success-soft p-4 text-xs text-success font-medium">
                Modo V2 Directo activo: las nuevas postulaciones se envían automáticamente a la empresa sin validación previa de Coordinación.
              </div>
            )}

            {pendingValidations.length === 0 ? (
              <div className="rounded-xl border border-border bg-surface p-8 text-center text-sm text-text-muted">
                {t.common.noItems}
              </div>
            ) : (
              pendingValidations.map((app) => {
                const student = state.students.find((s) => s.id === app.studentId);
                const vacancy = state.vacancies.find((v) => v.id === app.vacancyId);
                const company = state.companies.find((c) => c.id === vacancy?.companyId);
                if (!student || !vacancy) return null;
                const match = calculateMatch(student, vacancy);
                const uni = universities.find((u) => u.id === student.universityId);

                return (
                  <div
                    key={app.id}
                    className="rounded-xl border border-border bg-surface p-5 shadow-xs space-y-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="text-xs font-semibold text-gold">
                          {company?.name} · {vacancy.title}
                        </p>
                        <h2 className="mt-0.5 font-academic text-lg font-bold text-text">
                          {student.firstName} {student.lastName}{' '}
                          <span className="font-sans text-xs font-normal text-text-muted">
                            ({student.country})
                          </span>
                        </h2>
                        <p className="text-xs text-text-muted">
                          {student.career} · {uni?.shortName ?? student.universityOther} · CV:{' '}
                          <strong className="text-text">{student.cvFilename}</strong>
                        </p>
                      </div>
                      <MatchBadge score={match.score} label={match.label} />
                    </div>

                    {/* Skills snapshot */}
                    <div className="flex flex-wrap gap-1.5">
                      {student.skills.map((s) => (
                        <span
                          key={s.slug}
                          className="rounded-md border border-border bg-surface-subtle px-2 py-0.5 text-[11px] font-medium text-text"
                        >
                          {s.displayName}: <strong className="text-gold">{s.level}/10</strong>
                        </span>
                      ))}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3.5">
                      <span className="text-[11px] text-success font-medium">
                        ✓ Consentimiento de datos aceptado (visible completo para empresa)
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setFixModalAppId(app.id);
                            setFixNote('');
                          }}
                          className="rounded-lg border border-border px-3 py-1.5 text-xs font-semibold text-text-muted hover:border-warn hover:text-warn cursor-pointer"
                        >
                          {t.admin.requestFix}
                        </button>
                        <button
                          type="button"
                          onClick={() => validateApplication(app.id)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-navy px-4 py-1.5 text-xs font-semibold text-navy-fg hover:bg-navy-hover cursor-pointer"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5 text-gold" />
                          {t.admin.validateAndSend}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* TAB 2: Company Responses (Relay Feedback / Schedule Interviews) */}
        {activeTab === 'responses' && (
          <div className="space-y-3">
            {companyReplies.length === 0 ? (
              <div className="rounded-xl border border-border bg-surface p-8 text-center text-sm text-text-muted">
                {t.common.noItems}
              </div>
            ) : (
              companyReplies.map((app) => {
                const student = state.students.find((s) => s.id === app.studentId);
                const vacancy = state.vacancies.find((v) => v.id === app.vacancyId);
                const company = state.companies.find((c) => c.id === vacancy?.companyId);
                if (!student || !vacancy) return null;

                return (
                  <div
                    key={app.id}
                    className="rounded-xl border border-border bg-surface p-5 shadow-xs space-y-3.5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="text-xs font-semibold text-gold">
                          {company?.name} · {vacancy.title}
                        </p>
                        <h2 className="mt-0.5 font-academic text-lg font-bold text-text">
                          {student.firstName} {student.lastName}
                        </h2>
                        <p className="text-xs text-text-muted">
                          {student.email} · {student.phone}
                        </p>
                      </div>
                      <StatusBadge status={app.status} />
                    </div>

                    {app.companyFeedbackText && (
                      <div className="rounded-xl border border-border bg-surface-subtle p-3.5 space-y-1.5">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-text-muted flex items-center gap-1.5">
                          <MessageSquareText className="h-3.5 w-3.5 text-gold" />
                          Feedback de {company?.name}
                        </p>
                        {app.feedbackReasons.length > 0 && (
                          <div className="flex flex-wrap gap-1.5">
                            {app.feedbackReasons.map((r) => (
                              <span
                                key={r}
                                className="rounded border border-border bg-surface px-2 py-0.5 text-[11px] font-medium text-text"
                              >
                                {(t.feedbackPositive as Record<string, string>)[r] ||
                                  (t.feedbackNegative as Record<string, string>)[r] ||
                                  r}
                              </span>
                            ))}
                          </div>
                        )}
                        <p className="text-xs leading-relaxed text-text">
                          {app.companyFeedbackText}
                        </p>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border pt-3">
                      {app.status === 'interes_empresa' && (
                        <button
                          type="button"
                          onClick={() => {
                            setInterviewModalAppId(app.id);
                            setInterviewNote(app.companyFeedbackText ?? '');
                          }}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-navy px-4 py-2 text-xs font-semibold text-navy-fg hover:bg-navy-hover cursor-pointer"
                        >
                          <Calendar className="h-3.5 w-3.5 text-gold" />
                          {t.admin.scheduleInterview}
                        </button>
                      )}

                      {app.status === 'descartada_empresa' && (
                        <button
                          type="button"
                          onClick={() =>
                            openFeedbackRelay(app.id, app.companyFeedbackText ?? '')
                          }
                          className="inline-flex items-center gap-1.5 rounded-lg bg-navy px-4 py-2 text-xs font-semibold text-navy-fg hover:bg-navy-hover cursor-pointer"
                        >
                          <Send className="h-3.5 w-3.5 text-gold" />
                          {t.admin.sendFeedbackToStudent}
                        </button>
                      )}

                      {app.status === 'entrevista_agendada' && (
                        <button
                          type="button"
                          onClick={() => confirmPlacement(app.id)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-success px-4 py-2 text-xs font-semibold text-white hover:opacity-90 cursor-pointer"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Confirmar vinculación / convenio
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>

      {/* Modal: Request Profile Fix */}
      {fixModalAppId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4">
          <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-academic text-lg font-bold text-text">{t.admin.requestFix}</h3>
              <button
                type="button"
                onClick={() => setFixModalAppId(null)}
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
              className="w-full rounded-lg border border-border bg-surface-subtle p-3 text-xs text-text"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setFixModalAppId(null)}
                className="rounded-lg border border-border px-3 py-1.5 text-xs font-semibold text-text cursor-pointer"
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
                className="rounded-lg bg-navy px-4 py-1.5 text-xs font-semibold text-navy-fg disabled:opacity-40 cursor-pointer"
              >
                Enviar solicitud
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Schedule Interview (Notifies Student, Company & RRI) */}
      {interviewModalAppId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4">
          <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-academic text-lg font-bold text-text">
                {t.admin.scheduleInterview}
              </h3>
              <button
                type="button"
                onClick={() => setInterviewModalAppId(null)}
                className="text-text-muted hover:text-text cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-text-muted">Fecha y hora</label>
                <input
                  type="datetime-local"
                  value={interviewAt}
                  onChange={(e) => setInterviewAt(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-border bg-surface-subtle px-3 py-2 text-text"
                />
              </div>
              <div>
                <label className="block font-semibold text-text-muted">Enlace de reunión</label>
                <input
                  type="url"
                  value={interviewLink}
                  onChange={(e) => setInterviewLink(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-border bg-surface-subtle px-3 py-2 text-text"
                />
              </div>
              <div>
                <label className="block font-semibold text-text-muted">
                  Mensaje / feedback para el estudiante (notifica también a RRI)
                </label>
                <textarea
                  rows={3}
                  value={interviewNote}
                  onChange={(e) => setInterviewNote(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-border bg-surface-subtle p-2.5 text-text"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setInterviewModalAppId(null)}
                className="rounded-lg border border-border px-3 py-1.5 text-xs font-semibold text-text cursor-pointer"
              >
                {t.company.cancel}
              </button>
              <button
                type="button"
                onClick={() => {
                  scheduleInterviewByCoord({
                    applicationId: interviewModalAppId,
                    interviewAt: new Date(interviewAt).toISOString(),
                    interviewLink,
                    note: interviewNote,
                  });
                  setInterviewModalAppId(null);
                }}
                className="rounded-lg bg-navy px-4 py-1.5 text-xs font-semibold text-navy-fg cursor-pointer"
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
          <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-academic text-lg font-bold text-text">
                {t.admin.sendFeedbackToStudent}
              </h3>
              <button
                type="button"
                onClick={() => setFeedbackModalAppId(null)}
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
              className="w-full rounded-lg border border-border bg-surface-subtle p-3 text-xs text-text"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setFeedbackModalAppId(null)}
                className="rounded-lg border border-border px-3 py-1.5 text-xs font-semibold text-text cursor-pointer"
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
                className="rounded-lg bg-navy px-4 py-1.5 text-xs font-semibold text-navy-fg disabled:opacity-40 cursor-pointer"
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

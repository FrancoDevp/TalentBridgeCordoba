import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Building2,
  Clock,
  GraduationCap,
  RefreshCw,
  ShieldCheck,
  SlidersHorizontal,
  ToggleLeft,
  ToggleRight,
  X,
} from 'lucide-react';
import { useApp } from '../store/AppContext';
import { useI18n } from '../i18n/I18nContext';
import type { UserRole } from '../types/domain';

export function DemoSwitcher() {
  const [open, setOpen] = useState(false);
  const {
    state,
    activeStudent,
    activeCompany,
    setActiveRole,
    setActiveStudentId,
    setActiveCompanyId,
    toggleWorkflowMode,
    advanceSimulatedDays,
    resetDemo,
    currentNow,
  } = useApp();
  const { t } = useI18n();
  const navigate = useNavigate();

  const isV1 = state.workflowConfig.requireCoordinatorValidation;

  const goRole = (role: UserRole) => {
    setActiveRole(role);
    setOpen(false);
    if (role === 'student') navigate('/estudiante');
    if (role === 'company') navigate('/empresa');
    if (role === 'admin') navigate('/admin');
  };

  return (
    <div className="fixed bottom-20 right-4 z-40 lg:bottom-5 lg:right-5">
      {open && (
        <div className="mb-3 w-80 rounded-xl border border-border-strong bg-surface p-4 shadow-2xl">
          <div className="flex items-center justify-between border-b border-border pb-2.5">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-gold">
                {t.common.demoBannerTitle}
              </p>
              <p className="text-[11px] text-text-muted">
                {currentNow.toLocaleDateString()}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-md p-1 text-text-muted hover:bg-surface-subtle hover:text-text cursor-pointer"
              aria-label={t.common.close}
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Role buttons */}
          <div className="mt-3 space-y-1.5">
            <button
              type="button"
              onClick={() => goRole('student')}
              className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 text-left text-xs transition-colors cursor-pointer ${
                state.activeRole === 'student'
                  ? 'border-gold bg-gold-soft text-text font-semibold'
                  : 'border-border bg-surface-subtle text-text hover:border-border-strong'
              }`}
            >
              <span className="flex items-center gap-2">
                <GraduationCap className="h-4 w-4 text-gold" />
                <span>
                  {t.roles.student}: {activeStudent.firstName} {activeStudent.lastName}
                </span>
              </span>
            </button>

            <button
              type="button"
              onClick={() => goRole('company')}
              className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 text-left text-xs transition-colors cursor-pointer ${
                state.activeRole === 'company'
                  ? 'border-gold bg-gold-soft text-text font-semibold'
                  : 'border-border bg-surface-subtle text-text hover:border-border-strong'
              }`}
            >
              <span className="flex items-center gap-2">
                <Building2 className="h-4 w-4 text-gold" />
                <span>
                  {t.roles.company}: {activeCompany.name}
                </span>
              </span>
            </button>

            <button
              type="button"
              onClick={() => goRole('admin')}
              className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 text-left text-xs transition-colors cursor-pointer ${
                state.activeRole === 'admin'
                  ? 'border-gold bg-gold-soft text-text font-semibold'
                  : 'border-border bg-surface-subtle text-text hover:border-border-strong'
              }`}
            >
              <span className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-gold" />
                <span>{t.roles.admin}</span>
              </span>
            </button>
          </div>

          {/* Quick persona pickers */}
          <div className="mt-3 grid grid-cols-2 gap-2 border-t border-border pt-3">
            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-wide text-text-muted">
                {t.roles.student}
              </label>
              <select
                value={state.activeStudentId}
                onChange={(e) => setActiveStudentId(e.target.value)}
                className="mt-1 w-full rounded-md border border-border bg-surface-subtle px-2 py-1 text-xs text-text"
              >
                {state.students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.firstName} {s.lastName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-wide text-text-muted">
                {t.roles.company}
              </label>
              <select
                value={state.activeCompanyId}
                onChange={(e) => setActiveCompanyId(e.target.value)}
                className="mt-1 w-full rounded-md border border-border bg-surface-subtle px-2 py-1 text-xs text-text"
              >
                {state.companies.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* V1 vs V2 Live Toggle */}
          <div className="mt-3 rounded-lg border border-gold-border bg-gold-soft p-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-text">
                {t.common.switchWorkflow}
              </span>
              <button
                type="button"
                onClick={toggleWorkflowMode}
                className="inline-flex items-center gap-1 rounded-md bg-navy px-2 py-1 text-[11px] font-semibold text-navy-fg cursor-pointer"
              >
                {isV1 ? (
                  <>
                    <ToggleLeft className="h-3.5 w-3.5" />
                    {t.nav.workflowV1}
                  </>
                ) : (
                  <>
                    <ToggleRight className="h-3.5 w-3.5" />
                    {t.nav.workflowV2}
                  </>
                )}
              </button>
            </div>
            <p className="mt-1 text-[10.5px] leading-snug text-text-muted">
              {isV1
                ? 'Estudiante → Lisandro valida → Empresa → Feedback vía Lisandro'
                : 'Estudiante → Empresa directa → Entrevista y feedback directos'}
            </p>
          </div>

          {/* SLA clock & reset */}
          <div className="mt-3 flex items-center justify-between gap-1.5 border-t border-border pt-3">
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => advanceSimulatedDays(1)}
                className="inline-flex items-center gap-1 rounded-md border border-border bg-surface-subtle px-2 py-1 text-[11px] font-medium text-text hover:border-gold cursor-pointer"
              >
                <Clock className="h-3 w-3 text-gold" />
                {t.common.advance1Day}
              </button>
              <button
                type="button"
                onClick={() => advanceSimulatedDays(5)}
                className="inline-flex items-center gap-1 rounded-md border border-border bg-surface-subtle px-2 py-1 text-[11px] font-medium text-text hover:border-gold cursor-pointer"
              >
                {t.common.advance5Days}
              </button>
            </div>
            <button
              type="button"
              onClick={resetDemo}
              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-danger hover:bg-danger-soft cursor-pointer"
              title={t.common.resetDemo}
            >
              <RefreshCw className="h-3 w-3" />
              Reset
            </button>
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="inline-flex items-center gap-2 rounded-full border border-gold-border bg-navy px-4 py-2.5 text-xs font-semibold text-navy-fg shadow-lg hover:bg-navy-hover transition-all cursor-pointer"
      >
        <SlidersHorizontal className="h-3.5 w-3.5 text-gold" />
        <span>
          {t.nav.demoMode} · {isV1 ? 'V1' : 'V2'}
        </span>
      </button>
    </div>
  );
}

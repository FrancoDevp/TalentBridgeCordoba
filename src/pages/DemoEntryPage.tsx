import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  GraduationCap,
  ShieldCheck,
  ToggleLeft,
  ToggleRight,
} from 'lucide-react';
import { TalentBridgeLogo } from '../components/TalentBridgeLogo';
import { GlobalControls } from '../components/GlobalControls';
import { useApp } from '../store/AppContext';
import { useI18n } from '../i18n/I18nContext';

export function DemoEntryPage() {
  const {
    state,
    setActiveRole,
    setActiveStudentId,
    setActiveCompanyId,
    toggleWorkflowMode,
  } = useApp();
  const { t } = useI18n();
  const navigate = useNavigate();

  const isV1 = state.workflowConfig.requireCoordinatorValidation;

  return (
    <div className="min-h-screen bg-bg text-text flex flex-col">
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between px-5 sm:px-8 lg:px-12">
          <Link to="/" className="flex items-center gap-3">
            <TalentBridgeLogo />
          </Link>
          <GlobalControls />
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1440px] flex-1 px-5 py-10 sm:px-8 lg:px-12">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-text-muted hover:text-text"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          {t.brand.name}
        </Link>

        <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-academic text-3xl font-bold text-text">{t.nav.portalAccess}</h1>
            <p className="mt-1 text-sm text-text-muted">
              {t.landing.enterAs}
            </p>
          </div>

          {/* Workflow mode switch */}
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
            <span>
              {t.common.switchWorkflow}:{' '}
              <strong>{isV1 ? t.nav.workflowV1 : t.nav.workflowV2}</strong>
            </span>
          </button>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
          {/* Student card */}
          <div className="rounded-xl border border-border bg-surface p-6 flex flex-col justify-between shadow-xs">
            <div>
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-gold-soft border border-gold-border text-gold">
                  <GraduationCap className="h-5 w-5" />
                </div>
                <h2 className="font-academic text-xl font-bold text-text">{t.roles.student}</h2>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-text-muted">
                {t.landing.card1Desc}
              </p>

              <div className="mt-4">
                <label className="block text-[11px] font-semibold uppercase tracking-wide text-text-muted">
                  Perfil demo
                </label>
                <select
                  value={state.activeStudentId}
                  onChange={(e) => setActiveStudentId(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-border bg-surface-subtle px-3 py-2 text-xs font-medium text-text"
                >
                  {state.students.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.firstName} {s.lastName} · {s.country}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="mt-6 space-y-2">
              <button
                type="button"
                onClick={() => {
                  setActiveRole('student');
                  navigate('/estudiante');
                }}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-navy px-4 py-2.5 text-xs font-semibold text-navy-fg hover:bg-navy-hover cursor-pointer"
              >
                <span>Ingresar como {t.roles.student}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
              <Link
                to="/onboarding"
                className="flex w-full items-center justify-center rounded-lg border border-border px-4 py-2 text-xs font-semibold text-text hover:border-gold"
              >
                + {t.landing.ctaSecondary}
              </Link>
            </div>
          </div>

          {/* Company card */}
          <div className="rounded-xl border border-border bg-surface p-6 flex flex-col justify-between shadow-xs">
            <div>
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-gold-soft border border-gold-border text-gold">
                  <Building2 className="h-5 w-5" />
                </div>
                <h2 className="font-academic text-xl font-bold text-text">{t.roles.company}</h2>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-text-muted">
                {t.landing.card2Desc}
              </p>

              <div className="mt-4">
                <label className="block text-[11px] font-semibold uppercase tracking-wide text-text-muted">
                  Empresa demo
                </label>
                <select
                  value={state.activeCompanyId}
                  onChange={(e) => setActiveCompanyId(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-border bg-surface-subtle px-3 py-2 text-xs font-medium text-text"
                >
                  {state.companies.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="mt-6">
              <button
                type="button"
                onClick={() => {
                  setActiveRole('company');
                  navigate('/empresa/candidatos');
                }}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-navy px-4 py-2.5 text-xs font-semibold text-navy-fg hover:bg-navy-hover cursor-pointer"
              >
                <span>Ingresar como {t.roles.company}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Admin / Coordinator card */}
          <div className="rounded-xl border border-gold-border bg-surface p-6 flex flex-col justify-between shadow-xs">
            <div>
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-gold-soft border border-gold-border text-gold">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <h2 className="font-academic text-xl font-bold text-text">{t.roles.admin}</h2>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-text-muted">
                {t.landing.card3Desc}
              </p>

              <div className="mt-4 rounded-lg border border-border bg-surface-subtle p-3 text-xs text-text-muted">
                <strong className="text-text">{isV1 ? t.nav.workflowV1 : t.nav.workflowV2}:</strong>{' '}
                {isV1
                  ? 'Validación previa activa y devolución de feedback centralizada.'
                  : 'Postulaciones llegan directo a la empresa; Coordinación audita SLA y métricas.'}
              </div>
            </div>

            <div className="mt-6">
              <button
                type="button"
                onClick={() => {
                  setActiveRole('admin');
                  navigate('/admin');
                }}
                className="flex w-full items-center justify-center gap-2 rounded-lg border border-gold-border bg-navy px-4 py-2.5 text-xs font-semibold text-navy-fg hover:bg-navy-hover cursor-pointer"
              >
                <span>Ingresar a {t.roles.admin}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

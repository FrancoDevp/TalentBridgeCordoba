import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  Clock,
  KeyRound,
  LogOut,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { TalentBridgeLogo } from '../../components/TalentBridgeLogo';
import { GlobalControls } from '../../components/GlobalControls';
import { getHomePathForRole, useAuth } from '../../store/AuthContext';
import { useI18n } from '../../i18n/I18nContext';

export function PendingApprovalPage() {
  const { authEnabled, profile, redeemInviteCode, refreshProfile, signOut } = useAuth();
  const { t } = useI18n();
  const navigate = useNavigate();

  const [inviteCode, setInviteCode] = useState('');
  const [submittingCode, setSubmittingCode] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [codeError, setCodeError] = useState<string | null>(null);
  const [codeSuccess, setCodeSuccess] = useState<string | null>(null);

  // Offline preview fallback or non-student approved users
  if (!authEnabled) {
    return <Navigate to="/estudiante" replace />;
  }

  if (profile && profile.role !== 'student') {
    return <Navigate to={getHomePathForRole(profile.role, profile.studentId, profile.accountStatus)} replace />;
  }

  if (profile && profile.accountStatus === 'approved') {
    return (
      <Navigate
        to={getHomePathForRole('student', profile.studentId, 'approved')}
        replace
      />
    );
  }

  const isRejected = profile?.accountStatus === 'rejected';

  const handleRedeem = async (e: React.FormEvent) => {
    e.preventDefault();
    setCodeError(null);
    setCodeSuccess(null);
    const cleaned = inviteCode.trim().toUpperCase();
    if (cleaned.length < 4) {
      setCodeError('Ingresá un código de invitación válido.');
      return;
    }
    setSubmittingCode(true);
    const res = await redeemInviteCode(cleaned);
    setSubmittingCode(false);
    if (!res.ok) {
      setCodeError(res.error ?? 'No se pudo validar el código.');
      return;
    }
    setCodeSuccess(
      res.label
        ? `Código validado (${res.label}). Redirigiendo al portal...`
        : 'Código validado. Tu cuenta ya quedó habilitada.'
    );
    setTimeout(() => {
      navigate(getHomePathForRole('student', profile?.studentId, 'approved'), {
        replace: true,
      });
    }, 900);
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    setCodeError(null);
    const updated = await refreshProfile();
    setRefreshing(false);
    if (updated?.accountStatus === 'approved') {
      navigate(getHomePathForRole('student', updated.studentId, 'approved'), {
        replace: true,
      });
    }
  };

  return (
    <div className="min-h-screen bg-bg text-text flex flex-col">
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex h-14 sm:h-16 max-w-[1440px] items-center justify-between gap-2 px-3.5 sm:px-8 lg:px-12">
          <Link to="/" className="flex items-center gap-2 min-w-0">
            <TalentBridgeLogo />
          </Link>
          <div className="flex items-center gap-2 shrink-0">
            <GlobalControls />
            <button
              type="button"
              onClick={() => void signOut()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-text-muted hover:border-danger/40 hover:bg-danger-soft hover:text-danger transition-colors cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{t.nav.logout}</span>
            </button>
          </div>
        </div>
      </header>

      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center px-4 py-10 sm:px-8 focus:outline-none"
      >
        <div className="rounded-2xl border border-border bg-surface p-6 sm:p-9 shadow-sm space-y-7">
          {/* Status Header */}
          <div className="flex flex-col sm:flex-row sm:items-start gap-4 border-b border-border pb-6">
            <div
              className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border ${
                isRejected
                  ? 'border-danger/30 bg-danger-soft text-danger'
                  : 'border-gold-border bg-gold-soft text-gold'
              }`}
            >
              {isRejected ? (
                <ShieldAlert className="h-6 w-6" />
              ) : (
                <ShieldCheck className="h-6 w-6" />
              )}
            </div>
            <div className="space-y-1.5 min-w-0">
              <p
                className={`text-xs font-semibold uppercase tracking-wider ${
                  isRejected ? 'text-danger' : 'text-gold'
                }`}
              >
                {isRejected ? 'Acceso no habilitado' : 'Verificación de identidad'}
              </p>
              <h1 className="font-academic text-2xl sm:text-3xl font-bold text-text">
                {isRejected
                  ? 'Tu solicitud de acceso fue rechazada'
                  : 'Estamos verificando tu cuenta'}
              </h1>
              <p className="text-sm leading-relaxed text-text-muted">
                {isRejected
                  ? 'Coordinación académica (Study Córdoba) no pudo validar esta cuenta para ingresar al portal.'
                  : 'Para proteger las vacantes y los datos de las empresas de Córdoba, Coordinación verifica cada cuenta nueva antes de habilitar el acceso.'}
              </p>
              {profile?.email && (
                <p className="pt-1 text-xs text-text-muted">
                  Cuenta registrada: <strong className="text-text">{profile.email}</strong>
                </p>
              )}
            </div>
          </div>

          {isRejected ? (
            <div className="space-y-5">
              {profile?.verificationNote && (
                <div className="rounded-xl border border-danger/30 bg-danger-soft p-4 text-sm text-danger">
                  <p className="font-semibold text-xs uppercase tracking-wide mb-1">
                    Motivo informado por Coordinación
                  </p>
                  <p>{profile.verificationNote}</p>
                </div>
              )}
              <div className="flex flex-wrap gap-3">
                <a
                  href="mailto:coordinacion@studycordoba.org?subject=Revisi%C3%B3n%20de%20cuenta%20Talent%20Bridge"
                  className="inline-flex items-center justify-center rounded-lg bg-navy px-5 py-2.5 text-sm font-semibold text-navy-fg hover:bg-navy-hover transition-colors"
                >
                  Contactar a Coordinación
                </a>
                <button
                  type="button"
                  onClick={() => void signOut()}
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-border px-4 py-2.5 text-sm font-medium text-text hover:border-danger/40 hover:text-danger transition-colors cursor-pointer"
                >
                  <LogOut className="h-4 w-4" />
                  Cerrar sesión
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* 3-Step Verification Progress */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="rounded-xl border border-success/25 bg-success-soft/60 p-4 space-y-1.5">
                  <div className="flex items-center gap-2 text-xs font-semibold text-success">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    <span>Paso 1 · Listo</span>
                  </div>
                  <p className="text-sm font-medium text-text">Cuenta y correo creados</p>
                  <p className="text-xs text-text-muted">
                    Tu registro quedó guardado de forma segura.
                  </p>
                </div>

                <div className="rounded-xl border border-gold-border bg-gold-soft/60 p-4 space-y-1.5">
                  <div className="flex items-center gap-2 text-xs font-semibold text-gold">
                    <Clock className="h-4 w-4 shrink-0" />
                    <span>Paso 2 · En revisión</span>
                  </div>
                  <p className="text-sm font-medium text-text">Validación de Coordinación</p>
                  <p className="text-xs text-text-muted">
                    Lisandro revisa tu ingreso o validás tu código RRI abajo.
                  </p>
                </div>

                <div className="rounded-xl border border-border bg-surface-subtle p-4 space-y-1.5">
                  <div className="flex items-center gap-2 text-xs font-semibold text-text-muted">
                    <ShieldCheck className="h-4 w-4 shrink-0" />
                    <span>Paso 3 · Siguiente</span>
                  </div>
                  <p className="text-sm font-medium text-text">Acceso al portal</p>
                  <p className="text-xs text-text-muted">
                    Completás tu perfil y explorás vacantes en Córdoba.
                  </p>
                </div>
              </div>

              {/* Optional RRI Invite Code Redemption */}
              <form
                onSubmit={handleRedeem}
                className="rounded-xl border border-gold-border/80 bg-surface-subtle p-5 space-y-3"
              >
                <div className="flex items-start gap-2.5">
                  <KeyRound className="h-4 w-4 text-gold shrink-0 mt-0.5" />
                  <div className="space-y-0.5">
                    <h2 className="text-sm font-semibold text-text">
                      ¿Tenés un código de invitación de tu universidad (RRI)?
                    </h2>
                    <p className="text-xs text-text-muted">
                      Si te entregaron un código de cohorte o de Study Córdoba, ingresalo para habilitar tu cuenta al instante sin esperar revisión manual.
                    </p>
                  </div>
                </div>

                {codeError && (
                  <div className="rounded-lg border border-danger/40 bg-danger-soft px-3.5 py-2.5 text-xs font-medium text-danger">
                    {codeError}
                  </div>
                )}

                {codeSuccess && (
                  <div className="rounded-lg border border-success/40 bg-success-soft px-3.5 py-2.5 text-xs font-medium text-success">
                    {codeSuccess}
                  </div>
                )}

                <div className="flex flex-col sm:flex-row gap-2.5">
                  <input
                    type="text"
                    value={inviteCode}
                    onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                    maxLength={40}
                    placeholder="Ej. STUDY-CBA-2026"
                    aria-label="Código de invitación"
                    className="flex-1 rounded-lg border border-border bg-surface px-3.5 py-2.5 text-sm font-medium uppercase tracking-wide text-text focus:border-gold focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={submittingCode}
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-navy px-5 py-2.5 text-sm font-semibold text-navy-fg hover:bg-navy-hover disabled:opacity-60 transition-colors cursor-pointer shrink-0"
                  >
                    {submittingCode ? 'Validando...' : 'Validar código'}
                  </button>
                </div>
              </form>

              {/* Refresh Status Footer */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
                <p className="text-xs text-text-muted">
                  Si sos nómade digital (Inside Córdoba) o no tenés código, aguardá la aprobación de Coordinación.
                </p>
                <button
                  type="button"
                  onClick={() => void handleRefresh()}
                  disabled={refreshing}
                  className="inline-flex items-center gap-2 rounded-lg border border-gold-border bg-surface px-4 py-2 text-xs font-semibold text-text hover:border-gold transition-colors cursor-pointer disabled:opacity-60"
                >
                  <RefreshCw className={`h-3.5 w-3.5 text-gold ${refreshing ? 'animate-spin' : ''}`} />
                  <span>{refreshing ? 'Verificando...' : 'Actualizar estado'}</span>
                </button>
              </div>
            </>
          )}
        </div>
      </main>
    </div>
  );
}

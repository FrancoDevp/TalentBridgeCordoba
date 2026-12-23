import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CheckCircle2,
  Eye,
  EyeOff,
  GraduationCap,
  KeyRound,
  Lock,
  LogOut,
  Mail,
  ShieldCheck,
  UserPlus,
} from 'lucide-react';
import { TalentBridgeLogo } from '../components/TalentBridgeLogo';
import { GlobalControls } from '../components/GlobalControls';
import { TurnstileWidget, isTurnstileEnabled } from '../components/TurnstileWidget';
import { useApp } from '../store/AppContext';
import { getHomePathForRole, useAuth } from '../store/AuthContext';
import { useI18n } from '../i18n/I18nContext';

export function DemoEntryPage() {
  const { state, setActiveRole, setActiveStudentId, setActiveCompanyId } = useApp();
  const { authEnabled, loading, session, profile, signIn, signUpStudent, signOut } = useAuth();
  const { t } = useI18n();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [mode, setMode] = useState<'login' | 'signup'>(
    searchParams.get('mode') === 'signup' ? 'signup' : 'login'
  );
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [captchaToken, setCaptchaToken] = useState<string>('');
  const [captchaResetKey, setCaptchaResetKey] = useState(0);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const resetCaptcha = () => {
    setCaptchaToken('');
    setCaptchaResetKey((k) => k + 1);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    if (isTurnstileEnabled && !captchaToken) {
      setErrorMsg('Completá la verificación de seguridad anti-bot antes de ingresar.');
      return;
    }
    setSubmitting(true);
    const res = await signIn(email, password, captchaToken || undefined);
    setSubmitting(false);
    if (res.error) {
      setErrorMsg(res.error);
      resetCaptcha();
      return;
    }
    if (res.profile) {
      navigate(
        getHomePathForRole(
          res.profile.role,
          res.profile.studentId,
          res.profile.accountStatus
        ),
        { replace: true }
      );
    }
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    if (!fullName.trim()) {
      setErrorMsg('Ingresá tu nombre y apellido.');
      return;
    }
    if (isTurnstileEnabled && !captchaToken) {
      setErrorMsg('Completá la verificación de seguridad anti-bot antes de registrarte.');
      return;
    }
    setSubmitting(true);
    const res = await signUpStudent(
      email,
      password,
      fullName,
      inviteCode.trim() || undefined,
      captchaToken || undefined
    );
    setSubmitting(false);
    if (res.error) {
      setErrorMsg(res.error);
      resetCaptcha();
      return;
    }
    if (res.needsEmailConfirmation) {
      setSuccessMsg(
        inviteCode.trim()
          ? 'Cuenta creada. Revisá tu correo electrónico para confirmar tu dirección. Tu código de invitación se validará automáticamente.'
          : 'Cuenta creada. Revisá tu correo electrónico para confirmar tu dirección. Luego Coordinación validará tu ingreso.'
      );
      setMode('login');
      setPassword('');
      resetCaptcha();
    } else {
      navigate(
        getHomePathForRole(
          'student',
          null,
          res.profile?.accountStatus ?? 'pending_approval'
        ),
        { replace: true }
      );
    }
  };

  return (
    <div className="min-h-screen bg-bg text-text flex flex-col">
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex h-14 sm:h-16 max-w-[1440px] items-center justify-between gap-2 px-3.5 sm:px-8 lg:px-12">
          <Link to="/" className="flex items-center gap-2 min-w-0">
            <TalentBridgeLogo />
          </Link>
          <GlobalControls />
        </div>
      </header>

      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-8 sm:px-8 sm:py-10 lg:px-12 focus:outline-none"
      >
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-text-muted hover:text-text"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          {t.brand.name}
        </Link>

        {/* PRODUCTION AUTHENTICATED MODE (Supabase Auth + RLS) */}
        {authEnabled ? (
          <div className="mt-6 mx-auto max-w-5xl grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
            {/* Left Institutional Info */}
            <div className="lg:col-span-5 space-y-6">
              <div>
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-gold">
                  <ShieldCheck className="h-4 w-4" />
                  Acceso institucional verificado
                </span>
                <h1 className="mt-2 font-academic text-3xl font-bold text-text">
                  {t.nav.portalAccess}
                </h1>
                <p className="mt-2 text-sm leading-relaxed text-text-muted">
                  Ingresá con tu cuenta para acceder a tu portal asignado. Cada rol cuenta con permisos aislados y protección de datos personales (Ley 25.326).
                </p>
              </div>

              <div className="space-y-3 border-t border-border pt-5 text-xs text-text-muted">
                <div className="flex items-start gap-3">
                  <GraduationCap className="h-4 w-4 text-gold shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-text">{t.roles.student}</p>
                    <p className="mt-0.5">
                      Podés crear tu cuenta propia desde la pestaña de registro y completar tu perfil en 4 pasos.
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Building2 className="h-4 w-4 text-gold shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-text">{t.roles.company}</p>
                    <p className="mt-0.5">
                      Acceso habilitado por Coordinación para empresas de los clústeres de Córdoba.
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <ShieldCheck className="h-4 w-4 text-gold shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-text">{t.roles.admin}</p>
                    <p className="mt-0.5">
                      Validación de habilidades, envío a empresas, coordinación de entrevistas e indicadores.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Auth Card */}
            <div className="lg:col-span-7 rounded-2xl border border-border bg-surface p-6 sm:p-8 shadow-sm">
              {loading ? (
                <div className="py-12 text-center text-sm text-text-muted">
                  Verificando sesión...
                </div>
              ) : session && profile ? (
                <div className="space-y-6">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-gold-border bg-gold-soft text-gold">
                      <CheckCircle2 className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-xs font-medium text-gold uppercase tracking-wider">
                        Sesión activa · {t.roles[profile.role]}
                      </p>
                      <h2 className="font-academic text-xl font-semibold text-text">
                        {profile.fullName || profile.email}
                      </h2>
                      <p className="text-xs text-text-muted">{profile.email}</p>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() =>
                        navigate(
                          getHomePathForRole(
                            profile.role,
                            profile.studentId,
                            profile.accountStatus
                          )
                        )
                      }
                      className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-navy px-5 py-2.5 text-sm font-semibold text-navy-fg hover:bg-navy-hover transition-colors cursor-pointer"
                    >
                      <span>Ir a mi portal</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void signOut()}
                      className="inline-flex items-center justify-center gap-2 rounded-lg border border-border px-4 py-2.5 text-xs font-semibold text-text-muted hover:border-danger/40 hover:bg-danger-soft hover:text-danger transition-colors cursor-pointer"
                    >
                      <LogOut className="h-4 w-4" />
                      Cerrar sesión
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-6">
                  {/* Tabs: Login vs Student Sign Up */}
                  <div className="grid grid-cols-2 rounded-xl border border-border bg-surface-subtle p-1">
                    <button
                      type="button"
                      onClick={() => {
                        setMode('login');
                        setErrorMsg(null);
                      }}
                      className={`rounded-lg px-3 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                        mode === 'login'
                          ? 'bg-navy text-navy-fg shadow-xs'
                          : 'text-text-muted hover:text-text'
                      }`}
                    >
                      Iniciar sesión
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMode('signup');
                        setErrorMsg(null);
                      }}
                      className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                        mode === 'signup'
                          ? 'bg-navy text-navy-fg shadow-xs'
                          : 'text-text-muted hover:text-text'
                      }`}
                    >
                      <UserPlus className="h-3.5 w-3.5" />
                      Soy estudiante nuevo
                    </button>
                  </div>

                  {errorMsg && (
                    <div className="rounded-lg border border-danger/40 bg-danger-soft px-4 py-3 text-xs font-medium text-danger">
                      {errorMsg}
                    </div>
                  )}

                  {successMsg && (
                    <div className="rounded-lg border border-success/40 bg-success-soft px-4 py-3 text-xs font-medium text-success">
                      {successMsg}
                    </div>
                  )}

                  <form
                    onSubmit={mode === 'login' ? handleLogin : handleSignup}
                    className="space-y-4"
                  >
                    {mode === 'signup' && (
                      <div>
                        <label className="block text-xs font-semibold text-text-muted">
                          Nombre y apellido
                        </label>
                        <input
                          type="text"
                          required
                          maxLength={120}
                          autoComplete="name"
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          placeholder="Ej. Sofía Moretti"
                          className="mt-1.5 w-full rounded-lg border border-border bg-surface-subtle px-3.5 py-2.5 text-sm text-text focus:border-gold focus:outline-none"
                        />
                      </div>
                    )}

                    <div>
                      <label className="block text-xs font-semibold text-text-muted">
                        Correo electrónico
                      </label>
                      <div className="relative mt-1.5">
                        <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
                        <input
                          type="email"
                          required
                          maxLength={160}
                          autoComplete="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="nombre@correo.com"
                          className="w-full rounded-lg border border-border bg-surface-subtle pl-10 pr-3.5 py-2.5 text-sm text-text focus:border-gold focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-text-muted">
                        Contraseña
                      </label>
                      <div className="relative mt-1.5">
                        <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
                        <input
                          type={showPassword ? 'text' : 'password'}
                          required
                          minLength={mode === 'signup' ? 8 : 6}
                          maxLength={128}
                          autoComplete={
                            mode === 'login' ? 'current-password' : 'new-password'
                          }
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder={
                            mode === 'signup'
                              ? 'Mínimo 8 caracteres (letras y números)'
                              : 'Tu contraseña'
                          }
                          className="w-full rounded-lg border border-border bg-surface-subtle pl-10 pr-10 py-2.5 text-sm text-text focus:border-gold focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((v) => !v)}
                          aria-label="Mostrar u ocultar contraseña"
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-text cursor-pointer"
                        >
                          {showPassword ? (
                            <EyeOff className="h-4 w-4" />
                          ) : (
                            <Eye className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                    </div>

                    {mode === 'signup' && (
                      <div>
                        <label className="block text-xs font-semibold text-text-muted">
                          Código de invitación RRI / Study Córdoba (opcional)
                        </label>
                        <div className="relative mt-1.5">
                          <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gold" />
                          <input
                            type="text"
                            maxLength={40}
                            autoComplete="off"
                            value={inviteCode}
                            onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                            placeholder="Ej. STUDY-CBA-2026"
                            className="w-full rounded-lg border border-border bg-surface-subtle pl-10 pr-3.5 py-2.5 text-sm uppercase tracking-wide text-text focus:border-gold focus:outline-none"
                          />
                        </div>
                        <p className="mt-1 text-[11px] leading-snug text-text-muted">
                          Si traés un código de tu universidad, tu cuenta se aprueba al instante. Si no tenés (o sos nómade digital), Coordinación valida tu ingreso.
                        </p>
                      </div>
                    )}

                    {isTurnstileEnabled && (
                      <TurnstileWidget
                        onVerify={(token) => setCaptchaToken(token)}
                        onExpire={() => setCaptchaToken('')}
                        resetKey={captchaResetKey}
                      />
                    )}

                    <button
                      type="submit"
                      disabled={submitting}
                      className="flex w-full items-center justify-center gap-2 rounded-lg bg-navy px-5 py-3 text-sm font-semibold text-navy-fg hover:bg-navy-hover disabled:opacity-60 transition-colors cursor-pointer"
                    >
                      <span>
                        {submitting
                          ? 'Procesando...'
                          : mode === 'login'
                          ? 'Ingresar al portal'
                          : 'Crear cuenta de estudiante'}
                      </span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </form>

                  <p className="text-[11px] leading-relaxed text-text-muted border-t border-border pt-4">
                    Protegido con autenticación Supabase Auth, aislamiento de datos por rol (RLS) y almacenamiento privado de CVs conforme a Ley 25.326.
                  </p>
                </div>
              )}
            </div>
          </div>
        ) : (
          /* OFFLINE LOCAL PREVIEW MODE (only when Supabase is NOT configured) */
          <>
            <div className="mt-4">
              <h1 className="font-academic text-3xl font-bold text-text">{t.nav.portalAccess}</h1>
              <p className="mt-1 text-sm text-text-muted">{t.landing.enterAs}</p>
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
                    Validación previa de perfiles y habilidades, envío a empresas, coordinación de entrevistas y devolución de feedback al estudiante.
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
          </>
        )}
      </main>
    </div>
  );
}

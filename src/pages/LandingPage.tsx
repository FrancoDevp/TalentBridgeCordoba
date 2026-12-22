import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Briefcase,
  Building2,
  CheckCircle2,
  Compass,
  Globe2,
  GraduationCap,
  Landmark,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { TalentBridgeLogo } from '../components/TalentBridgeLogo';
import { GlobalControls } from '../components/GlobalControls';
import { CordobaGlobalFlags, HeroArchFrame } from '../components/HeroArchFrame';
import { useApp } from '../store/AppContext';
import { useI18n } from '../i18n/I18nContext';
import type { UserRole } from '../types/domain';

type LandingSectionId = 'soluciones' | 'programas' | 'empresas';

export function LandingPage() {
  const { t } = useI18n();
  const { setActiveRole, clusters } = useApp();
  const navigate = useNavigate();
  const [activeSection, setActiveSection] = useState<LandingSectionId | null>(null);

  useEffect(() => {
    const ids: LandingSectionId[] = ['soluciones', 'programas', 'empresas'];
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target.id) {
          setActiveSection(visible[0].target.id as LandingSectionId);
        }
      },
      { rootMargin: '-25% 0px -45% 0px', threshold: [0.1, 0.35, 0.6] }
    );

    ids.forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, []);

  const scrollToSection = (id: LandingSectionId) => {
    setActiveSection(id);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const enterRole = (role: UserRole) => {
    setActiveRole(role);
    if (role === 'student') navigate('/estudiante');
    if (role === 'company') navigate('/empresa/candidatos');
    if (role === 'admin') navigate('/admin');
  };

  const navLinkClass = (id: LandingSectionId) =>
    `relative py-1 transition-colors cursor-pointer ${
      activeSection === id
        ? 'text-gold font-semibold after:absolute after:bottom-0 after:left-0 after:right-0 after:h-0.5 after:bg-gold after:rounded-full'
        : 'text-text-muted hover:text-text'
    }`;

  return (
    <div className="min-h-screen bg-bg text-text flex flex-col">
      {/* Formal Academic Top Navigation */}
      <header className="sticky top-0 z-40 border-b border-border bg-surface/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-[1600px] items-center justify-between gap-4 px-5 sm:px-8 lg:px-12 xl:px-16">
          <Link to="/" className="shrink-0 focus:outline-none">
            <TalentBridgeLogo />
          </Link>

          <nav className="hidden lg:flex items-center gap-6 text-sm font-medium whitespace-nowrap">
            <button
              type="button"
              onClick={() => scrollToSection('soluciones')}
              className={navLinkClass('soluciones')}
            >
              {t.nav.solutions}
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('programas')}
              className={navLinkClass('programas')}
            >
              {t.nav.programs}
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('empresas')}
              className={navLinkClass('empresas')}
            >
              {t.nav.companies}
            </button>
            <Link to="/ingresar" className="font-semibold text-text hover:text-gold transition-colors">
              {t.nav.portalAccess}
            </Link>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <GlobalControls />
            <Link
              to="/ingresar"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-gold-border bg-navy px-3.5 py-2 text-xs font-semibold text-navy-fg shadow-xs hover:bg-navy-hover transition-colors whitespace-nowrap"
            >
              {t.nav.exploreDemo}
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section (Inspired by Academic Reference) */}
      <section className="relative overflow-hidden border-b border-border bg-bg">
        {/* Subtle warm ambient atmosphere */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/4 h-96 w-96 rounded-full opacity-45 blur-3xl dark:opacity-20"
          style={{
            background: 'radial-gradient(circle, rgba(211, 166, 86, 0.22), transparent 70%)',
          }}
        />

        <div className="relative mx-auto grid max-w-[1600px] grid-cols-1 items-center gap-12 px-5 py-14 sm:px-8 lg:grid-cols-12 lg:gap-14 lg:px-12 lg:py-20 xl:px-16">
          {/* Left editorial column */}
          <div className="lg:col-span-6 space-y-6">
            {/* Eyebrow badge + Córdoba & Global flags (NO leading star!) */}
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="inline-flex items-center rounded-full border border-gold-border bg-gold-soft px-3.5 py-1.5 text-[11px] font-semibold tracking-[0.11em] text-gold uppercase">
                <span>{t.landing.eyebrow}</span>
              </div>
              <CordobaGlobalFlags />
            </div>

            <h1 className="font-academic text-4xl font-normal leading-[1.12] tracking-tight text-text sm:text-5xl xl:text-[3.5rem]">
              {t.landing.heroTitle}
            </h1>

            <p className="max-w-2xl text-base font-normal leading-relaxed text-text-muted sm:text-lg">
              {t.landing.heroDesc}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                to="/ingresar"
                className="inline-flex items-center gap-2 rounded-lg border border-gold-border bg-navy px-6 py-3 text-sm font-semibold text-navy-fg shadow-sm hover:bg-navy-hover hover:-translate-y-0.5 transition-all"
              >
                <span>{t.landing.ctaPrimary}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/onboarding"
                className="inline-flex items-center gap-2 rounded-lg border border-border-strong bg-surface px-5 py-3 text-sm font-semibold text-text hover:border-gold hover:bg-surface-subtle hover:-translate-y-0.5 transition-all"
              >
                <span>{t.landing.ctaSecondary}</span>
              </Link>
            </div>

            <div className="flex items-center gap-2 pt-2 text-xs font-medium text-text-muted">
              <Sparkles className="h-3.5 w-3.5 text-gold shrink-0" />
              <span>{t.landing.endorsement}</span>
            </div>
          </div>

          {/* Right ornate architectural arch frame */}
          <div className="lg:col-span-6">
            <div className="relative mx-auto w-full max-w-2xl xl:max-w-[740px]">
              <HeroArchFrame
                imageSrc="/hero-campus.jpg"
                imageAlt="Talent Bridge Córdoba — Campus e innovación"
              />

              {/* Lively floating institutional chips */}
              <div className="hidden sm:flex items-center gap-2 rounded-xl border border-gold-border bg-surface/95 px-3.5 py-2 text-xs font-semibold text-text shadow-lg backdrop-blur absolute top-[21%] -left-3 z-20 hover:-translate-y-0.5 transition-transform">
                <Building2 className="h-3.5 w-3.5 text-gold" />
                <span>{t.landing.chipCompanies}</span>
              </div>

              <div className="hidden sm:flex items-center gap-2 rounded-xl border border-gold-border bg-surface/95 px-3.5 py-2 text-xs font-semibold text-text shadow-lg backdrop-blur absolute top-[34%] -right-3 z-20 hover:-translate-y-0.5 transition-transform">
                <Globe2 className="h-3.5 w-3.5 text-gold" />
                <span>{t.landing.chipCountries}</span>
              </div>

              <div className="hidden sm:flex items-center gap-2 rounded-xl border border-gold-border bg-surface/95 px-3.5 py-2 text-xs font-semibold text-text shadow-lg backdrop-blur absolute bottom-[17%] -right-2 z-20 hover:-translate-y-0.5 transition-transform">
                <CheckCircle2 className="h-3.5 w-3.5 text-success" />
                <span>{t.landing.chipMatch}</span>
              </div>

              <div className="mt-3 sm:mt-0 sm:absolute sm:bottom-1 sm:left-[15%] z-20 inline-flex items-center gap-2 rounded-xl border border-gold-border bg-surface/95 px-3.5 py-2 text-xs font-semibold text-text shadow-lg backdrop-blur hover:-translate-y-0.5 transition-transform">
                <Landmark className="h-3.5 w-3.5 text-gold" />
                <span>{t.landing.chipHub}</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Parchment Prestige Metrics Band */}
      <section className="border-b border-border bg-bg-band">
        <div className="mx-auto grid max-w-[1600px] grid-cols-1 items-center gap-8 px-5 py-10 sm:px-8 lg:grid-cols-12 lg:px-12 xl:px-16">
          <div className="lg:col-span-5">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-gold">
              {t.landing.focusLabel}
            </p>
            <h2 className="mt-1 font-academic text-xl font-semibold leading-snug text-text sm:text-2xl">
              {t.landing.focusTitle}
            </h2>
          </div>

          <div className="lg:col-span-7 grid grid-cols-2 gap-6 sm:grid-cols-4">
            {[
              { val: t.landing.stat1Val, label: t.landing.stat1Label },
              { val: t.landing.stat2Val, label: t.landing.stat2Label },
              { val: t.landing.stat3Val, label: t.landing.stat3Label },
              { val: t.landing.stat4Val, label: t.landing.stat4Label },
            ].map((s) => (
              <div key={s.label} className="text-center sm:text-left">
                <div className="font-academic text-3xl font-bold text-text">{s.val}</div>
                <div className="mt-1 text-xs font-medium text-text-muted">{s.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 1: Soluciones (Ecosistema 3 Actores) */}
      <section
        id="soluciones"
        className="scroll-mt-20 mx-auto w-full max-w-[1600px] px-5 py-20 sm:px-8 lg:px-12 xl:px-16"
      >
        <div className="max-w-3xl">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-gold">
            {t.nav.solutions}
          </p>
          <h2 className="mt-1 font-academic text-2xl font-semibold text-text sm:text-3xl">
            {t.landing.ecoTitle}
          </h2>
          <p className="mt-2 text-sm text-text-muted sm:text-base">
            {t.landing.ecoSubtitle}
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
          {[
            {
              role: 'student' as UserRole,
              icon: GraduationCap,
              title: t.landing.card1Title,
              desc: t.landing.card1Desc,
              tag: t.landing.card1Tag,
            },
            {
              role: 'company' as UserRole,
              icon: Building2,
              title: t.landing.card2Title,
              desc: t.landing.card2Desc,
              tag: t.landing.card2Tag,
            },
            {
              role: 'admin' as UserRole,
              icon: ShieldCheck,
              title: t.landing.card3Title,
              desc: t.landing.card3Desc,
              tag: t.landing.card3Tag,
            },
          ].map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.role}
                className="flex flex-col justify-between rounded-xl border border-border bg-surface p-6 shadow-xs hover:border-gold-border hover:-translate-y-0.5 hover:shadow-md transition-all"
              >
                <div>
                  <div className="flex items-start gap-3.5">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-border bg-surface-subtle text-navy">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="font-academic text-lg font-semibold text-text">{card.title}</h3>
                      <p className="mt-2 text-sm leading-relaxed text-text-muted">{card.desc}</p>
                    </div>
                  </div>
                </div>

                <div className="mt-6 flex items-center justify-between border-t border-border pt-4">
                  <span className="rounded-md bg-gold px-2.5 py-1 text-[11px] font-semibold text-white">
                    {card.tag}
                  </span>
                  <button
                    type="button"
                    onClick={() => enterRole(card.role)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-navy hover:text-gold cursor-pointer"
                  >
                    <span>{t.common.view}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* SECTION 2: Programas (Prácticas Pre-Profesionales vs Inside Córdoba) */}
      <section id="programas" className="scroll-mt-20 border-y border-border bg-bg-band">
        <div className="mx-auto max-w-[1600px] px-5 py-20 sm:px-8 lg:px-12 xl:px-16">
          <div className="max-w-3xl">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-gold">
              {t.landing.programsEyebrow}
            </p>
            <h2 className="mt-1 font-academic text-2xl font-semibold text-text sm:text-3xl">
              {t.landing.programsTitle}
            </h2>
            <p className="mt-2 text-sm text-text-muted sm:text-base">
              {t.landing.programsSubtitle}
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Program 1 */}
            <div className="rounded-2xl border border-border bg-surface p-7 shadow-xs hover:border-gold-border hover:-translate-y-0.5 hover:shadow-md transition-all flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-gold-border bg-gold-soft text-gold">
                    <GraduationCap className="h-5 w-5" />
                  </div>
                  <h3 className="font-academic text-xl font-semibold text-text">
                    {t.landing.prog1Title}
                  </h3>
                </div>
                <p className="text-sm leading-relaxed text-text-muted">
                  {t.landing.prog1Desc}
                </p>
                <ul className="space-y-2 text-xs text-text">
                  {[t.landing.prog1Bullet1, t.landing.prog1Bullet2, t.landing.prog1Bullet3].map(
                    (b) => (
                      <li key={b} className="flex items-start gap-2">
                        <CheckCircle2 className="h-4 w-4 text-success shrink-0 mt-0.5" />
                        <span>{b}</span>
                      </li>
                    )
                  )}
                </ul>
              </div>
              <div className="border-t border-border pt-4 flex items-center justify-between">
                <Link
                  to="/onboarding"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-navy px-4 py-2 text-xs font-semibold text-navy-fg hover:bg-navy-hover transition-colors"
                >
                  <span>{t.landing.ctaSecondary}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>

            {/* Program 2 */}
            <div className="rounded-2xl border border-border bg-surface p-7 shadow-xs hover:border-gold-border hover:-translate-y-0.5 hover:shadow-md transition-all flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-gold-border bg-gold-soft text-gold">
                    <Compass className="h-5 w-5" />
                  </div>
                  <h3 className="font-academic text-xl font-semibold text-text">
                    {t.landing.prog2Title}
                  </h3>
                </div>
                <p className="text-sm leading-relaxed text-text-muted">
                  {t.landing.prog2Desc}
                </p>
                <ul className="space-y-2 text-xs text-text">
                  {[t.landing.prog2Bullet1, t.landing.prog2Bullet2, t.landing.prog2Bullet3].map(
                    (b) => (
                      <li key={b} className="flex items-start gap-2">
                        <CheckCircle2 className="h-4 w-4 text-success shrink-0 mt-0.5" />
                        <span>{b}</span>
                      </li>
                    )
                  )}
                </ul>
              </div>
              <div className="border-t border-border pt-4 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => enterRole('student')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-gold-border bg-gold-soft px-4 py-2 text-xs font-semibold text-text hover:border-gold transition-colors cursor-pointer"
                >
                  <Briefcase className="h-3.5 w-3.5 text-gold" />
                  <span>{t.studentNav.opportunities}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 3: Empresas, Clústeres y Escalabilidad V1 -> V2 */}
      <section id="empresas" className="scroll-mt-20 bg-surface-subtle">
        <div className="mx-auto max-w-[1600px] px-5 py-20 sm:px-8 lg:px-12 xl:px-16 grid grid-cols-1 gap-10 lg:grid-cols-12 items-start">
          <div className="lg:col-span-7 space-y-5">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-gold">
                {t.landing.companiesEyebrow}
              </p>
              <h2 className="mt-1 font-academic text-2xl font-semibold text-text sm:text-3xl">
                {t.landing.companiesTitle}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-text-muted sm:text-base">
                {t.landing.workflowDesc}
              </p>
            </div>

            <ul className="space-y-2.5 text-sm text-text">
              {[
                t.landing.companiesBullet1,
                t.landing.companiesBullet2,
                t.landing.companiesBullet3,
              ].map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-gold shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>

            {/* 9 Real Córdoba Clusters */}
            <div className="pt-2">
              <div className="flex flex-wrap gap-2">
                {clusters.slice(0, 9).map((cl) => (
                  <span
                    key={cl.id}
                    className="rounded-full border border-border bg-surface px-3 py-1 text-xs font-medium text-text-muted"
                  >
                    {cl.name}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 rounded-2xl border border-gold-border bg-surface p-6 shadow-xs space-y-4">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-gold">
                {t.landing.workflowTitle}
              </p>
              <p className="mt-1 text-xs font-semibold uppercase tracking-wider text-text-muted">
                {t.landing.enterAs}
              </p>
            </div>
            <div className="grid grid-cols-1 gap-2.5">
              <button
                type="button"
                onClick={() => enterRole('student')}
                className="flex items-center justify-between rounded-lg border border-border bg-surface-subtle px-4 py-3 text-sm font-semibold text-text hover:border-gold cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <GraduationCap className="h-4 w-4 text-gold" />
                  {t.roles.student}
                </span>
                <ArrowRight className="h-4 w-4 text-text-muted" />
              </button>
              <button
                type="button"
                onClick={() => enterRole('company')}
                className="flex items-center justify-between rounded-lg border border-border bg-surface-subtle px-4 py-3 text-sm font-semibold text-text hover:border-gold cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <Building2 className="h-4 w-4 text-gold" />
                  {t.roles.company}
                </span>
                <ArrowRight className="h-4 w-4 text-text-muted" />
              </button>
              <button
                type="button"
                onClick={() => enterRole('admin')}
                className="flex items-center justify-between rounded-lg border border-gold-border bg-navy px-4 py-3 text-sm font-semibold text-navy-fg hover:bg-navy-hover cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-gold" />
                  {t.roles.admin}
                </span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Formal Footer */}
      <footer className="mt-auto border-t border-border bg-surface">
        <div className="mx-auto flex max-w-[1600px] flex-col items-center justify-between gap-3 px-5 py-6 text-xs text-text-muted sm:flex-row sm:px-8 lg:px-12 xl:px-16">
          <span>{t.brand.footer}</span>
          <div className="flex items-center gap-4">
            <Link to="/onboarding" className="hover:text-text">
              {t.studentNav.onboardingBtn}
            </Link>
            <Link to="/ingresar" className="hover:text-text">
              {t.nav.portalAccess}
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

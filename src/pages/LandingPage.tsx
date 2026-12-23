import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Briefcase,
  Building2,
  CheckCircle2,
  Compass,
  GraduationCap,
  Menu,
  ShieldCheck,
  X,
} from 'lucide-react';
import { TalentBridgeLogo } from '../components/TalentBridgeLogo';
import { GlobalControls } from '../components/GlobalControls';
import { HeroArchFrame } from '../components/HeroArchFrame';
import { useApp } from '../store/AppContext';
import { useAuth } from '../store/AuthContext';
import { useI18n } from '../i18n/I18nContext';
import type { UserRole } from '../types/domain';

type LandingSectionId = 'inicio' | 'soluciones' | 'programas' | 'empresas';

export function LandingPage() {
  const { t } = useI18n();
  const { setActiveRole, clusters } = useApp();
  const { authEnabled } = useAuth();
  const navigate = useNavigate();
  const [activeSection, setActiveSection] = useState<LandingSectionId>('inicio');
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const heroVideoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    const video = heroVideoRef.current;
    if (!video) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      video.pause();
    } else {
      video.play().catch(() => {
        // Autoplay might be blocked by browser policy; muted+playsInline handles standard cases
      });
    }
  }, []);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 14);
      if (y < 220) {
        setActiveSection('inicio');
      }
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const ids: LandingSectionId[] = ['soluciones', 'programas', 'empresas'];
    const observer = new IntersectionObserver(
      (entries) => {
        if (window.scrollY < 220) return;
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

  const scrollToTop = () => {
    setMobileMenuOpen(false);
    setActiveSection('inicio');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const scrollToSection = (id: LandingSectionId) => {
    setMobileMenuOpen(false);
    if (id === 'inicio') {
      scrollToTop();
      return;
    }
    setActiveSection(id);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const enterRole = (role: UserRole) => {
    if (!authEnabled) {
      setActiveRole(role);
    }
    if (role === 'student') navigate('/estudiante');
    if (role === 'company') navigate('/empresa/candidatos');
    if (role === 'admin') navigate('/admin');
  };

  const navLinkClass = (id: LandingSectionId) =>
    `relative py-1.5 transition-colors duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer ${
      activeSection === id
        ? 'text-gold font-semibold after:absolute after:bottom-0 after:left-0 after:right-0 after:h-[2px] after:bg-gold after:rounded-full'
        : 'text-text-muted hover:text-text'
    }`;

  return (
    <div className="min-h-screen bg-bg text-text flex flex-col">
      {/* Crisp Fixed Frosted Header — always centered and clean over video in Light & Dark */}
      <header
        className={`fixed top-0 inset-x-0 z-40 transition-[background-color,border-color,box-shadow] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          scrolled
            ? 'border-b border-border bg-surface/96 shadow-sm backdrop-blur-md'
            : 'border-b border-border/75 bg-surface/88 backdrop-blur-md dark:bg-bg/80 dark:border-border/50'
        }`}
      >
        <div className="mx-auto flex h-16 sm:h-[74px] lg:h-[80px] 2xl:h-[88px] w-full max-w-[1920px] items-center justify-between gap-2 sm:gap-3 lg:gap-4 xl:gap-5 2xl:gap-8 px-3 sm:px-5 lg:px-5 xl:px-6 2xl:px-10">
          <button
            type="button"
            onClick={scrollToTop}
            className="min-w-0 sm:shrink-0 text-left focus:outline-none cursor-pointer"
          >
            <TalentBridgeLogo landing />
          </button>

          <nav className="hidden lg:flex items-center gap-3.5 xl:gap-5 2xl:gap-9 text-[13px] xl:text-[14.5px] 2xl:text-[16px] font-medium whitespace-nowrap">
            <button
              type="button"
              onClick={scrollToTop}
              className={navLinkClass('inicio')}
            >
              {t.nav.home}
            </button>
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
            <Link
              to="/ingresar"
              className="font-semibold text-text hover:text-gold transition-colors duration-200"
            >
              {t.nav.portalAccess}
            </Link>
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2 xl:gap-2.5 2xl:gap-3.5 shrink-0">
            <GlobalControls size="lg" />
            <Link
              to="/ingresar"
              className="hidden md:inline-flex items-center gap-1.5 rounded-lg bg-navy px-3 py-2 xl:px-4 xl:py-2 2xl:px-5 2xl:py-2.5 text-[12.5px] xl:text-[14px] 2xl:text-[15.5px] font-semibold text-navy-fg hover:bg-navy-hover transition-colors duration-200 whitespace-nowrap"
            >
              {t.nav.exploreDemo}
            </Link>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? 'Cerrar menú' : 'Abrir menú'}
              aria-expanded={mobileMenuOpen}
              className="inline-flex lg:hidden items-center justify-center rounded-lg border border-border bg-surface p-1.5 text-text hover:border-gold-border hover:bg-surface-subtle transition-colors cursor-pointer shrink-0"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation Dropdown (320px - 1023px) */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-border bg-surface/98 backdrop-blur-md px-4 py-4 shadow-lg">
            <nav className="flex flex-col space-y-1 text-sm">
              <button
                type="button"
                onClick={scrollToTop}
                className={`rounded-lg px-3 py-2 text-left transition-colors cursor-pointer ${
                  activeSection === 'inicio'
                    ? 'bg-gold-soft text-gold font-medium'
                    : 'text-text hover:bg-surface-subtle'
                }`}
              >
                {t.nav.home}
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('soluciones')}
                className={`rounded-lg px-3 py-2 text-left transition-colors cursor-pointer ${
                  activeSection === 'soluciones'
                    ? 'bg-gold-soft text-gold font-medium'
                    : 'text-text hover:bg-surface-subtle'
                }`}
              >
                {t.nav.solutions}
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('programas')}
                className={`rounded-lg px-3 py-2 text-left transition-colors cursor-pointer ${
                  activeSection === 'programas'
                    ? 'bg-gold-soft text-gold font-medium'
                    : 'text-text hover:bg-surface-subtle'
                }`}
              >
                {t.nav.programs}
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('empresas')}
                className={`rounded-lg px-3 py-2 text-left transition-colors cursor-pointer ${
                  activeSection === 'empresas'
                    ? 'bg-gold-soft text-gold font-medium'
                    : 'text-text hover:bg-surface-subtle'
                }`}
              >
                {t.nav.companies}
              </button>
              <div className="pt-2 mt-2 border-t border-border flex flex-col gap-2">
                <Link
                  to="/ingresar"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-navy px-4 py-2.5 text-xs font-semibold text-navy-fg hover:bg-navy-hover transition-colors"
                >
                  <span>{t.nav.portalAccess}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </nav>
          </div>
        )}
      </header>

      {/* Hero Section — Full-viewport (100dvh) background video dimmed with dark black scrim in BOTH Light & Dark */}
      <main id="main-content" tabIndex={-1} className="flex-1 focus:outline-none">
      <section className="relative flex min-h-[100dvh] w-full items-center overflow-hidden bg-[#080E18] pt-16 sm:pt-[74px] lg:pt-[80px] 2xl:pt-[88px]">
        {/* Full-bleed high-resolution background video (dimmed with black, never milky white) */}
        <video
          ref={heroVideoRef}
          src="/hero-bg.mp4"
          autoPlay
          loop
          muted
          playsInline
          preload="auto"
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-[1] contrast-[1.06] dark:opacity-[0.76] dark:contrast-[1.04]"
        />

        {/* Dark black/charcoal scrim overlays — keeps video crisp and text ultra-legible in BOTH Light & Dark */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-black/82 via-black/52 to-black/42 dark:from-[#0B1422]/80 dark:via-[#0B1422]/40 dark:to-[#0B1422]/45"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/50 via-black/10 via-65% to-black/60"
        />

        {/* Subtle dark settle at the bottom edge of the hero video */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-24 bg-gradient-to-b from-transparent via-black/15 to-[#080E18]"
        />

        <div className="relative z-20 mx-auto w-full max-w-[1600px] px-4 pt-10 pb-24 sm:px-8 lg:px-12 lg:pt-16 lg:pb-28 xl:px-16">
          {/* Full-stage editorial hero typography over unobstructed video */}
          <div className="max-w-3xl space-y-5 sm:space-y-6">
            <h1 className="font-academic text-[1.75rem] min-[375px]:text-[2.15rem] font-medium leading-[1.1] tracking-[-0.03em] text-[#FAF8F3] sm:text-5xl lg:text-6xl xl:text-[4.15rem] drop-shadow-[0_2px_14px_rgba(0,0,0,0.45)]">
              {t.landing.heroTitle}
            </h1>

            <p className="max-w-[58ch] text-sm min-[375px]:text-[15px] font-normal leading-relaxed text-[#E2E8F0] sm:text-lg">
              {t.landing.heroDesc}
            </p>

            <div className="flex flex-col items-start sm:flex-row sm:flex-wrap sm:items-center gap-4 sm:gap-5 pt-2">
              <Link
                to="/ingresar"
                className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-lg bg-[#D3A656] px-5 py-3 sm:px-6 sm:py-3.5 text-sm font-semibold text-[#0D1829] shadow-md hover:bg-[#E0B66B] hover:-translate-y-0.5 transition-[transform,background-color] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]"
              >
                <span>{t.landing.ctaPrimary}</span>
                <ArrowRight className="h-4 w-4 shrink-0" />
              </Link>
              <Link
                to="/onboarding"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-[#FAF8F3] underline decoration-[#D3A656] underline-offset-4 hover:text-[#E0B66B] transition-colors duration-200"
              >
                <span>{t.landing.ctaSecondary}</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Inverted downward black fade transitioning from dark Hero into Ecosistema */}
      <div
        aria-hidden="true"
        className="pointer-events-none h-24 sm:h-28 w-full bg-gradient-to-b from-[#080E18] via-[#080E18]/45 via-45% to-transparent dark:from-[#080E18] dark:via-[#0B1422]/60 dark:to-transparent"
      />

      {/* SECTION 1: Soluciones — Editorial header with architectural arch visual on the right + 3-actor hairline row */}
      <section
        id="soluciones"
        className="scroll-mt-20 lg:scroll-mt-28 mx-auto w-full max-w-[1600px] px-4 pt-6 pb-14 sm:px-8 sm:pt-10 sm:pb-20 lg:px-12 xl:px-16"
      >
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-6 max-w-[56ch]">
            <h2 className="font-academic text-2xl font-medium tracking-tight text-text sm:text-3xl lg:text-4xl leading-tight">
              {t.landing.ecoTitle}
            </h2>
            <p className="mt-4 text-base leading-relaxed text-text-muted">
              {t.landing.ecoSubtitle}
            </p>
          </div>

          <div className="lg:col-span-6">
            <div className="mx-auto w-full max-w-xl lg:ml-auto lg:mr-0">
              <HeroArchFrame
                imageSrc="/hero-campus.webp"
                imageAlt="Talent Bridge Córdoba — Ecosistema académico y empresarial"
              />
            </div>
          </div>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-10 border-t border-border pt-10 md:grid-cols-3 md:gap-0 md:divide-x md:divide-border">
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
          ].map((card, idx) => {
            const Icon = card.icon;
            return (
              <div
                key={card.role}
                className={`flex flex-col justify-between space-y-6 ${
                  idx === 0 ? 'md:pr-10' : idx === 1 ? 'md:px-10' : 'md:pl-10'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-center gap-3 text-gold">
                    <Icon className="h-5 w-5 shrink-0" />
                    <span className="text-[13px] font-medium text-text-muted">{card.tag}</span>
                  </div>
                  <h3 className="font-academic text-xl font-medium text-text">{card.title}</h3>
                  <p className="text-sm leading-relaxed text-text-muted max-w-[46ch]">
                    {card.desc}
                  </p>
                </div>

                <div>
                  <button
                    type="button"
                    onClick={() => enterRole(card.role)}
                    className="group inline-flex items-center gap-1.5 text-sm font-medium text-text hover:text-gold transition-colors duration-200 cursor-pointer"
                  >
                    <span>{t.common.view}</span>
                    <ArrowRight className="h-4 w-4 text-gold transition-transform duration-200 group-hover:translate-x-1" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* SECTION 2: Programas — Distinct warm parchment split */}
      <section id="programas" className="scroll-mt-20 lg:scroll-mt-28 border-y border-border bg-bg-band">
        <div className="mx-auto max-w-[1600px] px-4 py-14 sm:px-8 sm:py-20 lg:px-12 xl:px-16">
          <div className="max-w-[60ch]">
            <h2 className="font-academic text-2xl font-medium tracking-tight text-text sm:text-3xl">
              {t.landing.programsTitle}
            </h2>
            <p className="mt-3 text-sm sm:text-base text-text-muted">
              {t.landing.programsSubtitle}
            </p>
          </div>

          <div className="mt-8 sm:mt-12 grid grid-cols-1 gap-6 sm:gap-8 lg:grid-cols-2">
            {/* Program 1 */}
            <div className="rounded-xl border border-border bg-surface p-5 sm:p-8 flex flex-col justify-between space-y-6 hover:border-gold-border transition-colors duration-200">
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <GraduationCap className="h-5 w-5 text-gold shrink-0" />
                  <h3 className="font-academic text-xl font-medium text-text">
                    {t.landing.prog1Title}
                  </h3>
                </div>
                <p className="text-sm leading-relaxed text-text-muted max-w-[54ch]">
                  {t.landing.prog1Desc}
                </p>
                <ul className="space-y-2.5 pt-1 text-sm text-text">
                  {[t.landing.prog1Bullet1, t.landing.prog1Bullet2, t.landing.prog1Bullet3].map(
                    (b) => (
                      <li key={b} className="flex items-start gap-2.5">
                        <CheckCircle2 className="h-4 w-4 text-success shrink-0 mt-1" />
                        <span>{b}</span>
                      </li>
                    )
                  )}
                </ul>
              </div>
              <div className="border-t border-border pt-5">
                <Link
                  to="/onboarding"
                  className="inline-flex items-center gap-2 rounded-lg bg-navy px-5 py-2.5 text-sm font-medium text-navy-fg hover:bg-navy-hover transition-colors duration-200"
                >
                  <span>{t.landing.ctaSecondary}</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>

            {/* Program 2 */}
            <div className="rounded-xl border border-border bg-surface p-5 sm:p-8 flex flex-col justify-between space-y-6 hover:border-gold-border transition-colors duration-200">
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <Compass className="h-5 w-5 text-gold shrink-0" />
                  <h3 className="font-academic text-xl font-medium text-text">
                    {t.landing.prog2Title}
                  </h3>
                </div>
                <p className="text-sm leading-relaxed text-text-muted max-w-[54ch]">
                  {t.landing.prog2Desc}
                </p>
                <ul className="space-y-2.5 pt-1 text-sm text-text">
                  {[t.landing.prog2Bullet1, t.landing.prog2Bullet2, t.landing.prog2Bullet3].map(
                    (b) => (
                      <li key={b} className="flex items-start gap-2.5">
                        <CheckCircle2 className="h-4 w-4 text-success shrink-0 mt-1" />
                        <span>{b}</span>
                      </li>
                    )
                  )}
                </ul>
              </div>
              <div className="border-t border-border pt-5">
                <button
                  type="button"
                  onClick={() => enterRole('student')}
                  className="group inline-flex items-center gap-2 text-sm font-medium text-text hover:text-gold transition-colors duration-200 cursor-pointer"
                >
                  <Briefcase className="h-4 w-4 text-gold" />
                  <span>{t.studentNav.opportunities}</span>
                  <ArrowRight className="h-4 w-4 text-gold transition-transform duration-200 group-hover:translate-x-1" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 3: Empresas, Clústeres y Escalabilidad V1 -> V2 */}
      <section id="empresas" className="scroll-mt-20 lg:scroll-mt-28 bg-bg">
        <div className="mx-auto max-w-[1600px] px-4 py-14 sm:px-8 sm:py-20 lg:px-12 xl:px-16 grid grid-cols-1 gap-10 lg:gap-12 lg:grid-cols-12 items-start">
          <div className="lg:col-span-7 space-y-6">
            <div className="space-y-3">
              <h2 className="font-academic text-2xl font-medium tracking-tight text-text sm:text-3xl max-w-[42ch]">
                {t.landing.companiesTitle}
              </h2>
              <p className="text-base leading-relaxed text-text-muted max-w-[58ch]">
                {t.landing.workflowDesc}
              </p>
            </div>

            <ul className="space-y-3 text-sm text-text">
              {[
                t.landing.companiesBullet1,
                t.landing.companiesBullet2,
                t.landing.companiesBullet3,
              ].map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-gold shrink-0 mt-1" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>

            {/* Clean Typographic Cluster Directory */}
            <div className="border-t border-border pt-5">
              <p className="text-[13px] font-medium text-text mb-2">
                {t.landing.stat3Val} {t.landing.stat3Label}
              </p>
              <p className="text-sm leading-7 text-text-muted">
                {clusters.slice(0, 9).map((cl, i) => (
                  <span key={cl.id}>
                    {cl.name}
                    {i < 8 && (
                      <span aria-hidden="true" className="mx-2 text-gold">
                        ·
                      </span>
                    )}
                  </span>
                ))}
              </p>
            </div>
          </div>

          <div className="lg:col-span-5 rounded-xl border border-border bg-surface p-5 sm:p-7 space-y-5">
            <div>
              <h3 className="font-academic text-lg font-medium text-text">
                {t.landing.workflowTitle}
              </h3>
              <p className="mt-1 text-sm text-text-muted">{t.landing.enterAs}</p>
            </div>
            <div className="divide-y divide-border border-y border-border">
              {[
                { role: 'student' as UserRole, icon: GraduationCap, label: t.roles.student },
                { role: 'company' as UserRole, icon: Building2, label: t.roles.company },
                { role: 'admin' as UserRole, icon: ShieldCheck, label: t.roles.admin },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.role}
                    type="button"
                    onClick={() => enterRole(item.role)}
                    className="group flex w-full items-center justify-between py-3.5 text-sm font-medium text-text hover:text-gold transition-colors duration-200 cursor-pointer"
                  >
                    <span className="flex items-center gap-3">
                      <Icon className="h-4 w-4 text-gold" />
                      <span>{item.label}</span>
                    </span>
                    <ArrowRight className="h-4 w-4 text-text-muted transition-transform duration-200 group-hover:translate-x-1 group-hover:text-gold" />
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>
      </main>

      {/* Formal Footer */}
      <footer className="mt-auto border-t border-border bg-surface">
        <div className="mx-auto flex max-w-[1600px] flex-col items-center justify-between gap-3 px-4 py-6 text-center text-xs sm:text-[13px] text-text-muted sm:flex-row sm:text-left sm:px-8 lg:px-12 xl:px-16">
          <span>{t.brand.footer}</span>
          <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-5">
            <Link to="/onboarding" className="hover:text-text transition-colors duration-200">
              {t.studentNav.onboardingBtn}
            </Link>
            <Link to="/ingresar" className="hover:text-text transition-colors duration-200">
              {t.nav.portalAccess}
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Briefcase,
  Building2,
  CheckCircle2,
  Compass,
  GraduationCap,
  ShieldCheck,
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
  const [scrolled, setScrolled] = useState(false);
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
    const onScroll = () => setScrolled(window.scrollY > 14);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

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
    `relative py-1 transition-colors duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer ${
      activeSection === id
        ? 'text-gold font-medium after:absolute after:bottom-0 after:left-0 after:right-0 after:h-[1.5px] after:bg-gold after:rounded-full'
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
        <div className="mx-auto flex h-16 max-w-[1600px] items-center justify-between gap-4 px-5 sm:px-8 lg:px-12 xl:px-16">
          <Link to="/" className="shrink-0 focus:outline-none">
            <TalentBridgeLogo />
          </Link>

          <nav className="hidden lg:flex items-center gap-7 text-sm font-normal whitespace-nowrap">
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
              className="font-medium text-text hover:text-gold transition-colors duration-200"
            >
              {t.nav.portalAccess}
            </Link>
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <GlobalControls />
            <Link
              to="/ingresar"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-lg bg-navy px-4 py-2 text-[13px] font-medium text-navy-fg hover:bg-navy-hover transition-colors duration-200 whitespace-nowrap"
            >
              {t.nav.exploreDemo}
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section — Full-viewport (100dvh) background video with high-contrast Light Mode & cinematic Dark Mode */}
      <section className="relative flex min-h-[100dvh] w-full items-center overflow-hidden bg-bg pt-16">
        {/* Full-bleed high-resolution background video (preserves user's dark:opacity-[0.76]) */}
        <video
          ref={heroVideoRef}
          src="/hero-bg.mp4"
          autoPlay
          loop
          muted
          playsInline
          preload="auto"
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-[0.42] contrast-[1.08] saturate-[0.9] dark:opacity-[0.76] dark:contrast-[1.04]"
        />

        {/* High-contrast directional veil: strong ivory protection on left in Light Mode, untouched cinematic balance in Dark Mode */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#FAF8F3]/95 via-[#FAF8F3]/75 to-[#FAF8F3]/45 dark:from-bg/74 dark:via-bg/30 dark:to-bg/38"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-bg/20 via-transparent via-78% to-bg/92"
        />

        <div className="relative z-10 mx-auto grid w-full max-w-[1600px] grid-cols-1 items-center gap-12 px-5 py-12 sm:px-8 lg:grid-cols-12 lg:gap-16 lg:px-12 lg:py-16 xl:px-16">
          {/* Left editorial column */}
          <div className="lg:col-span-6 space-y-6">
            <h1 className="font-academic text-4xl font-medium leading-[1.06] tracking-[-0.03em] text-[#0D213D] dark:text-text sm:text-5xl xl:text-[3.75rem] drop-shadow-[0_1px_14px_rgba(250,248,243,0.85)] dark:drop-shadow-none">
              {t.landing.heroTitle}
            </h1>

            <p className="max-w-[58ch] text-base font-normal leading-relaxed text-[#1E3352] dark:text-text-muted sm:text-[1.0625rem]">
              {t.landing.heroDesc}
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                to="/ingresar"
                className="inline-flex items-center gap-2 rounded-lg bg-navy px-6 py-3.5 text-sm font-medium text-navy-fg shadow-md hover:bg-navy-hover hover:-translate-y-0.5 transition-[transform,background-color] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]"
              >
                <span>{t.landing.ctaPrimary}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/onboarding"
                className="inline-flex items-center gap-1.5 rounded-lg border border-border-strong bg-surface/90 px-4 py-3 text-sm font-medium text-[#0D213D] shadow-xs backdrop-blur-xs hover:border-gold hover:text-gold transition-colors duration-200 dark:border-transparent dark:bg-transparent dark:px-0 dark:py-0 dark:text-text dark:shadow-none dark:underline dark:decoration-gold-border dark:underline-offset-4"
              >
                <span>{t.landing.ctaSecondary}</span>
              </Link>
            </div>

            <p className="pt-1 text-[13px] font-medium text-[#243957] dark:font-normal dark:text-text-muted">
              {t.landing.endorsement}
            </p>
          </div>

          {/* Right ornate architectural arch frame — crisp contrast in Light Mode */}
          <div className="lg:col-span-6">
            <div className="relative mx-auto w-full max-w-2xl xl:max-w-[760px]">
              <HeroArchFrame
                imageSrc="/hero-campus.jpg"
                imageAlt="Talent Bridge Córdoba — Campus e innovación"
              />
              {/* High-contrast frosted caption strip in Light Mode, seamless text strip in Dark Mode */}
              <div className="mt-4 flex justify-center">
                <div className="inline-flex flex-wrap items-center justify-center gap-x-4 gap-y-1 rounded-full border border-border-strong/80 bg-surface/92 px-5 py-1.5 text-[13px] text-[#1E3352] shadow-sm backdrop-blur-sm dark:border-transparent dark:bg-transparent dark:px-0 dark:py-0 dark:text-text-muted dark:shadow-none dark:backdrop-blur-none">
                  <span className="font-semibold text-[#0D213D] dark:font-medium dark:text-text">
                    {t.landing.chipHub}
                  </span>
                  <span aria-hidden="true" className="text-gold">·</span>
                  <span>{t.landing.chipCompanies}</span>
                  <span aria-hidden="true" className="text-gold">·</span>
                  <span>{t.landing.chipCountries}</span>
                  <span aria-hidden="true" className="text-gold">·</span>
                  <span>{t.landing.chipMatch}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Editorial Metrics Band — Hairline dividers + tabular-nums */}
      <section className="border-y border-border bg-bg-band">
        <div className="mx-auto grid max-w-[1600px] grid-cols-1 items-center gap-8 px-5 py-12 sm:px-8 lg:grid-cols-12 lg:px-12 xl:px-16">
          <div className="lg:col-span-5">
            <h2 className="font-academic text-xl font-medium leading-snug text-text sm:text-2xl max-w-[38ch]">
              {t.landing.focusTitle}
            </h2>
          </div>

          <div className="lg:col-span-7 grid grid-cols-2 gap-y-6 sm:grid-cols-4 sm:divide-x sm:divide-border">
            {[
              { val: t.landing.stat1Val, label: t.landing.stat1Label },
              { val: t.landing.stat2Val, label: t.landing.stat2Label },
              { val: t.landing.stat3Val, label: t.landing.stat3Label },
              { val: t.landing.stat4Val, label: t.landing.stat4Label },
            ].map((s, idx) => (
              <div key={s.label} className={idx === 0 ? 'sm:pr-6' : 'sm:px-6'}>
                <div className="font-academic tabular-nums-clean text-3xl font-medium tracking-tight text-text sm:text-4xl">
                  {s.val}
                </div>
                <div className="mt-1.5 text-[13px] text-text-muted">{s.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 1: Soluciones — Open architectural 3-column rhythm separated by fine hairlines (no heavy card cages) */}
      <section
        id="soluciones"
        className="scroll-mt-20 mx-auto w-full max-w-[1600px] px-5 py-20 sm:px-8 lg:px-12 xl:px-16"
      >
        <div className="max-w-[60ch]">
          <h2 className="font-academic text-2xl font-medium tracking-tight text-text sm:text-3xl">
            {t.landing.ecoTitle}
          </h2>
          <p className="mt-3 text-base text-text-muted">
            {t.landing.ecoSubtitle}
          </p>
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
      <section id="programas" className="scroll-mt-20 border-y border-border bg-bg-band">
        <div className="mx-auto max-w-[1600px] px-5 py-20 sm:px-8 lg:px-12 xl:px-16">
          <div className="max-w-[60ch]">
            <h2 className="font-academic text-2xl font-medium tracking-tight text-text sm:text-3xl">
              {t.landing.programsTitle}
            </h2>
            <p className="mt-3 text-base text-text-muted">
              {t.landing.programsSubtitle}
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-8 lg:grid-cols-2">
            {/* Program 1 */}
            <div className="rounded-xl border border-border bg-surface p-8 flex flex-col justify-between space-y-6 hover:border-gold-border transition-colors duration-200">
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
            <div className="rounded-xl border border-border bg-surface p-8 flex flex-col justify-between space-y-6 hover:border-gold-border transition-colors duration-200">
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
      <section id="empresas" className="scroll-mt-20 bg-bg">
        <div className="mx-auto max-w-[1600px] px-5 py-20 sm:px-8 lg:px-12 xl:px-16 grid grid-cols-1 gap-12 lg:grid-cols-12 items-start">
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

            {/* Clean Typographic Cluster Directory (instead of a wall of pill tags) */}
            <div className="border-t border-border pt-5">
              <p className="text-[13px] font-medium text-text mb-2">
                {t.landing.chipCompanies}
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

          <div className="lg:col-span-5 rounded-xl border border-border bg-surface p-7 space-y-5">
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

      {/* Formal Footer */}
      <footer className="mt-auto border-t border-border bg-surface">
        <div className="mx-auto flex max-w-[1600px] flex-col items-center justify-between gap-3 px-5 py-6 text-[13px] text-text-muted sm:flex-row sm:px-8 lg:px-12 xl:px-16">
          <span>{t.brand.footer}</span>
          <div className="flex items-center gap-5">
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

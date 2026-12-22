import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Accessibility,
  ArrowLeft,
  ArrowRight,
  Check,
  Download,
  FileText,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import { TalentBridgeLogo } from '../../components/TalentBridgeLogo';
import { GlobalControls } from '../../components/GlobalControls';
import { useApp } from '../../store/AppContext';
import { useAuth } from '../../store/AuthContext';
import { useI18n } from '../../i18n/I18nContext';
import { normalizeSkillSlug } from '../../lib/matching';
import { validateCvFile } from '../../lib/security';
import { downloadStudentCvPdf, getStudentCvPdfFilename } from '../../lib/cvPdfGenerator';
import type {
  CefrLevel,
  LanguageEntry,
  Modality,
  ProgramType,
  SkillEntry,
} from '../../types/domain';

const CEFR_LEVELS: CefrLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
const COMMON_LANGUAGES = ['Español', 'Inglés', 'Portugués', 'Italiano', 'Francés', 'Alemán'];
const MODALITIES: Modality[] = ['presencial', 'hibrida', 'remota'];

export function StudentOnboardingPage() {
  const { state, universities, addCustomSkillToCatalog, createStudentProfile, setActiveRole } =
    useApp();
  const { profile } = useAuth();
  const { t, locale } = useI18n();
  const navigate = useNavigate();

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [cvUploadError, setCvUploadError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Step 1 — Tus datos y CV (SIN Universidad de origen, SIN Nivel; Carrera manual!)
  const [cvFilename, setCvFilename] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [country, setCountry] = useState('Italia');
  const [career, setCareer] = useState('');
  const [universityId, setUniversityId] = useState(universities[0].id);
  const [universityOther, setUniversityOther] = useState('');
  const [programType, setProgramType] = useState<ProgramType>('practica_pre_profesional');
  const [languages, setLanguages] = useState<LanguageEntry[]>([
    { language: 'Español', level: 'B2', isNative: false },
    { language: 'Inglés', level: 'C1', isNative: false },
  ]);

  // Step 2 — Habilidades (escala 1-10, SIN textos sugeridos por nivel, CON alta libre!)
  const [skills, setSkills] = useState<SkillEntry[]>([
    { slug: 'python', displayName: 'Python', level: 7 },
    { slug: 'excel-avanzado', displayName: 'Excel y Planillas', level: 8 },
  ]);
  const [skillQuery, setSkillQuery] = useState('');

  // Step 3 — Disponibilidad (SIN selector de Clusters!)
  const [availableFrom, setAvailableFrom] = useState('2026-09-01');
  const [availableTo, setAvailableTo] = useState('2026-12-15');
  const [hoursPerWeek, setHoursPerWeek] = useState(25);
  const [modalities, setModalities] = useState<Modality[]>(['presencial', 'hibrida', 'remota']);
  const [docsReady, setDocsReady] = useState(true);
  const [accessibilityNotes, setAccessibilityNotes] = useState('');

  // Step 4 — Consentimiento explícito (sin anonimizar)
  const [consentAccepted, setConsentAccepted] = useState(false);

  const simulateCvAutofill = () => {
    setCvFilename('CV_Sofia_Moretti_2026.pdf');
    setFirstName('Sofía');
    setLastName('Moretti');
    setEmail('sofia.moretti@polimi.it');
    setPhone('+54 9 351 644-9102');
    setCountry('Italia');
    setCareer('Arquitectura y Diseño Digital');
    setUniversityId('uni-unc');
    setSkills([
      { slug: 'autocad', displayName: 'AutoCAD', level: 8 },
      { slug: 'revit-bim', displayName: 'Revit / BIM', level: 7 },
      { slug: 'photoshop', displayName: 'Adobe Photoshop', level: 8 },
    ]);
  };

  // Prefill email and name when authenticated via Supabase Auth
  useEffect(() => {
    if (profile?.email && !email) {
      setEmail(profile.email);
    }
    if (profile?.fullName && !firstName && !lastName) {
      const parts = profile.fullName.trim().split(/\s+/);
      if (parts.length >= 2) {
        setFirstName(parts[0]);
        setLastName(parts.slice(1).join(' '));
      } else if (parts.length === 1) {
        setFirstName(parts[0]);
      }
    }
  }, [profile, email, firstName, lastName]);

  const handleCvFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const check = validateCvFile(f);
    if (!check.valid) {
      setCvUploadError(check.error);
      return;
    }
    setCvUploadError(null);
    setCvFilename(f.name);
  };

  const filteredCatalog = state.skillsCatalog.filter((item) => {
    const q = skillQuery.trim().toLowerCase();
    const alreadyAdded = skills.some((s) => s.slug === item.slug);
    if (alreadyAdded) return false;
    if (!q) return true;
    return item.displayName.toLowerCase().includes(q);
  });

  const handleAddCatalogSkill = (slug: string, displayName: string) => {
    if (skills.some((s) => s.slug === slug)) return;
    setSkills((prev) => [...prev, { slug, displayName, level: 6 }]);
    setSkillQuery('');
  };

  const handleAddCustomSkill = () => {
    const clean = skillQuery.trim();
    if (!clean) return;
    const slug = normalizeSkillSlug(clean);
    if (skills.some((s) => s.slug === slug)) {
      setSkillQuery('');
      return;
    }
    const created = addCustomSkillToCatalog(clean);
    setSkills((prev) => [...prev, { slug: created.slug, displayName: created.displayName, level: 6, isCustom: true }]);
    setSkillQuery('');
  };

  const updateSkillLevel = (slug: string, level: number) => {
    setSkills((prev) => prev.map((s) => (s.slug === slug ? { ...s, level } : s)));
  };

  const removeSkill = (slug: string) => {
    setSkills((prev) => prev.filter((s) => s.slug !== slug));
  };

  const toggleModality = (mod: Modality) => {
    setModalities((prev) =>
      prev.includes(mod) ? (prev.length > 1 ? prev.filter((m) => m !== mod) : prev) : [...prev, mod]
    );
  };

  const canProceedStep1 =
    firstName.trim().length > 0 &&
    lastName.trim().length > 0 &&
    email.trim().length > 0 &&
    career.trim().length > 0;

  const canProceedStep2 = skills.length > 0;
  const canSubmit = canProceedStep1 && canProceedStep2 && consentAccepted;

  const buildProfilePayload = (asDraft: boolean) => {
    const cleanFirst = firstName.trim() || 'Estudiante';
    const cleanLast = lastName.trim() || 'Internacional';
    return {
      firstName: cleanFirst,
      lastName: cleanLast,
      email: email.trim() || 'estudiante@talentbridge.cba',
      phone: phone.trim() || '+54 9 351 000-0000',
      country: country.trim() || 'Internacional',
      career: career.trim() || 'Carrera universitaria',
      universityId,
      universityOther: universityId === 'other' ? universityOther.trim() : undefined,
      programType,
      languages,
      skills,
      cvFilename:
        cvFilename || getStudentCvPdfFilename({ firstName: cleanFirst, lastName: cleanLast }),
      cvSummary: `${career.trim() || 'Estudiante internacional'} · ${country.trim()}. Habilidades destacadas: ${skills
        .slice(0, 4)
        .map((s) => `${s.displayName} (${s.level}/10)`)
        .join(', ')}.`,
      availableFrom,
      availableTo,
      hoursPerWeek,
      modalities,
      docsReady,
      accessibilityNotes: accessibilityNotes.trim() || undefined,
      privacyConsentAt: consentAccepted ? new Date().toISOString() : null,
      profileStatus: (asDraft ? 'draft' : 'pending_validation') as 'draft' | 'pending_validation',
    };
  };

  const handleFinish = async (asDraft: boolean) => {
    if (submitting) return;
    setSubmitting(true);
    try {
      await createStudentProfile(buildProfilePayload(asDraft));
      setActiveRole('student');
      navigate('/estudiante');
    } finally {
      setSubmitting(false);
    }
  };

  const stepLabels = [
    t.onboarding.step1,
    t.onboarding.step2,
    t.onboarding.step3,
    t.onboarding.step4,
  ];

  return (
    <div className="min-h-screen bg-bg text-text flex flex-col">
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex h-14 sm:h-16 max-w-6xl items-center justify-between gap-2 px-3.5 sm:px-8">
          <Link to="/" className="flex items-center gap-2 min-w-0">
            <TalentBridgeLogo />
          </Link>
          <GlobalControls />
        </div>
      </header>

      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto w-full max-w-4xl flex-1 px-4 py-6 sm:px-8 sm:py-8 focus:outline-none"
      >
        {/* Progress bar */}
        <div className="mb-8">
          <div className="flex items-center justify-between text-xs font-semibold text-text-muted">
            <span>
              {t.onboarding.stepOf} {step} {t.onboarding.of} 4
            </span>
            <span className="text-gold">{stepLabels[step - 1]}</span>
          </div>
          <div className="mt-2.5 grid grid-cols-4 gap-2">
            {[1, 2, 3, 4].map((idx) => (
              <div key={idx} className="space-y-1.5">
                <div
                  className={`h-1.5 rounded-full transition-colors ${
                    idx < step ? 'bg-navy' : idx === step ? 'bg-gold' : 'bg-border'
                  }`}
                />
                <p
                  className={`hidden sm:block text-[11px] font-medium truncate ${
                    idx === step ? 'text-text font-semibold' : 'text-text-muted'
                  }`}
                >
                  {idx < step ? '✓ ' : ''}
                  {stepLabels[idx - 1]}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Card Container */}
        <div className="rounded-2xl border border-border bg-surface p-6 shadow-sm sm:p-8">
          {/* STEP 1 */}
          {step === 1 && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h1 className="font-academic text-2xl font-bold text-text">
                  {t.onboarding.step1}
                </h1>
                <button
                  type="button"
                  onClick={simulateCvAutofill}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-gold-border bg-gold-soft px-3 py-1.5 text-xs font-semibold text-gold hover:border-gold cursor-pointer"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  {t.onboarding.simulateExtract}
                </button>
              </div>

              {/* CV Upload */}
              <div className="rounded-xl border border-dashed border-border-strong bg-surface-subtle p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-surface border border-border text-gold">
                      {cvFilename ? <FileText className="h-5 w-5" /> : <Upload className="h-5 w-5" />}
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-text">
                        {cvFilename ? `${t.onboarding.cvLoaded}: ${cvFilename}` : t.onboarding.uploadCv}
                      </p>
                      <p className="text-[11px] text-text-muted">PDF, DOC, DOCX · máx. 10 MB</p>
                    </div>
                  </div>
                  <label className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-text hover:border-gold cursor-pointer">
                    <Upload className="h-3.5 w-3.5" />
                    <span>{cvFilename ? t.onboarding.useOtherFile : 'Seleccionar'}</span>
                    <input
                      type="file"
                      accept=".pdf,.doc,.docx"
                      onChange={handleCvFileChange}
                      className="hidden"
                    />
                  </label>
                </div>
                {cvUploadError && (
                  <p className="mt-2 text-xs font-medium text-danger">{cvUploadError}</p>
                )}
              </div>

              {/* Basic personal fields */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-text-muted">
                    {t.onboarding.firstName} *
                  </label>
                  <input
                    type="text"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-border bg-surface-subtle px-3 py-2 text-sm text-text focus:border-gold focus:outline-none"
                    placeholder="Ej.: María"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-text-muted">
                    {t.onboarding.lastName} *
                  </label>
                  <input
                    type="text"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-border bg-surface-subtle px-3 py-2 text-sm text-text focus:border-gold focus:outline-none"
                    placeholder="Ej.: Rossi"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-text-muted">
                    {t.onboarding.email} *
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-border bg-surface-subtle px-3 py-2 text-sm text-text focus:border-gold focus:outline-none"
                    placeholder="nombre@universidad.edu"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-text-muted">
                    {t.onboarding.phone}
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-border bg-surface-subtle px-3 py-2 text-sm text-text focus:border-gold focus:outline-none"
                    placeholder="+54 9 351 ..."
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-text-muted">
                    {t.onboarding.country}
                  </label>
                  <input
                    type="text"
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-border bg-surface-subtle px-3 py-2 text-sm text-text focus:border-gold focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-text-muted">
                    {t.onboarding.program}
                  </label>
                  <select
                    value={programType}
                    onChange={(e) => setProgramType(e.target.value as ProgramType)}
                    className="mt-1 w-full rounded-lg border border-border bg-surface-subtle px-3 py-2 text-sm text-text focus:border-gold focus:outline-none"
                  >
                    <option value="practica_pre_profesional">
                      {t.programs.practica_pre_profesional}
                    </option>
                    <option value="inside_cordoba">{t.programs.inside_cordoba}</option>
                  </select>
                </div>
              </div>

              {/* Academic info: ONLY Career (manual) + University in Córdoba */}
              <div className="space-y-4 border-t border-border pt-5">
                <div>
                  <label className="block text-xs font-semibold text-text-muted">
                    {t.onboarding.career} *
                  </label>
                  <input
                    type="text"
                    value={career}
                    onChange={(e) => setCareer(e.target.value)}
                    placeholder={t.onboarding.careerPlaceholder}
                    className="mt-1 w-full rounded-lg border border-border bg-surface-subtle px-3 py-2 text-sm text-text focus:border-gold focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-text-muted">
                    {t.onboarding.universityCba}
                  </label>
                  <select
                    value={universityId}
                    onChange={(e) => setUniversityId(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-border bg-surface-subtle px-3 py-2 text-sm text-text focus:border-gold focus:outline-none"
                  >
                    {universities.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.shortName} · {u.name}
                      </option>
                    ))}
                    <option value="other">{t.onboarding.universityOther}</option>
                  </select>

                  {universityId === 'other' && (
                    <input
                      type="text"
                      value={universityOther}
                      onChange={(e) => setUniversityOther(e.target.value)}
                      placeholder="Escribí el nombre de tu institución..."
                      className="mt-2 w-full rounded-lg border border-border bg-surface-subtle px-3 py-2 text-sm text-text focus:border-gold focus:outline-none"
                    />
                  )}
                </div>
              </div>

              {/* Languages */}
              <div className="space-y-3 border-t border-border pt-5">
                <label className="block text-xs font-semibold text-text-muted">
                  {t.onboarding.languages}
                </label>
                {languages.map((lang, idx) => (
                  <div
                    key={idx}
                    className="flex flex-wrap items-center gap-2 rounded-lg border border-border bg-surface-subtle p-2.5"
                  >
                    <select
                      value={lang.language}
                      onChange={(e) =>
                        setLanguages((prev) =>
                          prev.map((l, i) => (i === idx ? { ...l, language: e.target.value } : l))
                        )
                      }
                      className="flex-1 min-w-[130px] rounded-md border border-border bg-surface px-2.5 py-1.5 text-xs text-text"
                    >
                      {COMMON_LANGUAGES.map((l) => (
                        <option key={l} value={l}>
                          {l}
                        </option>
                      ))}
                    </select>
                    <select
                      value={lang.isNative ? 'C2' : lang.level}
                      disabled={lang.isNative}
                      onChange={(e) =>
                        setLanguages((prev) =>
                          prev.map((l, i) =>
                            i === idx ? { ...l, level: e.target.value as CefrLevel } : l
                          )
                        )
                      }
                      className="w-24 rounded-md border border-border bg-surface px-2.5 py-1.5 text-xs text-text disabled:opacity-50"
                    >
                      {CEFR_LEVELS.map((lv) => (
                        <option key={lv} value={lv}>
                          {lv}
                        </option>
                      ))}
                    </select>
                    <label className="inline-flex items-center gap-1.5 text-xs font-medium text-text px-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={lang.isNative}
                        onChange={(e) =>
                          setLanguages((prev) =>
                            prev.map((l, i) =>
                              i === idx
                                ? {
                                    ...l,
                                    isNative: e.target.checked,
                                    level: e.target.checked ? 'Nativo' : 'B2',
                                  }
                                : l
                            )
                          )
                        }
                      />
                      {t.onboarding.native}
                    </label>
                    {languages.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setLanguages((prev) => prev.filter((_, i) => i !== idx))}
                        className="rounded p-1 text-text-muted hover:text-danger cursor-pointer"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() =>
                    setLanguages((prev) => [
                      ...prev,
                      { language: 'Portugués', level: 'B1', isNative: false },
                    ])
                  }
                  className="text-xs font-semibold text-gold hover:underline cursor-pointer"
                >
                  {t.onboarding.addLanguage}
                </button>
              </div>
            </div>
          )}

          {/* STEP 2 — Escala 1-10 + Alta Libre + SIN sugerencias de texto */}
          {step === 2 && (
            <div className="space-y-6">
              <div>
                <h1 className="font-academic text-2xl font-bold text-text">
                  {t.onboarding.skillsTitle}
                </h1>
                <p className="mt-1 text-sm text-text-muted">{t.onboarding.skillsSubtitle}</p>
              </div>

              {/* Active skills list with 1-10 slider */}
              <div className="space-y-3">
                {skills.map((skill) => (
                  <div
                    key={skill.slug}
                    className="rounded-xl border border-border bg-surface-subtle p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-text">
                          {skill.displayName}
                        </span>
                        {skill.isCustom && (
                          <span className="rounded bg-gold-soft px-1.5 py-0.5 text-[10px] font-semibold text-gold">
                            Manual
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="rounded-md bg-navy px-2.5 py-0.5 text-xs font-bold text-navy-fg">
                          {skill.level} / 10
                        </span>
                        <button
                          type="button"
                          onClick={() => removeSkill(skill.slug)}
                          className="rounded p-1 text-text-muted hover:text-danger cursor-pointer"
                          aria-label="Quitar"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    <div className="mt-3">
                      <input
                        type="range"
                        min={1}
                        max={10}
                        step={1}
                        value={skill.level}
                        onChange={(e) => updateSkillLevel(skill.slug, Number(e.target.value))}
                        className="tb-slider w-full"
                      />
                      <div className="mt-1.5 flex items-center justify-between text-[11px] font-medium text-text-muted">
                        <span>{t.onboarding.scaleBasic}</span>
                        <span>{t.onboarding.scaleMid}</span>
                        <span>{t.onboarding.scaleAdv}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Search & Custom Skill Adder */}
              <div className="rounded-xl border border-dashed border-border-strong bg-surface p-4 space-y-3">
                <div className="relative">
                  <Search className="h-4 w-4 text-text-muted absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={skillQuery}
                    onChange={(e) => setSkillQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && skillQuery.trim()) {
                        e.preventDefault();
                        if (filteredCatalog.length > 0) {
                          handleAddCatalogSkill(
                            filteredCatalog[0].slug,
                            filteredCatalog[0].displayName
                          );
                        } else {
                          handleAddCustomSkill();
                        }
                      }
                    }}
                    placeholder={t.onboarding.searchSkill}
                    className="w-full rounded-lg border border-border bg-surface-subtle pl-9 pr-3 py-2.5 text-sm text-text focus:border-gold focus:outline-none"
                  />
                </div>

                {/* Quick catalog chips */}
                {filteredCatalog.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {filteredCatalog.slice(0, 10).map((item) => (
                      <button
                        key={item.slug}
                        type="button"
                        onClick={() => handleAddCatalogSkill(item.slug, item.displayName)}
                        className="inline-flex items-center gap-1 rounded-full border border-border bg-surface-subtle px-3 py-1 text-xs font-medium text-text hover:border-gold hover:bg-gold-soft transition-colors cursor-pointer"
                      >
                        <Plus className="h-3 w-3 text-gold" />
                        {item.displayName}
                      </button>
                    ))}
                  </div>
                ) : (
                  skillQuery.trim().length > 0 && (
                    <div className="rounded-lg border border-gold-border bg-gold-soft p-3 flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs text-text">{t.onboarding.noCatalogMatch}</span>
                      <button
                        type="button"
                        onClick={handleAddCustomSkill}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-navy px-3 py-1.5 text-xs font-semibold text-navy-fg hover:bg-navy-hover cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        {t.onboarding.addCustomSkill}: &ldquo;{skillQuery.trim()}&rdquo;
                      </button>
                    </div>
                  )
                )}

                {/* Always allow adding exact typed term even if partial match exists */}
                {skillQuery.trim().length > 1 &&
                  filteredCatalog.length > 0 &&
                  !filteredCatalog.some(
                    (f) => f.displayName.toLowerCase() === skillQuery.trim().toLowerCase()
                  ) && (
                    <button
                      type="button"
                      onClick={handleAddCustomSkill}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-gold hover:underline cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      {t.onboarding.addCustomSkill}: &ldquo;{skillQuery.trim()}&rdquo;
                    </button>
                  )}
              </div>
            </div>
          )}

          {/* STEP 3 — Disponibilidad (SIN selector de Clusters) */}
          {step === 3 && (
            <div className="space-y-6">
              <h1 className="font-academic text-2xl font-bold text-text">
                {t.onboarding.availTitle}
              </h1>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-text-muted">
                    {t.onboarding.from}
                  </label>
                  <input
                    type="date"
                    value={availableFrom}
                    onChange={(e) => setAvailableFrom(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-border bg-surface-subtle px-3 py-2 text-sm text-text"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-text-muted">
                    {t.onboarding.to}
                  </label>
                  <input
                    type="date"
                    value={availableTo}
                    onChange={(e) => setAvailableTo(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-border bg-surface-subtle px-3 py-2 text-sm text-text"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="text-text-muted">{t.onboarding.hoursPerWeek}</span>
                  <span className="text-gold text-sm font-bold">{hoursPerWeek} h</span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={40}
                  step={5}
                  value={hoursPerWeek}
                  onChange={(e) => setHoursPerWeek(Number(e.target.value))}
                  className="tb-slider mt-2 w-full"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-text-muted">
                  {t.onboarding.modalities}
                </label>
                <div className="mt-2 flex flex-wrap gap-2">
                  {MODALITIES.map((mod) => {
                    const active = modalities.includes(mod);
                    return (
                      <button
                        key={mod}
                        type="button"
                        onClick={() => toggleModality(mod)}
                        className={`rounded-full border px-4 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                          active
                            ? 'border-gold bg-gold-soft text-text'
                            : 'border-border bg-surface-subtle text-text-muted hover:text-text'
                        }`}
                      >
                        {active ? '✓ ' : ''}
                        {t.modalities[mod]}
                      </button>
                    );
                  })}
                </div>
              </div>

              <label className="flex items-start gap-3 rounded-xl border border-border bg-surface-subtle p-4 cursor-pointer">
                <input
                  type="checkbox"
                  checked={docsReady}
                  onChange={(e) => setDocsReady(e.target.checked)}
                  className="mt-0.5 h-4 w-4"
                />
                <span className="text-xs leading-relaxed text-text">
                  {t.onboarding.docsReadyLabel}
                </span>
              </label>

              {/* Optional reasonable accommodations (never affects matching score) */}
              <div className="space-y-1.5 border-t border-border pt-4">
                <label
                  htmlFor="onboarding-a11y-notes"
                  className="flex items-center gap-1.5 text-xs font-semibold text-text"
                >
                  <Accessibility className="h-4 w-4 text-gold shrink-0" />
                  <span>{t.accessibility.studentNotesTitle}</span>
                </label>
                <p className="text-xs leading-relaxed text-text-muted">
                  {t.accessibility.studentNotesHint}
                </p>
                <textarea
                  id="onboarding-a11y-notes"
                  rows={3}
                  maxLength={1500}
                  value={accessibilityNotes}
                  onChange={(e) => setAccessibilityNotes(e.target.value)}
                  placeholder={t.accessibility.studentNotesPlaceholder}
                  className="mt-1 w-full rounded-lg border border-border bg-surface-subtle p-3 text-sm text-text focus:border-gold focus:outline-none"
                />
              </div>
            </div>
          )}

          {/* STEP 4 — Consentimiento explícito de visibilidad completa */}
          {step === 4 && (
            <div className="space-y-6">
              <h1 className="font-academic text-2xl font-bold text-text">
                {t.onboarding.consentTitle}
              </h1>

              {/* Summary box */}
              <div className="rounded-xl border border-border bg-surface-subtle p-4 space-y-2 text-xs">
                <div className="flex flex-wrap justify-between gap-2">
                  <span className="font-semibold text-text">
                    {firstName} {lastName} · {country}
                  </span>
                  <span className="text-gold font-semibold">{t.programs[programType]}</span>
                </div>
                <p className="text-text-muted">
                  {career} · {availableFrom} → {availableTo} · {hoursPerWeek} h/sem
                </p>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {skills.map((s) => (
                    <span
                      key={s.slug}
                      className="rounded-md border border-border bg-surface px-2 py-0.5 text-[11px] font-medium text-text"
                    >
                      {s.displayName}: <strong>{s.level}/10</strong>
                    </span>
                  ))}
                </div>
                <div className="pt-2 border-t border-border">
                  <button
                    type="button"
                    onClick={() =>
                      void downloadStudentCvPdf({
                        student: { id: 'preview', ...buildProfilePayload(false) },
                        universities,
                        locale,
                      })
                    }
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-text underline decoration-gold-border underline-offset-4 hover:text-gold transition-colors duration-200 cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5 text-gold" />
                    {t.student.exportData}
                  </button>
                </div>
              </div>

              {/* Explicit non-anonymous visibility policy */}
              <div className="rounded-xl border border-gold-border bg-gold-soft p-5 space-y-3">
                <div className="flex items-center gap-2 text-gold font-semibold text-sm">
                  <ShieldCheck className="h-5 w-5" />
                  <span>{t.onboarding.consentBoxTitle}</span>
                </div>
                <p className="text-xs leading-relaxed text-text">{t.onboarding.consentText}</p>
                <label className="flex items-start gap-2.5 pt-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={consentAccepted}
                    onChange={(e) => setConsentAccepted(e.target.checked)}
                    className="mt-0.5 h-4 w-4"
                  />
                  <span className="text-xs font-semibold text-text">
                    {t.onboarding.consentCheck}
                  </span>
                </label>
              </div>
            </div>
          )}

          {/* Footer actions */}
          <div className="mt-8 flex items-center justify-between border-t border-border pt-5">
            {step > 1 ? (
              <button
                type="button"
                onClick={() => setStep((s) => (s - 1) as 1 | 2 | 3 | 4)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-border px-4 py-2 text-xs font-semibold text-text hover:border-gold cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                {t.onboarding.back}
              </button>
            ) : (
              <Link
                to="/ingresar"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-text-muted hover:text-text"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                {t.nav.portalAccess}
              </Link>
            )}

            {step < 4 ? (
              <button
                type="button"
                disabled={(step === 1 && !canProceedStep1) || (step === 2 && !canProceedStep2)}
                onClick={() => setStep((s) => (s + 1) as 1 | 2 | 3 | 4)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-navy px-5 py-2.5 text-xs font-semibold text-navy-fg hover:bg-navy-hover disabled:opacity-40 cursor-pointer"
              >
                <span>{t.onboarding.next}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleFinish(true)}
                  className="rounded-lg border border-border px-4 py-2.5 text-xs font-semibold text-text hover:border-gold cursor-pointer"
                >
                  {t.onboarding.saveDraft}
                </button>
                <button
                  type="button"
                  disabled={!canSubmit}
                  onClick={() => handleFinish(false)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-navy px-5 py-2.5 text-xs font-semibold text-navy-fg hover:bg-navy-hover disabled:opacity-40 cursor-pointer"
                >
                  <Check className="h-4 w-4" />
                  {t.onboarding.submitProfile}
                </button>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

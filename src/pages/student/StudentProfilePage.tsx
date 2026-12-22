import { useEffect, useState } from 'react';
import { Check, Download, Plus, Search, ShieldAlert, Upload, X } from 'lucide-react';
import { PortalLayout } from '../../components/PortalLayout';
import { useApp } from '../../store/AppContext';
import { useI18n } from '../../i18n/I18nContext';
import { normalizeSkillSlug } from '../../lib/matching';
import { downloadStudentCvPdf, getStudentCvPdfFilename } from '../../lib/cvPdfGenerator';
import type { Modality, ProgramType, StudentProfile } from '../../types/domain';

const MODALITIES: Modality[] = ['presencial', 'hibrida', 'remota'];

export function StudentProfilePage() {
  const {
    state,
    activeStudent,
    universities,
    updateStudentProfile,
    addCustomSkillToCatalog,
    requestStudentDeletion,
  } = useApp();
  const { t, locale } = useI18n();

  const [draft, setDraft] = useState<StudentProfile>(activeStudent);
  const [skillQuery, setSkillQuery] = useState('');
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    setDraft(activeStudent);
  }, [activeStudent]);

  const filteredCatalog = state.skillsCatalog.filter((c) => {
    const q = skillQuery.trim().toLowerCase();
    if (draft.skills.some((s) => s.slug === c.slug)) return false;
    return !q || c.displayName.toLowerCase().includes(q);
  });

  const handleSave = () => {
    const nextDraft: StudentProfile = {
      ...draft,
      cvFilename: draft.cvFilename?.trim() || getStudentCvPdfFilename(draft),
    };
    setDraft(nextDraft);
    updateStudentProfile(nextDraft);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  };

  const handleAddSkill = (slug: string, displayName: string, isCustom = false) => {
    if (draft.skills.some((s) => s.slug === slug)) return;
    setDraft((prev) => ({
      ...prev,
      skills: [...prev.skills, { slug, displayName, level: 6, isCustom }],
    }));
    setSkillQuery('');
  };

  const handleAddCustom = () => {
    const clean = skillQuery.trim();
    if (!clean) return;
    const slug = normalizeSkillSlug(clean);
    const created = addCustomSkillToCatalog(clean);
    handleAddSkill(created.slug || slug, created.displayName, true);
  };

  const handleDownloadCvPdf = () => {
    downloadStudentCvPdf({
      student: draft,
      universities,
      locale,
    });
  };

  return (
    <PortalLayout role="student">
      <div className="space-y-6 max-w-5xl">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-academic text-2xl font-bold text-text sm:text-3xl">
              {t.studentNav.profile}
            </h1>
            <p className="mt-1 text-sm text-text-muted">{t.student.profileEditable}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleDownloadCvPdf}
              className="inline-flex items-center gap-1.5 rounded-lg border border-gold-border bg-surface px-4 py-2.5 text-xs font-medium text-text hover:border-gold transition-colors duration-200 cursor-pointer"
            >
              <Download className="h-4 w-4 text-gold" />
              {t.student.exportData}
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="inline-flex items-center gap-1.5 rounded-lg bg-navy px-5 py-2.5 text-xs font-semibold text-navy-fg hover:bg-navy-hover cursor-pointer"
            >
              <Check className="h-4 w-4" />
              {savedNotice ? t.student.savedSuccess : t.student.saveChanges}
            </button>
          </div>
        </div>

        {/* Personal & Academic */}
        <section className="rounded-xl border border-border bg-surface p-6 space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-text-muted">
                {t.onboarding.firstName}
              </label>
              <input
                type="text"
                value={draft.firstName}
                onChange={(e) => setDraft({ ...draft, firstName: e.target.value })}
                className="mt-1 w-full rounded-lg border border-border bg-surface-subtle px-3 py-2 text-sm text-text"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-text-muted">
                {t.onboarding.lastName}
              </label>
              <input
                type="text"
                value={draft.lastName}
                onChange={(e) => setDraft({ ...draft, lastName: e.target.value })}
                className="mt-1 w-full rounded-lg border border-border bg-surface-subtle px-3 py-2 text-sm text-text"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-text-muted">
                {t.onboarding.email}
              </label>
              <input
                type="email"
                value={draft.email}
                onChange={(e) => setDraft({ ...draft, email: e.target.value })}
                className="mt-1 w-full rounded-lg border border-border bg-surface-subtle px-3 py-2 text-sm text-text"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-text-muted">
                {t.onboarding.phone}
              </label>
              <input
                type="text"
                value={draft.phone}
                onChange={(e) => setDraft({ ...draft, phone: e.target.value })}
                className="mt-1 w-full rounded-lg border border-border bg-surface-subtle px-3 py-2 text-sm text-text"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-text-muted">
                {t.onboarding.career}
              </label>
              <input
                type="text"
                value={draft.career}
                onChange={(e) => setDraft({ ...draft, career: e.target.value })}
                className="mt-1 w-full rounded-lg border border-border bg-surface-subtle px-3 py-2 text-sm text-text"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-text-muted">
                {t.onboarding.universityCba}
              </label>
              <select
                value={draft.universityId}
                onChange={(e) => setDraft({ ...draft, universityId: e.target.value })}
                className="mt-1 w-full rounded-lg border border-border bg-surface-subtle px-3 py-2 text-sm text-text"
              >
                {universities.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.shortName} · {u.name}
                  </option>
                ))}
                <option value="other">{t.onboarding.universityOther}</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-text-muted">
                {t.onboarding.program}
              </label>
              <select
                value={draft.programType}
                onChange={(e) =>
                  setDraft({ ...draft, programType: e.target.value as ProgramType })
                }
                className="mt-1 w-full rounded-lg border border-border bg-surface-subtle px-3 py-2 text-sm text-text"
              >
                <option value="practica_pre_profesional">
                  {t.programs.practica_pre_profesional}
                </option>
                <option value="inside_cordoba">{t.programs.inside_cordoba}</option>
              </select>
            </div>
          </div>

          {/* Editable professional summary for the CV PDF */}
          <div>
            <label className="block text-xs font-semibold text-text-muted">
              Resumen profesional / académico (se incluye en tu CV PDF)
            </label>
            <textarea
              rows={3}
              value={draft.cvSummary}
              onChange={(e) => setDraft({ ...draft, cvSummary: e.target.value })}
              className="mt-1 w-full rounded-lg border border-border bg-surface-subtle p-3 text-sm text-text focus:border-gold focus:outline-none"
            />
          </div>

          {/* CV replacement */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-surface-subtle px-4 py-3">
            <span className="text-xs font-medium text-text">CV: {draft.cvFilename}</span>
            <label className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-text hover:border-gold cursor-pointer">
              <Upload className="h-3.5 w-3.5" />
              {t.onboarding.useOtherFile}
              <input
                type="file"
                accept=".pdf,.doc,.docx"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) setDraft({ ...draft, cvFilename: f.name });
                }}
              />
            </label>
          </div>
        </section>

        {/* Editable Skills 1-10 */}
        <section className="rounded-xl border border-border bg-surface p-6 space-y-4">
          <h2 className="font-academic text-lg font-bold text-text">
            {t.onboarding.skillsTitle} (1–10)
          </h2>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {draft.skills.map((skill) => (
              <div
                key={skill.slug}
                className="rounded-lg border border-border bg-surface-subtle p-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-text">{skill.displayName}</span>
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-navy px-2 py-0.5 text-[11px] font-bold text-navy-fg">
                      {skill.level}/10
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setDraft((prev) => ({
                          ...prev,
                          skills: prev.skills.filter((s) => s.slug !== skill.slug),
                        }))
                      }
                      className="text-text-muted hover:text-danger cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
                <input
                  type="range"
                  min={1}
                  max={10}
                  value={skill.level}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      skills: prev.skills.map((s) =>
                        s.slug === skill.slug ? { ...s, level: Number(e.target.value) } : s
                      ),
                    }))
                  }
                  className="tb-slider mt-2.5 w-full"
                />
              </div>
            ))}
          </div>

          <div className="space-y-2.5 pt-2">
            <div className="relative">
              <Search className="h-4 w-4 text-text-muted absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={skillQuery}
                onChange={(e) => setSkillQuery(e.target.value)}
                placeholder={t.onboarding.searchSkill}
                className="w-full rounded-lg border border-border bg-surface-subtle pl-9 pr-3 py-2 text-xs text-text"
              />
            </div>
            <div className="flex flex-wrap gap-1.5">
              {filteredCatalog.slice(0, 8).map((c) => (
                <button
                  key={c.slug}
                  type="button"
                  onClick={() => handleAddSkill(c.slug, c.displayName)}
                  className="inline-flex items-center gap-1 rounded-full border border-border bg-surface-subtle px-2.5 py-1 text-[11px] font-medium text-text hover:border-gold cursor-pointer"
                >
                  <Plus className="h-3 w-3 text-gold" />
                  {c.displayName}
                </button>
              ))}
              {skillQuery.trim().length > 1 && (
                <button
                  type="button"
                  onClick={handleAddCustom}
                  className="inline-flex items-center gap-1 rounded-full border border-gold-border bg-gold-soft px-3 py-1 text-[11px] font-semibold text-gold cursor-pointer"
                >
                  <Plus className="h-3 w-3" />
                  {t.onboarding.addCustomSkill}: &ldquo;{skillQuery.trim()}&rdquo;
                </button>
              )}
            </div>
          </div>
        </section>

        {/* Availability */}
        <section className="rounded-xl border border-border bg-surface p-6 space-y-4">
          <h2 className="font-academic text-lg font-bold text-text">{t.onboarding.step3}</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-semibold text-text-muted">
                {t.onboarding.from}
              </label>
              <input
                type="date"
                value={draft.availableFrom}
                onChange={(e) => setDraft({ ...draft, availableFrom: e.target.value })}
                className="mt-1 w-full rounded-lg border border-border bg-surface-subtle px-3 py-2 text-xs text-text"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-text-muted">
                {t.onboarding.to}
              </label>
              <input
                type="date"
                value={draft.availableTo}
                onChange={(e) => setDraft({ ...draft, availableTo: e.target.value })}
                className="mt-1 w-full rounded-lg border border-border bg-surface-subtle px-3 py-2 text-xs text-text"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-text-muted">
                {t.onboarding.hoursPerWeek}: {draft.hoursPerWeek} h
              </label>
              <input
                type="range"
                min={10}
                max={40}
                step={5}
                value={draft.hoursPerWeek}
                onChange={(e) => setDraft({ ...draft, hoursPerWeek: Number(e.target.value) })}
                className="tb-slider mt-3 w-full"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {MODALITIES.map((mod) => {
              const active = draft.modalities.includes(mod);
              return (
                <button
                  key={mod}
                  type="button"
                  onClick={() =>
                    setDraft((prev) => ({
                      ...prev,
                      modalities: prev.modalities.includes(mod)
                        ? prev.modalities.length > 1
                          ? prev.modalities.filter((m) => m !== mod)
                          : prev.modalities
                        : [...prev.modalities, mod],
                    }))
                  }
                  className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold cursor-pointer ${
                    active
                      ? 'border-gold bg-gold-soft text-text'
                      : 'border-border bg-surface-subtle text-text-muted'
                  }`}
                >
                  {active ? '✓ ' : ''}
                  {t.modalities[mod]}
                </button>
              );
            })}
          </div>
        </section>

        {/* Privacy & Law 25.326 */}
        <section className="rounded-xl border border-border bg-surface p-6 space-y-3">
          <h2 className="font-academic text-lg font-bold text-text">
            {t.student.privacySection}
          </h2>
          <p className="text-xs leading-relaxed text-text-muted">{t.onboarding.consentText}</p>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={handleDownloadCvPdf}
              className="inline-flex items-center gap-1.5 rounded-lg border border-gold-border bg-surface-subtle px-3.5 py-2 text-xs font-semibold text-text hover:border-gold transition-colors duration-200 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5 text-gold" />
              {t.student.exportData}
            </button>
            {draft.deletionRequestedAt ? (
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-warn-soft px-3 py-2 text-xs font-semibold text-warn">
                <ShieldAlert className="h-3.5 w-3.5" />
                {t.student.deletionPending}
              </span>
            ) : (
              <button
                type="button"
                onClick={() => requestStudentDeletion(draft.id)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-danger/30 bg-danger-soft px-3.5 py-2 text-xs font-semibold text-danger hover:border-danger cursor-pointer"
              >
                <ShieldAlert className="h-3.5 w-3.5" />
                {t.student.requestDeletion}
              </button>
            )}
          </div>
        </section>
      </div>
    </PortalLayout>
  );
}

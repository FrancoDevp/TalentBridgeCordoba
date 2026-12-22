import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Accessibility, ArrowLeft, Plus, Search, Sparkles, Users, X } from 'lucide-react';
import { PortalLayout } from '../../components/PortalLayout';
import { useApp } from '../../store/AppContext';
import { useI18n } from '../../i18n/I18nContext';
import { calculateMatch, normalizeSkillSlug } from '../../lib/matching';
import type {
  CefrLevel,
  Modality,
  ProgramType,
  Vacancy,
  VacancySkillRequirement,
} from '../../types/domain';

export function CompanyNewVacancyPage() {
  const { state, activeCompany, clusters, addCustomSkillToCatalog, createVacancy, currentNow } =
    useApp();
  const { t } = useI18n();
  const navigate = useNavigate();

  const [title, setTitle] = useState('');
  const [area, setArea] = useState('');
  const [clusterId, setClusterId] = useState(activeCompany.clusterId);
  const [programType, setProgramType] = useState<ProgramType>('practica_pre_profesional');
  const [slotsTotal, setSlotsTotal] = useState(1);
  const [description, setDescription] = useState('');
  const [firstWeekTasks, setFirstWeekTasks] = useState('');
  const [modality, setModality] = useState<Modality>('hibrida');
  const [hoursPerWeek, setHoursPerWeek] = useState(20);
  const [startDate, setStartDate] = useState('2026-09-01');
  const [endDate, setEndDate] = useState('2026-11-30');
  const [slaDays, setSlaDays] = useState(15);
  const [reqLanguage, setReqLanguage] = useState('Español');
  const [reqLangLevel, setReqLangLevel] = useState<CefrLevel>('B2');
  const [accessibilityNotes, setAccessibilityNotes] = useState('');
  const [skills, setSkills] = useState<VacancySkillRequirement[]>([
    { slug: 'python', displayName: 'Python', requiredLevel: 7, priority: 'key' },
  ]);
  const [skillQuery, setSkillQuery] = useState('');

  const filteredCatalog = state.skillsCatalog.filter((c) => {
    const q = skillQuery.trim().toLowerCase();
    if (skills.some((s) => s.slug === c.slug)) return false;
    return !q || c.displayName.toLowerCase().includes(q);
  });

  const addSkill = (slug: string, displayName: string) => {
    if (skills.some((s) => s.slug === slug)) return;
    setSkills((prev) => [
      ...prev,
      { slug, displayName, requiredLevel: 7, priority: 'key' },
    ]);
    setSkillQuery('');
  };

  const addCustomSkill = () => {
    const clean = skillQuery.trim();
    if (!clean) return;
    const created = addCustomSkillToCatalog(clean);
    addSkill(created.slug || normalizeSkillSlug(clean), created.displayName);
  };

  const draftVacancy: Vacancy = useMemo(() => {
    const dl = new Date(currentNow);
    dl.setDate(dl.getDate() + slaDays);
    return {
      id: 'preview',
      companyId: activeCompany.id,
      clusterId,
      title: title || 'Vista previa',
      area: area || 'General',
      programType,
      slotsTotal,
      slotsFilled: 0,
      description,
      firstWeekTasks,
      requiredSkills: skills,
      requiredLanguages: [{ language: reqLanguage, minLevel: reqLangLevel }],
      modality,
      hoursPerWeek,
      startDate,
      endDate,
      slaDays,
      deadlineAt: dl.toISOString(),
      status: 'active',
      createdAt: currentNow.toISOString(),
      accessibilityNotes: accessibilityNotes.trim() || undefined,
    };
  }, [
    activeCompany.id,
    clusterId,
    title,
    area,
    programType,
    slotsTotal,
    description,
    firstWeekTasks,
    skills,
    reqLanguage,
    reqLangLevel,
    modality,
    hoursPerWeek,
    startDate,
    endDate,
    slaDays,
    currentNow,
    accessibilityNotes,
  ]);

  const liveMatches = useMemo(() => {
    return state.students
      .map((s) => ({ student: s, match: calculateMatch(s, draftVacancy) }))
      .filter((x) => x.match.score >= 65)
      .sort((a, b) => b.match.score - a.match.score);
  }, [state.students, draftVacancy]);

  const canPublish =
    title.trim().length > 2 &&
    description.trim().length > 10 &&
    firstWeekTasks.trim().length > 10 &&
    skills.some((s) => s.priority === 'key');

  const handlePublish = () => {
    if (!canPublish) return;
    const { id: _id, createdAt: _c, slotsFilled: _sf, ...payload } = draftVacancy;
    const created = createVacancy({ ...payload, title: title.trim(), area: area.trim() || 'General' });
    navigate(`/empresa/candidatos?vacancy=${created.id}`);
  };

  const handleCancel = () => {
    navigate('/empresa/vacantes');
  };

  return (
    <PortalLayout role="company">
      <div className="space-y-6">
        <div className="space-y-2">
          <button
            type="button"
            onClick={handleCancel}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-text-muted hover:text-text transition-colors cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5 text-gold" />
            <span>{t.common.back} · {t.companyNav.vacancies}</span>
          </button>
          <div>
            <h1 className="font-academic text-2xl font-bold text-text sm:text-3xl">
              {t.company.newVacTitle}
            </h1>
            <p className="mt-1 text-sm text-text-muted">{t.company.newVacSubtitle}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
          {/* Structured Form */}
          <div className="lg:col-span-8 space-y-5">
            {/* Block 1: Role & Context */}
            <section className="rounded-xl border border-border bg-surface p-6 space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-text-muted">
                    Título del rol (1 vacante = 1 perfil) *
                  </label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Ej.: Analista de Datos Jr. / Asistente de Diseño BIM"
                    className="mt-1 w-full rounded-lg border border-border bg-surface-subtle px-3 py-2 text-sm text-text"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-text-muted">Área</label>
                  <input
                    type="text"
                    value={area}
                    onChange={(e) => setArea(e.target.value)}
                    placeholder="Ej.: Analytics, Ingeniería, Diseño..."
                    className="mt-1 w-full rounded-lg border border-border bg-surface-subtle px-3 py-2 text-sm text-text"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-text-muted">Clúster</label>
                  <select
                    value={clusterId}
                    onChange={(e) => setClusterId(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-border bg-surface-subtle px-3 py-2 text-sm text-text"
                  >
                    {clusters.map((cl) => (
                      <option key={cl.id} value={cl.id}>
                        {cl.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-text-muted">
                    {t.onboarding.program}
                  </label>
                  <select
                    value={programType}
                    onChange={(e) => setProgramType(e.target.value as ProgramType)}
                    className="mt-1 w-full rounded-lg border border-border bg-surface-subtle px-3 py-2 text-sm text-text"
                  >
                    <option value="practica_pre_profesional">
                      {t.programs.practica_pre_profesional}
                    </option>
                    <option value="inside_cordoba">{t.programs.inside_cordoba}</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-text-muted">
                    Cantidad de cupos (numérico) *
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={slotsTotal}
                    onChange={(e) => setSlotsTotal(Math.max(1, Number(e.target.value) || 1))}
                    className="mt-1 w-full rounded-lg border border-border bg-surface-subtle px-3 py-2 text-sm text-text"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-text-muted">
                  Descripción breve del rol *
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describí el objetivo del área y en qué proyectos participará..."
                  className="mt-1 w-full rounded-lg border border-border bg-surface-subtle p-3 text-sm text-text"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-text-muted">
                  ¿Qué va a hacer el estudiante en su primera semana? *
                </label>
                <textarea
                  rows={3}
                  value={firstWeekTasks}
                  onChange={(e) => setFirstWeekTasks(e.target.value)}
                  placeholder="Ej.: Revisar planos base en AutoCAD, armar un tablero simple en Power BI..."
                  className="mt-1 w-full rounded-lg border border-border bg-surface-subtle p-3 text-sm text-text"
                />
              </div>

              <div className="space-y-1 border-t border-border pt-4">
                <label
                  htmlFor="vacancy-a11y-notes"
                  className="flex items-center gap-1.5 text-xs font-semibold text-text"
                >
                  <Accessibility className="h-4 w-4 text-gold shrink-0" />
                  <span>{t.accessibility.vacancyNotesTitle}</span>
                </label>
                <p className="text-xs leading-relaxed text-text-muted">
                  {t.accessibility.vacancyNotesHint}
                </p>
                <textarea
                  id="vacancy-a11y-notes"
                  rows={3}
                  maxLength={1500}
                  value={accessibilityNotes}
                  onChange={(e) => setAccessibilityNotes(e.target.value)}
                  placeholder={t.accessibility.vacancyNotesPlaceholder}
                  className="mt-1 w-full rounded-lg border border-border bg-surface-subtle p-3 text-sm text-text focus:border-gold focus:outline-none"
                />
              </div>
            </section>

            {/* Block 2: Skills 1-10 */}
            <section className="rounded-xl border border-border bg-surface p-6 space-y-4">
              <h2 className="font-academic text-lg font-bold text-text">
                Habilidades requeridas (escala 1–10)
              </h2>

              <div className="space-y-3">
                {skills.map((s) => (
                  <div
                    key={s.slug}
                    className="rounded-lg border border-border bg-surface-subtle p-3.5 space-y-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-text">{s.displayName}</span>
                      <div className="flex items-center gap-2">
                        <select
                          value={s.priority}
                          onChange={(e) =>
                            setSkills((prev) =>
                              prev.map((item) =>
                                item.slug === s.slug
                                  ? { ...item, priority: e.target.value as 'key' | 'nice_to_have' }
                                  : item
                              )
                            )
                          }
                          className="rounded border border-border bg-surface px-2 py-0.5 text-[11px] text-text"
                        >
                          <option value="key">Clave</option>
                          <option value="nice_to_have">Deseable</option>
                        </select>
                        <span className="rounded bg-navy px-2 py-0.5 text-[11px] font-bold text-navy-fg">
                          {s.requiredLevel}/10
                        </span>
                        <button
                          type="button"
                          onClick={() => setSkills((prev) => prev.filter((x) => x.slug !== s.slug))}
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
                      value={s.requiredLevel}
                      onChange={(e) =>
                        setSkills((prev) =>
                          prev.map((item) =>
                            item.slug === s.slug
                              ? { ...item, requiredLevel: Number(e.target.value) }
                              : item
                          )
                        )
                      }
                      className="tb-slider w-full"
                    />
                  </div>
                ))}
              </div>

              <div className="space-y-2">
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
                      onClick={() => addSkill(c.slug, c.displayName)}
                      className="inline-flex items-center gap-1 rounded-full border border-border bg-surface-subtle px-2.5 py-1 text-[11px] font-medium text-text hover:border-gold cursor-pointer"
                    >
                      <Plus className="h-3 w-3 text-gold" />
                      {c.displayName}
                    </button>
                  ))}
                  {skillQuery.trim().length > 1 && (
                    <button
                      type="button"
                      onClick={addCustomSkill}
                      className="inline-flex items-center gap-1 rounded-full border border-gold-border bg-gold-soft px-3 py-1 text-[11px] font-semibold text-gold cursor-pointer"
                    >
                      <Plus className="h-3 w-3" />
                      + Agregar &ldquo;{skillQuery.trim()}&rdquo;
                    </button>
                  )}
                </div>
              </div>
            </section>

            {/* Block 3: Conditions & SLA */}
            <section className="rounded-xl border border-border bg-surface p-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-semibold text-text-muted">Modalidad</label>
                <select
                  value={modality}
                  onChange={(e) => setModality(e.target.value as Modality)}
                  className="mt-1 w-full rounded-lg border border-border bg-surface-subtle px-3 py-2 text-xs text-text"
                >
                  <option value="presencial">{t.modalities.presencial}</option>
                  <option value="hibrida">{t.modalities.hibrida}</option>
                  <option value="remota">{t.modalities.remota}</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-text-muted">Horas / sem</label>
                <input
                  type="number"
                  min={10}
                  max={40}
                  value={hoursPerWeek}
                  onChange={(e) => setHoursPerWeek(Number(e.target.value) || 20)}
                  className="mt-1 w-full rounded-lg border border-border bg-surface-subtle px-3 py-2 text-xs text-text"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-text-muted">
                  Ventana de urgencia (SLA días)
                </label>
                <input
                  type="number"
                  min={3}
                  max={60}
                  value={slaDays}
                  onChange={(e) => setSlaDays(Number(e.target.value) || 15)}
                  className="mt-1 w-full rounded-lg border border-border bg-surface-subtle px-3 py-2 text-xs text-text"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-text-muted">Inicio</label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-border bg-surface-subtle px-3 py-2 text-xs text-text"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-text-muted">Fin</label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-border bg-surface-subtle px-3 py-2 text-xs text-text"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-text-muted">Idioma mínimo</label>
                <div className="mt-1 flex gap-1.5">
                  <select
                    value={reqLanguage}
                    onChange={(e) => setReqLanguage(e.target.value)}
                    className="flex-1 rounded-lg border border-border bg-surface-subtle px-2 py-2 text-xs text-text"
                  >
                    <option value="Español">Español</option>
                    <option value="Inglés">Inglés</option>
                    <option value="Portugués">Portugués</option>
                  </select>
                  <select
                    value={reqLangLevel}
                    onChange={(e) => setReqLangLevel(e.target.value as CefrLevel)}
                    className="w-16 rounded-lg border border-border bg-surface-subtle px-2 py-2 text-xs text-text"
                  >
                    {(['A2', 'B1', 'B2', 'C1', 'C2'] as CefrLevel[]).map((lv) => (
                      <option key={lv} value={lv}>
                        {lv}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </section>
          </div>

          {/* Sticky Live Simulator Panel (Publish disabled until valid!) */}
          <aside className="lg:col-span-4 lg:sticky lg:top-6 rounded-xl border border-gold-border bg-surface p-5 shadow-sm space-y-4">
            <div className="flex items-center gap-2 text-gold font-bold text-xs uppercase tracking-wider">
              <Sparkles className="h-4 w-4" />
              <span>{t.company.simulatorTitle}</span>
            </div>

            <div className="rounded-xl border border-border bg-surface-subtle p-4 text-center">
              <div className="inline-flex items-center gap-2 font-academic text-4xl font-bold text-text">
                <Users className="h-7 w-7 text-gold" />
                <span>{liveMatches.length}</span>
              </div>
              <p className="mt-1 text-xs text-text-muted">{t.company.simulatorDesc}</p>
            </div>

            {liveMatches.length > 0 && (
              <div className="space-y-1.5">
                {liveMatches.slice(0, 3).map(({ student, match }) => (
                  <div
                    key={student.id}
                    className="flex items-center justify-between rounded-lg border border-border bg-surface-subtle px-3 py-2 text-xs"
                  >
                    <span className="font-medium text-text truncate">
                      {student.firstName} {student.lastName}
                    </span>
                    <span className="font-bold text-success">{match.score}%</span>
                  </div>
                ))}
              </div>
            )}

            <div className="space-y-2">
              <button
                type="button"
                disabled={!canPublish}
                onClick={handlePublish}
                className="w-full rounded-lg bg-navy py-3 text-sm font-semibold text-navy-fg hover:bg-navy-hover disabled:opacity-40 cursor-pointer"
              >
                {t.company.publishVacancy}
              </button>
              <button
                type="button"
                onClick={handleCancel}
                className="w-full rounded-lg border border-border-strong bg-surface-subtle py-2.5 text-xs font-semibold text-text hover:border-danger/50 hover:bg-danger-soft hover:text-danger transition-colors cursor-pointer"
              >
                {t.common.cancel}
              </button>
            </div>

            {!canPublish && (
              <p className="text-[11px] leading-snug text-text-muted">
                {t.company.completeRequired}
              </p>
            )}
          </aside>
        </div>
      </div>
    </PortalLayout>
  );
}

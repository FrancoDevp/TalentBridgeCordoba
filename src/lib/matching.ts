import type {
  CefrLevel,
  MatchResult,
  SkillComparison,
  StudentProfile,
  Vacancy,
} from '../types/domain';

const CEFR_ORDER: Record<CefrLevel, number> = {
  A1: 1,
  A2: 2,
  B1: 3,
  B2: 4,
  C1: 5,
  C2: 6,
  Nativo: 7,
};

export function normalizeSkillSlug(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function normalizeLanguageName(lang: string): string {
  const clean = lang
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
  if (clean.startsWith('esp') || clean.startsWith('span')) return 'espanol';
  if (clean.startsWith('ing') || clean.startsWith('eng')) return 'ingles';
  if (clean.startsWith('port')) return 'portugues';
  if (clean.startsWith('ital')) return 'italiano';
  if (clean.startsWith('fran') || clean.startsWith('fren')) return 'frances';
  if (clean.startsWith('alem') || clean.startsWith('germ')) return 'aleman';
  return clean;
}

export function calculateMatch(student: StudentProfile, vacancy: Vacancy): MatchResult {
  // 1. Operational baseline checks (never silently hide; report clearly)
  const datesCompatible =
    student.availableFrom <= vacancy.endDate && student.availableTo >= vacancy.startDate;
  const modalityCompatible = student.modalities.includes(vacancy.modality);
  const hoursCompatible = student.hoursPerWeek >= Math.max(10, vacancy.hoursPerWeek - 5);
  const operationalCompatible = datesCompatible && modalityCompatible;

  // 2. Skill comparison (1-10 scale)
  const studentSkillMap = new Map(student.skills.map((s) => [normalizeSkillSlug(s.slug || s.displayName), s]));
  const requiredSlugs = new Set<string>();

  const skillComparisons: SkillComparison[] = vacancy.requiredSkills.map((req) => {
    const slug = normalizeSkillSlug(req.slug || req.displayName);
    requiredSlugs.add(slug);
    const found = studentSkillMap.get(slug);
    const studentLevel = found ? found.level : 0;
    const delta = studentLevel - req.requiredLevel;
    let status: 'met' | 'low_gap' | 'missing' = 'missing';
    if (studentLevel >= req.requiredLevel) {
      status = 'met';
    } else if (studentLevel > 0 && req.requiredLevel - studentLevel <= 2) {
      status = 'low_gap';
    }
    return {
      slug,
      displayName: req.displayName,
      priority: req.priority,
      requiredLevel: req.requiredLevel,
      studentLevel,
      delta,
      status,
    };
  });

  const extraStudentSkills = student.skills.filter(
    (s) => !requiredSlugs.has(normalizeSkillSlug(s.slug || s.displayName))
  );

  // Key skills score (55%)
  const keySkills = skillComparisons.filter((s) => s.priority === 'key');
  const keyScore =
    keySkills.length === 0
      ? 1
      : keySkills.reduce((acc, s) => {
          if (s.studentLevel >= s.requiredLevel) return acc + 1;
          if (s.studentLevel <= 0) return acc;
          return acc + Math.max(0, s.studentLevel / s.requiredLevel);
        }, 0) / keySkills.length;

  const maxKeyGap = keySkills.reduce((max, s) => {
    const gap = Math.max(0, s.requiredLevel - s.studentLevel);
    return Math.max(max, gap);
  }, 0);

  // Nice-to-have skills score (15%)
  const niceSkills = skillComparisons.filter((s) => s.priority === 'nice_to_have');
  const niceScore =
    niceSkills.length === 0
      ? 1
      : niceSkills.reduce((acc, s) => {
          if (s.studentLevel >= s.requiredLevel) return acc + 1;
          if (s.studentLevel <= 0) return acc;
          return acc + Math.max(0, s.studentLevel / s.requiredLevel);
        }, 0) / niceSkills.length;

  // Languages score (20%)
  const languagesMet = vacancy.requiredLanguages.map((reqLang) => {
    const target = normalizeLanguageName(reqLang.language);
    const studentLang = student.languages.find(
      (l) => normalizeLanguageName(l.language) === target
    );
    const reqRank = CEFR_ORDER[reqLang.minLevel] ?? 3;
    const stuRank = studentLang
      ? studentLang.isNative
        ? 7
        : CEFR_ORDER[studentLang.level] ?? 1
      : 0;
    return {
      language: reqLang.language,
      minLevel: reqLang.minLevel,
      studentLevel: studentLang ? (studentLang.isNative ? 'Nativo' : studentLang.level) : undefined,
      met: stuRank >= reqRank,
    };
  });

  const langScore =
    languagesMet.length === 0
      ? 1
      : languagesMet.reduce((acc, l) => {
          if (l.met) return acc + 1;
          if (l.studentLevel) return acc + 0.5;
          return acc;
        }, 0) / languagesMet.length;

  // Availability & operational alignment (10%)
  let availScore = 0;
  if (datesCompatible) availScore += 0.45;
  if (modalityCompatible) availScore += 0.35;
  if (hoursCompatible) availScore += 0.2;

  const rawScore = keyScore * 55 + langScore * 20 + niceScore * 15 + availScore * 10;
  const score = Math.round(Math.min(100, Math.max(0, rawScore)));

  // Calibrated 3-tier classification (fixes Vercel demo bug where 97% showed low_gap)
  let label: 'strong' | 'low_gap' | 'high_gap' = 'high_gap';
  if (score >= 85 && maxKeyGap <= 1 && operationalCompatible) {
    label = 'strong';
  } else if (score >= 65) {
    label = 'low_gap';
  } else {
    label = 'high_gap';
  }

  const suggestMicroStep = label === 'low_gap' || (score >= 70 && maxKeyGap >= 2);

  return {
    score,
    label,
    operationalCompatible,
    datesCompatible,
    modalityCompatible,
    hoursCompatible,
    languagesMet,
    skillComparisons,
    extraStudentSkills,
    maxKeyGap,
    suggestMicroStep,
  };
}

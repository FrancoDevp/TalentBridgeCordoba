import type { Locale, StudentProfile, UniversityItem } from '../types/domain';

interface PdfLabels {
  subtitle: string;
  programPracticas: string;
  programInside: string;
  contactTitle: string;
  availabilityTitle: string;
  summaryTitle: string;
  skillsTitle: string;
  languagesTitle: string;
  hoursPerWeek: string;
  modalities: Record<string, string>;
  docsReady: string;
  native: string;
  customTag: string;
  footerConsent: string;
  generatedBy: string;
}

const PDF_LABELS: Record<Locale, PdfLabels> = {
  es: {
    subtitle: 'PLATAFORMA ACADÉMICA · CIUDAD DE CÓRDOBA',
    programPracticas: 'Prácticas Pre-Profesionales',
    programInside: 'Inside Córdoba · Digital Nomads',
    contactTitle: 'CONTACTO Y FORMACIÓN',
    availabilityTitle: 'DISPONIBILIDAD EN CÓRDOBA',
    summaryTitle: 'PERFIL PROFESIONAL Y ACADÉMICO',
    skillsTitle: 'HABILIDADES Y HERRAMIENTAS (ESCALA 1–10)',
    languagesTitle: 'IDIOMAS',
    hoursPerWeek: 'hs/semana',
    modalities: { presencial: 'Presencial', hibrida: 'Híbrida', remota: 'Remota' },
    docsReady: 'Residente en Córdoba · Documentación habilitada',
    native: 'Nativo',
    customTag: 'Agregada',
    footerConsent: 'Perfil generado con consentimiento expreso del candidato (Ley 25.326).',
    generatedBy: 'Talent Bridge Córdoba · CV Oficial del Perfil',
  },
  en: {
    subtitle: 'ACADEMIC PLATFORM · CITY OF CÓRDOBA',
    programPracticas: 'Pre-Professional Internships',
    programInside: 'Inside Córdoba · Digital Nomads',
    contactTitle: 'CONTACT & EDUCATION',
    availabilityTitle: 'AVAILABILITY IN CÓRDOBA',
    summaryTitle: 'ACADEMIC & PROFESSIONAL SUMMARY',
    skillsTitle: 'SKILLS & TOOLS (1–10 SCALE)',
    languagesTitle: 'LANGUAGES',
    hoursPerWeek: 'hrs/week',
    modalities: { presencial: 'On-site', hibrida: 'Hybrid', remota: 'Remote' },
    docsReady: 'Residing in Córdoba · Valid documentation',
    native: 'Native',
    customTag: 'Custom',
    footerConsent: 'Profile generated with explicit candidate consent (Law 25.326).',
    generatedBy: 'Talent Bridge Córdoba · Official Profile CV',
  },
  pt: {
    subtitle: 'PLATAFORMA ACADÊMICA · CIDADE DE CÓRDOBA',
    programPracticas: 'Práticas Pré-Profissionais',
    programInside: 'Inside Córdoba · Digital Nomads',
    contactTitle: 'CONTATO E FORMAÇÃO',
    availabilityTitle: 'DISPONIBILIDADE EM CÓRDOBA',
    summaryTitle: 'PERFIL ACADÊMICO E PROFISSIONAL',
    skillsTitle: 'HABILIDADES E FERRAMENTAS (ESCALA 1–10)',
    languagesTitle: 'IDIOMAS',
    hoursPerWeek: 'h/semana',
    modalities: { presencial: 'Presencial', hibrida: 'Híbrida', remota: 'Remota' },
    docsReady: 'Residente em Córdoba · Documentação regularizada',
    native: 'Nativo',
    customTag: 'Personalizada',
    footerConsent: 'Perfil gerado com consentimento expresso do candidato (Lei 25.326).',
    generatedBy: 'Talent Bridge Córdoba · CV Oficial do Perfil',
  },
};

export function getStudentCvPdfFilename(student: Pick<StudentProfile, 'firstName' | 'lastName'>): string {
  const safe = `${student.firstName}_${student.lastName}`
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return `CV_${safe || 'Estudiante'}_TalentBridge.pdf`;
}

export async function downloadStudentCvPdf(params: {
  student: StudentProfile;
  universities: UniversityItem[];
  locale: Locale;
}) {
  const { jsPDF } = await import('jspdf');
  const { student, universities, locale } = params;
  const L = PDF_LABELS[locale];

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageW = doc.internal.pageSize.getWidth(); // 210mm
  const pageH = doc.internal.pageSize.getHeight(); // 297mm
  const marginX = 18;
  const contentW = pageW - marginX * 2;

  const NAVY: [number, number, number] = [20, 43, 77];
  const GOLD: [number, number, number] = [176, 130, 54];
  const IVORY: [number, number, number] = [250, 248, 243];
  const TEXT: [number, number, number] = [24, 38, 60];
  const MUTED: [number, number, number] = [92, 106, 125];
  const BORDER: [number, number, number] = [225, 218, 204];

  const uniObj = universities.find((u) => u.id === student.universityId);
  const universityDisplay = uniObj
    ? `${uniObj.shortName} — ${uniObj.name}`
    : student.universityOther || 'Universidad en Córdoba';
  const programDisplay =
    student.programType === 'inside_cordoba' ? L.programInside : L.programPracticas;

  // === TOP HEADER BANNER (Oxford Navy + Gold Accent Rule) ===
  doc.setFillColor(...NAVY);
  doc.rect(0, 0, pageW, 46, 'F');
  doc.setFillColor(...GOLD);
  doc.rect(0, 46, pageW, 2, 'F');

  // Brand top-right mark
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(215, 173, 97);
  doc.text('TALENT BRIDGE', pageW - marginX, 13, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(210, 218, 230);
  doc.text(L.subtitle, pageW - marginX, 17.5, { align: 'right' });

  // Student Full Name & Career
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.setTextColor(250, 248, 243);
  doc.text(`${student.firstName} ${student.lastName}`.trim() || 'Estudiante', marginX, 21);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11.5);
  doc.setTextColor(232, 224, 206);
  doc.text(student.career || 'Perfil Internacional', marginX, 29);

  doc.setFontSize(9.5);
  doc.setTextColor(198, 208, 222);
  doc.text(`${student.country}  |  ${programDisplay}`, marginX, 37);

  let y = 58;

  const ensureSpace = (neededMm: number) => {
    if (y + neededMm > pageH - 22) {
      doc.addPage();
      y = 20;
    }
  };

  const drawSectionHeading = (title: string) => {
    ensureSpace(14);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(...GOLD);
    doc.text(title, marginX, y);
    y += 2.2;
    doc.setDrawColor(...BORDER);
    doc.setLineWidth(0.4);
    doc.line(marginX, y, pageW - marginX, y);
    y += 6;
  };

  // === TWO-COLUMN INFO BAND (Contact/Education + Availability) ===
  doc.setFillColor(...IVORY);
  doc.setDrawColor(...BORDER);
  doc.roundedRect(marginX, y - 2, contentW, 33, 2, 2, 'FD');

  const colMid = marginX + contentW / 2 + 2;

  // Left column: Contact & Education
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(...GOLD);
  doc.text(L.contactTitle, marginX + 4, y + 4);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.2);
  doc.setTextColor(...TEXT);
  doc.text(`Email: ${student.email}`, marginX + 4, y + 10.5);
  doc.text(`Tel: ${student.phone || '—'}`, marginX + 4, y + 16);
  const uniLines = doc.splitTextToSize(universityDisplay, contentW / 2 - 8);
  doc.setTextColor(...MUTED);
  doc.setFontSize(8.5);
  doc.text(uniLines.slice(0, 2), marginX + 4, y + 21.5);

  // Vertical hairline divider
  doc.setDrawColor(...BORDER);
  doc.line(colMid - 4, y + 2, colMid - 4, y + 27);

  // Right column: Availability
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(...GOLD);
  doc.text(L.availabilityTitle, colMid, y + 4);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.2);
  doc.setTextColor(...TEXT);
  doc.text(`${student.availableFrom}  →  ${student.availableTo}`, colMid, y + 10.5);
  const modText = student.modalities.map((m) => L.modalities[m] || m).join(', ');
  doc.text(`${student.hoursPerWeek} ${L.hoursPerWeek}  ·  ${modText}`, colMid, y + 16);
  if (student.docsReady) {
    doc.setTextColor(31, 111, 80);
    doc.setFontSize(8.5);
    doc.text(`✓ ${L.docsReady}`, colMid, y + 22);
  }

  y += 42;

  // === SUMMARY ===
  const summaryText =
    student.cvSummary?.trim() ||
    `${student.career} (${universityDisplay}). ${student.country}.`;
  drawSectionHeading(L.summaryTitle);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(...TEXT);
  const summaryLines = doc.splitTextToSize(summaryText, contentW);
  doc.text(summaryLines, marginX, y);
  y += summaryLines.length * 5.2 + 7;

  // === SKILLS (1-10 SCALE WITH VISUAL PROGRESS BARS, 2-COLUMN GRID) ===
  drawSectionHeading(L.skillsTitle);
  const sortedSkills = [...student.skills].sort((a, b) => b.level - a.level);
  const colW = (contentW - 10) / 2;

  for (let i = 0; i < sortedSkills.length; i += 2) {
    ensureSpace(14);
    const pair = [sortedSkills[i], sortedSkills[i + 1]].filter(Boolean);

    pair.forEach((sk, idx) => {
      const x = idx === 0 ? marginX : marginX + colW + 10;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(...TEXT);
      const label = sk.isCustom ? `${sk.displayName} (${L.customTag})` : sk.displayName;
      doc.text(label.slice(0, 34), x, y);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(...NAVY);
      doc.text(`${sk.level}/10`, x + colW, y, { align: 'right' });

      // Bar track
      const barY = y + 2.2;
      doc.setFillColor(236, 231, 221);
      doc.roundedRect(x, barY, colW, 2.6, 1.2, 1.2, 'F');
      // Bar fill
      const fillW = Math.max(3, (colW * Math.min(10, Math.max(1, sk.level))) / 10);
      if (sk.level >= 8) {
        doc.setFillColor(...NAVY);
      } else {
        doc.setFillColor(...GOLD);
      }
      doc.roundedRect(x, barY, fillW, 2.6, 1.2, 1.2, 'F');
    });

    y += 11.5;
  }

  y += 4;

  // === LANGUAGES ===
  drawSectionHeading(L.languagesTitle);
  ensureSpace(12);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(...TEXT);
  const langLine = student.languages
    .map((l) => `${l.language}: ${l.isNative ? L.native : l.level}`)
    .join('    ·    ');
  const wrappedLangs = doc.splitTextToSize(langLine || '—', contentW);
  doc.text(wrappedLangs, marginX, y);
  y += wrappedLangs.length * 5.5 + 8;

  // === INSTITUTIONAL FOOTER ON EVERY PAGE ===
  const pageCount = doc.getNumberOfPages();
  const dateStr = new Date().toLocaleDateString();
  for (let p = 1; p <= pageCount; p++) {
    doc.setPage(p);
    doc.setDrawColor(...BORDER);
    doc.setLineWidth(0.35);
    doc.line(marginX, pageH - 16, pageW - marginX, pageH - 16);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.8);
    doc.setTextColor(...MUTED);
    doc.text(`${L.generatedBy}  ·  ${dateStr}`, marginX, pageH - 11);
    doc.text(L.footerConsent, pageW - marginX, pageH - 11, { align: 'right' });
  }

  doc.save(getStudentCvPdfFilename(student));
}

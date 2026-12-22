import React, { useEffect } from 'react';
import { Accessibility, Calendar, Download, Globe, Mail, Phone, ShieldCheck, X } from 'lucide-react';
import { MatchBadge, SkillBarCompare, StatusBadge } from './Badges';
import { useI18n } from '../i18n/I18nContext';
import { downloadStudentCvPdf } from '../lib/cvPdfGenerator';
import { openCustomCvSecurely } from '../lib/supabaseRepo';
import type {
  Application,
  MatchResult,
  StudentProfile,
  UniversityItem,
  Vacancy,
} from '../types/domain';

interface CandidateSheetDrawerProps {
  student: StudentProfile;
  application: Application;
  vacancy: Vacancy;
  companyName?: string;
  match: MatchResult;
  universities: UniversityItem[];
  subtitleLabel?: string;
  onClose: () => void;
  footer?: React.ReactNode;
}

/**
 * Shared Full Candidate Sheet ("CV en 1 vistazo") used identically by both
 * Coordination (Lisandro) during validation and Companies during evaluation.
 */
export function CandidateSheetDrawer({
  student,
  application,
  vacancy,
  companyName,
  match,
  universities,
  subtitleLabel,
  onClose,
  footer,
}: CandidateSheetDrawerProps) {
  const { t, locale } = useI18n();
  const uni = universities.find((u) => u.id === student.universityId);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-[2px]">
      <div
        role="dialog"
        aria-modal="true"
        className="relative h-full w-full max-w-xl overflow-y-auto border-l border-border bg-surface p-7 pb-16 shadow-2xl space-y-6"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-border pb-5">
          <div className="space-y-1">
            <p className="text-xs font-medium text-gold">
              {subtitleLabel ?? t.company.drawerTitle}
              {companyName ? ` · ${companyName}` : ''}
            </p>
            <h2 className="font-academic text-2xl font-medium text-text">
              {student.firstName} {student.lastName}
            </h2>
            <p className="text-xs text-text-muted">
              {student.career} · {uni?.name ?? student.universityOther ?? 'Córdoba'} ({student.country})
            </p>
            <p className="text-xs text-text-muted">
              Postulación: <strong className="font-medium text-text">{vacancy.title}</strong>
            </p>
            <div className="pt-2 flex flex-wrap items-center gap-2">
              <MatchBadge score={match.score} label={match.label} />
              <StatusBadge status={application.status} />
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.common.close}
            className="rounded-lg p-1.5 text-text-muted hover:bg-surface-subtle hover:text-text transition-colors duration-200 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Direct Contact & CV Downloads (Identical for Lisandro & Company) */}
        <div className="space-y-4 border-b border-border pb-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1.5 text-xs">
              <p className="flex items-center gap-2 font-medium text-text">
                <Mail className="h-3.5 w-3.5 text-gold" />
                <a href={`mailto:${student.email}`} className="hover:underline">
                  {student.email}
                </a>
              </p>
              <p className="tabular-nums-clean flex items-center gap-2 font-medium text-text">
                <Phone className="h-3.5 w-3.5 text-gold" />
                <span>{student.phone}</span>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {student.customCvDataUrl && student.customCvFilename && (
                <button
                  type="button"
                  onClick={() =>
                    void openCustomCvSecurely(
                      student.customCvDataUrl,
                      student.customCvFilename || 'CV.pdf'
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg bg-navy px-3.5 py-2 text-xs font-medium text-navy-fg hover:bg-navy-hover transition-colors duration-200 cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  CV adjunto ({student.customCvFilename.slice(0, 18)})
                </button>
              )}
              <button
                type="button"
                onClick={() => void downloadStudentCvPdf({ student, universities, locale })}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium transition-colors duration-200 cursor-pointer ${
                  student.customCvDataUrl
                    ? 'border border-gold-border bg-surface text-text hover:border-gold'
                    : 'bg-navy text-navy-fg hover:bg-navy-hover'
                }`}
              >
                <Download
                  className={`h-3.5 w-3.5 ${student.customCvDataUrl ? 'text-gold' : ''}`}
                />
                {student.customCvDataUrl ? 'Ficha Talent Bridge (PDF)' : t.company.downloadCv}
              </button>
            </div>
          </div>

          <p className="text-sm leading-relaxed text-text-muted max-w-[58ch]">
            {student.cvSummary}
          </p>

          {student.privacyConsentAt && (
            <p className="flex items-center gap-1.5 text-xs font-medium text-success">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
              Consentimiento de datos aceptado (visible completo para Coordinación y Empresa)
            </p>
          )}

          {student.accessibilityNotes?.trim() && (
            <div className="rounded-xl border border-gold-border bg-gold-soft/50 p-3.5 space-y-1">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-gold">
                <Accessibility className="h-3.5 w-3.5 shrink-0" />
                <span>{t.accessibility.studentNotesBadge}</span>
              </p>
              <p className="text-xs leading-relaxed text-text whitespace-pre-line">
                {student.accessibilityNotes}
              </p>
            </div>
          )}
        </div>

        {/* Availability & Languages Strip */}
        <div className="grid grid-cols-1 gap-4 border-b border-border pb-6 sm:grid-cols-2 sm:divide-x sm:divide-border text-xs">
          <div className="space-y-1 sm:pr-4">
            <p className="font-medium text-text-muted flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 text-gold" />
              Disponibilidad
            </p>
            <p className="tabular-nums-clean font-medium text-text">
              {student.availableFrom} → {student.availableTo}
            </p>
            <p className="text-text-muted">
              {student.hoursPerWeek} h/sem ·{' '}
              {student.modalities.map((m) => t.modalities[m]).join(', ')}
            </p>
          </div>
          <div className="space-y-1 sm:pl-4">
            <p className="font-medium text-text-muted flex items-center gap-1.5">
              <Globe className="h-3.5 w-3.5 text-gold" />
              {t.onboarding.languages}
            </p>
            <p className="text-text leading-relaxed">
              {student.languages
                .map((l) => `${l.language} (${l.isNative ? t.onboarding.native : l.level})`)
                .join(' · ')}
            </p>
          </div>
        </div>

        {/* Visual 1-10 Comparison: Required vs. Has */}
        <div className="space-y-4 border-b border-border pb-6">
          <h3 className="text-xs font-medium text-text-muted">{t.company.skillCompareTitle}</h3>
          <div className="space-y-3.5">
            {match.skillComparisons.map((item) => (
              <SkillBarCompare key={item.slug} item={item} />
            ))}
          </div>
        </div>

        {/* Extra skills added by student (technical, soft, or custom skills) */}
        {match.extraStudentSkills.length > 0 && (
          <div className="space-y-2 border-b border-border pb-6">
            <h3 className="text-xs font-medium text-text-muted">{t.company.extraSkillsTitle}</h3>
            <p className="tabular-nums-clean text-xs leading-6 text-text">
              {match.extraStudentSkills.map((s, idx) => (
                <span key={s.slug}>
                  {s.displayName}
                  {s.isCustom ? ' (Manual)' : ''}{' '}
                  <strong className="font-medium text-gold">{s.level}/10</strong>
                  {idx < match.extraStudentSkills.length - 1 && (
                    <span aria-hidden="true" className="mx-2 text-border-strong">
                      ·
                    </span>
                  )}
                </span>
              ))}
            </p>
          </div>
        )}

        {/* Existing company feedback if already decided */}
        {application.companyFeedbackText && (
          <div className="border-l-2 border-gold pl-4 space-y-1">
            <p className="text-xs font-medium text-gold">Feedback de la empresa</p>
            <p className="text-sm leading-relaxed text-text-muted">
              {application.companyFeedbackText}
            </p>
          </div>
        )}

        {/* Role-specific footer actions */}
        {footer && <div className="pt-1">{footer}</div>}
      </div>
    </div>
  );
}

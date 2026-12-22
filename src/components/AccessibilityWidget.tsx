import { useCallback, useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import {
  Accessibility,
  AlignLeft,
  Contrast,
  Eye,
  Pause,
  Play,
  RotateCcw,
  Square,
  Type,
  Volume2,
  X,
} from 'lucide-react';
import {
  useAccessibility,
  type TextSizeMode,
} from '../accessibility/AccessibilityContext';
import { useAuth } from '../store/AuthContext';
import { useI18n } from '../i18n/I18nContext';
import type { Locale } from '../types/domain';

const SPEECH_LANG_MAP: Record<Locale, string> = {
  es: 'es-AR',
  en: 'en-US',
  pt: 'pt-BR',
};

export function SkipToContent() {
  const { t } = useI18n();
  return (
    <a
      href="#main-content"
      className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[120] focus:rounded-lg focus:border-2 focus:border-gold focus:bg-navy focus:px-4 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-navy-fg focus:shadow-xl"
    >
      {t.accessibility.skipToContent}
    </a>
  );
}

export function AccessibilityWidget() {
  const {
    prefs,
    setTextSize,
    toggleReadingSpacing,
    toggleHighContrast,
    toggleColorblindMode,
    resetAccessibility,
    activeFeaturesCount,
  } = useAccessibility();
  const { authEnabled, profile } = useAuth();
  const { t, locale } = useI18n();
  const location = useLocation();

  const [open, setOpen] = useState(false);
  const [speechState, setSpeechState] = useState<'idle' | 'speaking' | 'paused'>('idle');
  const speechSupported =
    typeof window !== 'undefined' && 'speechSynthesis' in window;

  const isPortalRoute =
    location.pathname.startsWith('/estudiante') ||
    location.pathname.startsWith('/empresa') ||
    location.pathname.startsWith('/admin');

  const stopSpeech = useCallback(() => {
    if (!speechSupported) return;
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
    setSpeechState('idle');
  }, [speechSupported]);

  // Stop speech when switching routes or unmounting
  useEffect(() => {
    stopSpeech();
  }, [location.pathname, stopSpeech]);

  useEffect(() => {
    return () => {
      if (speechSupported) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // ignore
        }
      }
    };
  }, [speechSupported]);

  // Close panel on Escape key
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  const startSpeech = () => {
    if (!speechSupported) return;
    try {
      window.speechSynthesis.cancel();
      const target =
        document.getElementById('main-content') ??
        document.querySelector('main') ??
        document.body;
      const rawText = (target?.textContent ?? '').replace(/\s+/g, ' ').trim();
      if (!rawText) return;

      // Cap utterance to keep synthesis responsive across browsers
      const textToRead = rawText.slice(0, 6000);
      const utterance = new SpeechSynthesisUtterance(textToRead);
      const langCode = SPEECH_LANG_MAP[locale];
      utterance.lang = langCode;
      utterance.rate = 0.98;

      const voices = window.speechSynthesis.getVoices();
      const preferredVoice =
        voices.find((v) => v.lang.toLowerCase() === langCode.toLowerCase()) ??
        voices.find((v) => v.lang.toLowerCase().startsWith(locale));
      if (preferredVoice) utterance.voice = preferredVoice;

      utterance.onend = () => setSpeechState('idle');
      utterance.onerror = () => setSpeechState('idle');

      window.speechSynthesis.speak(utterance);
      setSpeechState('speaking');
    } catch {
      setSpeechState('idle');
    }
  };

  const togglePauseSpeech = () => {
    if (!speechSupported) return;
    try {
      if (speechState === 'speaking') {
        window.speechSynthesis.pause();
        setSpeechState('paused');
      } else if (speechState === 'paused') {
        window.speechSynthesis.resume();
        setSpeechState('speaking');
      }
    } catch {
      setSpeechState('idle');
    }
  };

  const hasAdminSwitcher =
    isPortalRoute && (!authEnabled || profile?.role === 'admin');

  const positionClass = hasAdminSwitcher
    ? 'fixed bottom-32 right-4 z-[45] lg:bottom-[4.75rem] lg:right-5 flex flex-col items-end'
    : isPortalRoute
    ? 'fixed bottom-20 right-4 z-[45] lg:bottom-5 lg:right-5 flex flex-col items-end'
    : 'fixed bottom-4 right-4 z-[45] sm:bottom-5 sm:right-5 flex flex-col items-end';

  const sizeOptions: { key: TextSizeMode; label: string }[] = [
    { key: 'normal', label: t.accessibility.sizeNormal },
    { key: 'lg', label: t.accessibility.sizeLarge },
    { key: 'xl', label: t.accessibility.sizeXLarge },
  ];

  return (
    <div className={positionClass}>
      {open && (
        <div
          id="tb-a11y-panel"
          role="dialog"
          aria-modal="false"
          aria-label={t.accessibility.panelTitle}
          className="mb-3 w-[calc(100vw-1.5rem)] max-w-sm max-h-[72dvh] overflow-y-auto rounded-2xl border border-border-strong bg-surface p-4 shadow-2xl space-y-4"
        >
          {/* Header */}
          <div className="flex items-start justify-between gap-2 border-b border-border pb-3">
            <div>
              <p className="flex items-center gap-2 text-sm font-bold text-text">
                <Accessibility className="h-4 w-4 text-gold shrink-0" />
                <span>{t.accessibility.panelTitle}</span>
              </p>
              <p className="mt-0.5 text-xs text-text-muted">
                {t.accessibility.panelSubtitle}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label={t.accessibility.closePanel}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-border text-text-muted hover:border-gold hover:text-text transition-colors cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Text Size */}
          <div className="space-y-2">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-text">
              <Type className="h-3.5 w-3.5 text-gold shrink-0" />
              <span>{t.accessibility.textSize}</span>
            </p>
            <div
              role="group"
              aria-label={t.accessibility.textSize}
              className="grid grid-cols-3 gap-1.5"
            >
              {sizeOptions.map((opt) => {
                const active = prefs.textSize === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setTextSize(opt.key)}
                    className={`min-h-[42px] rounded-lg border px-2 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                      active
                        ? 'border-gold bg-navy text-navy-fg'
                        : 'border-border bg-surface-subtle text-text hover:border-gold-border'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Visual Toggles */}
          <div className="space-y-2">
            <button
              type="button"
              aria-pressed={prefs.readingSpacing}
              onClick={toggleReadingSpacing}
              className={`flex min-h-[44px] w-full items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left text-xs font-semibold transition-colors cursor-pointer ${
                prefs.readingSpacing
                  ? 'border-gold bg-gold-soft text-text'
                  : 'border-border bg-surface-subtle text-text hover:border-gold-border'
              }`}
            >
              <span className="flex items-center gap-2 min-w-0">
                <AlignLeft className="h-4 w-4 text-gold shrink-0" />
                <span>{t.accessibility.readingSpacing}</span>
              </span>
              <span
                aria-hidden="true"
                className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                  prefs.readingSpacing
                    ? 'bg-navy text-navy-fg'
                    : 'bg-surface border border-border text-text-muted'
                }`}
              >
                {prefs.readingSpacing ? 'ON' : 'OFF'}
              </span>
            </button>

            <button
              type="button"
              aria-pressed={prefs.highContrast}
              onClick={toggleHighContrast}
              className={`flex min-h-[44px] w-full items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left text-xs font-semibold transition-colors cursor-pointer ${
                prefs.highContrast
                  ? 'border-gold bg-gold-soft text-text'
                  : 'border-border bg-surface-subtle text-text hover:border-gold-border'
              }`}
            >
              <span className="flex items-center gap-2 min-w-0">
                <Contrast className="h-4 w-4 text-gold shrink-0" />
                <span>{t.accessibility.highContrast}</span>
              </span>
              <span
                aria-hidden="true"
                className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                  prefs.highContrast
                    ? 'bg-navy text-navy-fg'
                    : 'bg-surface border border-border text-text-muted'
                }`}
              >
                {prefs.highContrast ? 'ON' : 'OFF'}
              </span>
            </button>

            <button
              type="button"
              aria-pressed={prefs.colorblindMode}
              onClick={toggleColorblindMode}
              className={`flex min-h-[44px] w-full items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left text-xs font-semibold transition-colors cursor-pointer ${
                prefs.colorblindMode
                  ? 'border-gold bg-gold-soft text-text'
                  : 'border-border bg-surface-subtle text-text hover:border-gold-border'
              }`}
            >
              <span className="flex items-center gap-2 min-w-0">
                <Eye className="h-4 w-4 text-gold shrink-0" />
                <span>{t.accessibility.colorblindMode}</span>
              </span>
              <span
                aria-hidden="true"
                className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                  prefs.colorblindMode
                    ? 'bg-navy text-navy-fg'
                    : 'bg-surface border border-border text-text-muted'
                }`}
              >
                {prefs.colorblindMode ? 'ON' : 'OFF'}
              </span>
            </button>
          </div>

          {/* Integrated Screen Reader (Web Speech API) */}
          <div className="space-y-2 border-t border-border pt-3">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-text">
              <Volume2 className="h-3.5 w-3.5 text-gold shrink-0" />
              <span>{t.accessibility.screenReader}</span>
            </p>
            {speechSupported ? (
              <div className="space-y-2">
                <div className="flex flex-wrap gap-2">
                  {speechState === 'idle' ? (
                    <button
                      type="button"
                      onClick={startSpeech}
                      className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-lg bg-navy px-3 py-2 text-xs font-semibold text-navy-fg hover:bg-navy-hover transition-colors cursor-pointer"
                    >
                      <Play className="h-3.5 w-3.5" />
                      <span>{t.accessibility.readPage}</span>
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={togglePauseSpeech}
                        className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-lg bg-navy px-3 py-2 text-xs font-semibold text-navy-fg hover:bg-navy-hover transition-colors cursor-pointer"
                      >
                        {speechState === 'speaking' ? (
                          <>
                            <Pause className="h-3.5 w-3.5" />
                            <span>{t.accessibility.pauseReading}</span>
                          </>
                        ) : (
                          <>
                            <Play className="h-3.5 w-3.5" />
                            <span>{t.accessibility.resumeReading}</span>
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={stopSpeech}
                        className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg border border-danger/40 bg-danger-soft px-3 py-2 text-xs font-semibold text-danger hover:border-danger transition-colors cursor-pointer"
                      >
                        <Square className="h-3.5 w-3.5" />
                        <span>{t.accessibility.stopReading}</span>
                      </button>
                    </>
                  )}
                </div>
                {speechState !== 'idle' && (
                  <p role="status" aria-live="polite" className="text-[11px] font-medium text-gold">
                    {t.accessibility.readingActive}
                  </p>
                )}
              </div>
            ) : (
              <p className="text-[11px] leading-relaxed text-text-muted">
                {t.accessibility.speechUnsupported}
              </p>
            )}
          </div>

          {/* Reset */}
          <div className="border-t border-border pt-3">
            <button
              type="button"
              onClick={() => {
                stopSpeech();
                resetAccessibility();
              }}
              className="flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-lg border border-border bg-surface-subtle px-3 py-2 text-xs font-semibold text-text-muted hover:border-gold hover:text-text transition-colors cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5 text-gold" />
              <span>{t.accessibility.resetAll}</span>
            </button>
          </div>
        </div>
      )}

      {/* Floating Accessibility Trigger Button (large high-visibility touch target) */}
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-controls="tb-a11y-panel"
        aria-label={open ? t.accessibility.closePanel : t.accessibility.openPanel}
        title={t.accessibility.panelTitle}
        className="relative flex h-13 w-13 sm:h-14 sm:w-14 items-center justify-center rounded-full border-2 border-gold-border bg-navy text-navy-fg shadow-xl hover:bg-navy-hover hover:scale-105 transition-[background-color,transform] duration-200 cursor-pointer"
      >
        <Accessibility className="h-6 w-6 sm:h-7 sm:w-7" />
        {activeFeaturesCount > 0 && (
          <span
            aria-label={`${activeFeaturesCount} ${t.accessibility.activeCount}`}
            className="tabular-nums-clean absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full border border-surface bg-gold px-1 text-[10px] font-bold text-white"
          >
            {activeFeaturesCount}
          </span>
        )}
      </button>
    </div>
  );
}

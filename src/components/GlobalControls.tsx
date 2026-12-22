import { Moon, Sun } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { useTheme } from '../theme/ThemeContext';
import type { Locale } from '../types/domain';

const LOCALES: Locale[] = ['es', 'en', 'pt'];

export function GlobalControls() {
  const { locale, setLocale, t } = useI18n();
  const { theme, toggleTheme } = useTheme();

  return (
    <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
      {/* ES / EN / PT segmented selector */}
      <div
        className="inline-flex items-center rounded-lg border border-border bg-surface p-0.5 text-[11px] sm:text-xs font-semibold"
        role="group"
        aria-label="Language"
      >
        {LOCALES.map((loc) => (
          <button
            key={loc}
            type="button"
            onClick={() => setLocale(loc)}
            className={`rounded-md px-1.5 py-1 sm:px-2 uppercase transition-colors cursor-pointer ${
              locale === loc
                ? 'bg-navy text-navy-fg shadow-xs'
                : 'text-text-muted hover:text-text'
            }`}
          >
            {loc}
          </button>
        ))}
      </div>

      {/* Light / Dark mode toggle */}
      <button
        type="button"
        onClick={toggleTheme}
        title={theme === 'light' ? t.nav.darkMode : t.nav.lightMode}
        aria-label={theme === 'light' ? t.nav.darkMode : t.nav.lightMode}
        className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-border bg-surface p-1.5 sm:px-2.5 sm:py-1.5 text-xs font-medium text-text hover:border-gold-border hover:bg-surface-subtle transition-colors cursor-pointer shrink-0"
      >
        {theme === 'light' ? (
          <>
            <Moon className="h-3.5 w-3.5 text-gold" />
            <span className="hidden sm:inline">{t.nav.darkMode}</span>
          </>
        ) : (
          <>
            <Sun className="h-3.5 w-3.5 text-gold" />
            <span className="hidden sm:inline">{t.nav.lightMode}</span>
          </>
        )}
      </button>
    </div>
  );
}

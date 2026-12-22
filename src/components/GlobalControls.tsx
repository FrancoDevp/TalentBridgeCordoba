import { Moon, Sun } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { useTheme } from '../theme/ThemeContext';
import type { Locale } from '../types/domain';

const LOCALES: Locale[] = ['es', 'en', 'pt'];

export function GlobalControls({ size = 'default' }: { size?: 'default' | 'lg' }) {
  const { locale, setLocale, t } = useI18n();
  const { theme, toggleTheme } = useTheme();
  const isLg = size === 'lg';

  return (
    <div className={`flex items-center shrink-0 ${isLg ? 'gap-1.5 sm:gap-2 xl:gap-3' : 'gap-1.5 sm:gap-2'}`}>
      {/* ES / EN / PT segmented selector */}
      <div
        className={`inline-flex items-center rounded-lg border border-border bg-surface p-0.5 font-semibold ${
          isLg ? 'text-[11px] sm:text-xs xl:text-[15px] xl:p-1' : 'text-[11px] sm:text-xs'
        }`}
        role="group"
        aria-label="Language"
      >
        {LOCALES.map((loc) => (
          <button
            key={loc}
            type="button"
            onClick={() => setLocale(loc)}
            className={`rounded-md uppercase transition-colors cursor-pointer ${
              isLg ? 'px-1.5 py-1 sm:px-2 xl:px-3 xl:py-1.5' : 'px-1.5 py-1 sm:px-2'
            } ${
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
        className={`inline-flex items-center justify-center gap-1.5 rounded-lg border border-border bg-surface font-medium text-text hover:border-gold-border hover:bg-surface-subtle transition-colors cursor-pointer shrink-0 ${
          isLg
            ? 'p-1.5 sm:px-2.5 sm:py-1.5 xl:px-4 xl:py-2.5 text-xs xl:text-[15px]'
            : 'p-1.5 sm:px-2.5 sm:py-1.5 text-xs'
        }`}
      >
        {theme === 'light' ? (
          <>
            <Moon className={isLg ? 'h-3.5 w-3.5 xl:h-[18px] xl:w-[18px] text-gold' : 'h-3.5 w-3.5 text-gold'} />
            <span className="hidden sm:inline">{t.nav.darkMode}</span>
          </>
        ) : (
          <>
            <Sun className={isLg ? 'h-3.5 w-3.5 xl:h-[18px] xl:w-[18px] text-gold' : 'h-3.5 w-3.5 text-gold'} />
            <span className="hidden sm:inline">{t.nav.lightMode}</span>
          </>
        )}
      </button>
    </div>
  );
}

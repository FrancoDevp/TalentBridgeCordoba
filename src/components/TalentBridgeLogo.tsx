import { useI18n } from '../i18n/I18nContext';

interface LogoProps {
  compact?: boolean;
  className?: string;
}

export function TalentBridgeLogo({ compact = false, className = '' }: LogoProps) {
  const { t } = useI18n();

  return (
    <div className={`inline-flex items-center gap-2 sm:gap-3 select-none min-w-0 ${className}`}>
      <div
        className={`shrink-0 flex items-center justify-center rounded-lg transition-colors dark:bg-[#FAF8F3] dark:ring-1 dark:ring-gold-border ${
          compact ? 'h-8 w-8 sm:h-9 sm:w-9 p-0.5' : 'h-8 w-8 sm:h-11 sm:w-11 p-0.5'
        }`}
      >
        <img
          src="/talent-bridge-emblem.png"
          alt={t.brand.name}
          className="h-full w-full object-contain"
        />
      </div>

      {!compact && (
        <div className="leading-tight min-w-0">
          <div className="font-academic text-[15px] min-[375px]:text-base sm:text-lg font-semibold tracking-tight text-text whitespace-nowrap">
            {t.brand.name}
          </div>
          <div className="hidden sm:block text-[9.5px] font-medium tracking-[0.14em] text-text-muted uppercase whitespace-nowrap">
            {t.brand.subtitle}
          </div>
        </div>
      )}
    </div>
  );
}

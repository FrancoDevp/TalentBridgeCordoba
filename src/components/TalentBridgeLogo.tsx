import { useI18n } from '../i18n/I18nContext';

interface LogoProps {
  compact?: boolean;
  sidebar?: boolean;
  className?: string;
}

export function TalentBridgeLogo({
  compact = false,
  sidebar = false,
  className = '',
}: LogoProps) {
  const { t } = useI18n();
  const [platformPart, cityPart] = t.brand.subtitle.split('·').map((s) => s.trim());

  return (
    <div
      className={`inline-flex items-center gap-1.5 sm:gap-2.5 select-none min-w-0 ${
        sidebar ? 'max-w-full' : ''
      } ${className}`}
    >
      <div
        className={`shrink-0 flex items-center justify-center ${
          compact
            ? 'h-8 w-9 sm:h-9 sm:w-11'
            : sidebar
            ? 'h-10 w-12'
            : 'h-8 w-9 sm:h-11 sm:w-14'
        }`}
      >
        <img
          src="/talent-bridge-emblem.webp"
          alt={t.brand.name}
          decoding="async"
          className="h-full w-full object-contain drop-shadow-[0_1px_2px_rgba(11,20,34,0.16)] dark:drop-shadow-[0_1px_6px_rgba(215,173,97,0.25)]"
        />
      </div>

      {!compact && (
        <div className="leading-tight min-w-0">
          <div
            className={`font-academic font-semibold tracking-tight text-text whitespace-nowrap ${
              sidebar
                ? 'text-[17px]'
                : 'text-[15px] min-[375px]:text-base sm:text-lg'
            }`}
          >
            {t.brand.name}
          </div>
          {sidebar ? (
            <div className="mt-0.5 text-[8.5px] font-medium tracking-[0.09em] leading-[1.3] text-text-muted uppercase">
              <div>{platformPart}</div>
              {cityPart && <div>{cityPart}</div>}
            </div>
          ) : (
            <div className="hidden min-[375px]:block text-[6.8px] min-[420px]:text-[7.8px] sm:text-[9.5px] font-medium tracking-[0.02em] min-[420px]:tracking-[0.05em] sm:tracking-[0.14em] text-text-muted uppercase whitespace-nowrap">
              {t.brand.subtitle}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

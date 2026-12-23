import { useI18n } from '../i18n/I18nContext';
import { useAccessibility } from '../accessibility/AccessibilityContext';
import type { ApplicationStatus, MatchResult, SkillComparison } from '../types/domain';

export function MatchBadge({
  score,
  label,
}: {
  score: number;
  label: MatchResult['label'];
}) {
  const { t } = useI18n();
  const { prefs } = useAccessibility();
  const cb = prefs.colorblindMode;

  const tone =
    label === 'strong'
      ? `text-success bg-success-soft ${cb ? 'border-success border-2' : 'border-success/20'}`
      : label === 'low_gap'
      ? `text-warn bg-warn-soft ${cb ? 'border-warn border-2 border-dashed' : 'border-warn/20'}`
      : `text-text-muted bg-surface-subtle ${cb ? 'border-text-muted border-2' : 'border-border'}`;

  const symbol = label === 'strong' ? '✓' : label === 'low_gap' ? '△' : '✕';

  return (
    <span
      aria-label={`${score}% · ${t.matchLabels[label]}`}
      className={`tabular-nums-clean inline-flex items-center gap-1.5 rounded-md border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${tone}`}
    >
      {cb && (
        <span aria-hidden="true" className="font-bold">
          {symbol}
        </span>
      )}
      <strong className="font-semibold">{score}%</strong>
      <span className="opacity-50" aria-hidden="true">
        ·
      </span>
      <span>{t.matchLabels[label]}</span>
    </span>
  );
}

export function StatusBadge({ status }: { status: ApplicationStatus }) {
  const { t } = useI18n();
  const { prefs } = useAccessibility();
  const cb = prefs.colorblindMode;

  let tone = 'bg-surface-subtle text-text-muted border-border';
  let symbol = '•';

  if (status === 'vinculada' || status === 'entrevista_agendada') {
    tone = `bg-success-soft text-success ${cb ? 'border-success border-2' : 'border-success/20'}`;
    symbol = '✓';
  } else if (status === 'interes_empresa' || status === 'enviada_empresa') {
    tone = `bg-gold-soft text-gold ${cb ? 'border-gold border-2' : 'border-gold-border'}`;
    symbol = '◆';
  } else if (
    status === 'en_validacion' ||
    status === 'micro_prueba_solicitada' ||
    status === 'ajuste_solicitado'
  ) {
    tone = `bg-warn-soft text-warn ${cb ? 'border-warn border-2 border-dashed' : 'border-warn/20'}`;
    symbol = '△';
  } else if (
    status === 'descartada_empresa' ||
    status === 'rechazada_coord' ||
    status === 'feedback_enviado'
  ) {
    tone = `bg-danger-soft text-danger ${cb ? 'border-danger border-2' : 'border-danger/20'}`;
    symbol = '✕';
  }

  return (
    <span
      className={`inline-flex max-w-full items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-medium leading-snug whitespace-normal ${tone}`}
    >
      {cb && (
        <span aria-hidden="true" className="font-bold">
          {symbol}
        </span>
      )}
      <span>{t.statuses[status]}</span>
    </span>
  );
}

export function SkillBarCompare({ item }: { item: SkillComparison }) {
  const { t } = useI18n();
  const { prefs } = useAccessibility();
  const cb = prefs.colorblindMode;

  const reqPct = (item.requiredLevel / 10) * 100;
  const stuPct = (item.studentLevel / 10) * 100;

  const barColor =
    item.status === 'met'
      ? 'bg-success'
      : item.status === 'low_gap'
      ? `bg-gold ${cb ? 'tb-cb-stripe-gap' : ''}`
      : `bg-danger ${cb ? 'tb-cb-stripe-missing' : ''}`;

  const deltaLabel =
    item.studentLevel === 0
      ? '0/10'
      : item.delta >= 0
      ? `+${item.delta}`
      : `${item.delta}`;

  const deltaTone =
    item.status === 'met'
      ? 'text-success'
      : item.status === 'low_gap'
      ? 'text-warn'
      : 'text-danger';

  const statusSymbol =
    item.status === 'met' ? '✓' : item.status === 'low_gap' ? '△' : '✕';

  const statusText =
    item.status === 'met'
      ? t.accessibility.statusMet
      : item.status === 'low_gap'
      ? t.accessibility.statusLowGap
      : t.accessibility.statusMissing;

  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 min-w-0">
          <span className="font-medium text-text truncate">{item.displayName}</span>
          {item.priority === 'key' && (
            <span className="text-[11px] font-medium text-gold">Clave</span>
          )}
          {cb && (
            <span
              className={`inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[10px] font-bold border ${deltaTone} border-current/40`}
            >
              <span aria-hidden="true">{statusSymbol}</span>
              <span>{statusText}</span>
            </span>
          )}
        </div>
        <div className="tabular-nums-clean flex items-center gap-2 shrink-0 text-xs">
          <span className="text-text-muted">
            Pedido <strong className="font-medium text-text">{item.requiredLevel}/10</strong>
          </span>
          <span className="text-border-strong" aria-hidden="true">
            ·
          </span>
          <span className="text-text-muted">
            Tiene <strong className="font-medium text-text">{item.studentLevel}/10</strong>
          </span>
          <span className={`font-semibold w-9 text-right ${deltaTone}`}>{deltaLabel}</span>
        </div>
      </div>

      {/* Precision 1-10 visual track with target marker */}
      <div
        role="progressbar"
        aria-label={`${item.displayName}: ${item.studentLevel}/10 (${statusText})`}
        aria-valuenow={item.studentLevel}
        aria-valuemin={0}
        aria-valuemax={10}
        className="relative h-2 w-full rounded-full bg-surface-subtle border border-border overflow-visible"
      >
        <div
          className={`h-full rounded-full transition-[width] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${barColor}`}
          style={{ width: `${stuPct}%` }}
        />
        <div
          className="absolute -top-1 h-4 w-0.5 bg-text rounded-full"
          style={{ left: `${reqPct}%` }}
          title={`Pedido: ${item.requiredLevel}/10`}
        />
      </div>
    </div>
  );
}

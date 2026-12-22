import { useI18n } from '../i18n/I18nContext';
import type { ApplicationStatus, MatchResult, SkillComparison } from '../types/domain';

export function MatchBadge({
  score,
  label,
}: {
  score: number;
  label: MatchResult['label'];
}) {
  const { t } = useI18n();
  const styles =
    label === 'strong'
      ? 'bg-success-soft text-success border-success/25'
      : label === 'low_gap'
      ? 'bg-warn-soft text-warn border-warn/25'
      : 'bg-surface-subtle text-text-muted border-border';

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${styles}`}
    >
      <span>{score}%</span>
      <span className="opacity-60">·</span>
      <span>{t.matchLabels[label]}</span>
    </span>
  );
}

export function StatusBadge({ status }: { status: ApplicationStatus }) {
  const { t } = useI18n();
  let tone = 'bg-surface-subtle text-text-muted border-border';
  if (status === 'vinculada' || status === 'entrevista_agendada') {
    tone = 'bg-success-soft text-success border-success/25';
  } else if (status === 'interes_empresa' || status === 'enviada_empresa') {
    tone = 'bg-gold-soft text-gold border-gold-border';
  } else if (
    status === 'en_validacion' ||
    status === 'micro_prueba_solicitada' ||
    status === 'ajuste_solicitado'
  ) {
    tone = 'bg-warn-soft text-warn border-warn/25';
  } else if (
    status === 'descartada_empresa' ||
    status === 'rechazada_coord' ||
    status === 'feedback_enviado'
  ) {
    tone = 'bg-danger-soft text-danger border-danger/25';
  }

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap ${tone}`}
    >
      {t.statuses[status]}
    </span>
  );
}

export function SkillBarCompare({ item }: { item: SkillComparison }) {
  const reqPct = (item.requiredLevel / 10) * 100;
  const stuPct = (item.studentLevel / 10) * 100;

  const barColor =
    item.status === 'met'
      ? 'bg-success'
      : item.status === 'low_gap'
      ? 'bg-gold'
      : 'bg-danger';

  const deltaBadge =
    item.studentLevel === 0
      ? '0/10'
      : item.delta >= 0
      ? `+${item.delta}`
      : `${item.delta}`;

  const deltaStyle =
    item.status === 'met'
      ? 'text-success bg-success-soft'
      : item.status === 'low_gap'
      ? 'text-warn bg-warn-soft'
      : 'text-danger bg-danger-soft';

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 min-w-0">
          <span className="font-medium text-text truncate">{item.displayName}</span>
          {item.priority === 'key' && (
            <span className="rounded bg-gold-soft px-1.5 py-0.5 text-[10px] font-semibold text-gold">
              Clave
            </span>
          )}
        </div>
        <div className="flex items-center gap-2 shrink-0 text-[11px]">
          <span className="text-text-muted">
            Req: <strong className="text-text">{item.requiredLevel}/10</strong>
          </span>
          <span className="text-text-muted">·</span>
          <span className="text-text-muted">
            Nivel: <strong className="text-text">{item.studentLevel}/10</strong>
          </span>
          <span className={`rounded px-1.5 py-0.5 font-semibold ${deltaStyle}`}>
            {deltaBadge}
          </span>
        </div>
      </div>

      {/* 1-10 visual comparison bar with target marker */}
      <div className="relative h-2.5 w-full rounded-full bg-surface-subtle border border-border overflow-visible">
        <div
          className={`h-full rounded-full transition-all ${barColor}`}
          style={{ width: `${stuPct}%` }}
        />
        {/* Required target tick */}
        <div
          className="absolute -top-0.5 h-3.5 w-0.5 bg-text rounded-full"
          style={{ left: `${reqPct}%` }}
          title={`Pedido: ${item.requiredLevel}/10`}
        />
      </div>
    </div>
  );
}

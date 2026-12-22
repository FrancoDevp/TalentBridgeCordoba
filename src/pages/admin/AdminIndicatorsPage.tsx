import { useMemo, useState } from 'react';
import { Download, Table } from 'lucide-react';
import { PortalLayout } from '../../components/PortalLayout';
import { useApp } from '../../store/AppContext';
import { useI18n } from '../../i18n/I18nContext';
import { calculateMatch } from '../../lib/matching';
import { sanitizeCsvCell } from '../../lib/security';

function MetricBarCard({
  title,
  items,
  toggleLabelChart,
  toggleLabelTable,
}: {
  title: string;
  items: { label: string; value: number }[];
  toggleLabelChart: string;
  toggleLabelTable: string;
}) {
  const [asTable, setAsTable] = useState(false);
  const max = Math.max(1, ...items.map((i) => i.value));

  return (
    <div className="rounded-xl border border-border bg-surface p-6 space-y-5">
      <div className="flex items-center justify-between gap-2 border-b border-border pb-3">
        <h2 className="font-academic text-base font-medium text-text">{title}</h2>
        <button
          type="button"
          onClick={() => setAsTable((v) => !v)}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-text-muted hover:text-text transition-colors duration-200 cursor-pointer"
        >
          <Table className="h-3.5 w-3.5 text-gold" />
          {asTable ? toggleLabelChart : toggleLabelTable}
        </button>
      </div>

      {asTable ? (
        <table className="w-full text-xs text-left">
          <tbody className="divide-y divide-border">
            {items.map((i) => (
              <tr key={i.label}>
                <td className="py-2 text-text">{i.label}</td>
                <td className="tabular-nums-clean py-2 text-right font-semibold text-text">
                  {i.value}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <div className="space-y-3">
          {items.map((i) => (
            <div key={i.label} className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="text-text truncate pr-3">{i.label}</span>
                <span className="tabular-nums-clean font-medium text-text">{i.value}</span>
              </div>
              <div className="h-2 w-full rounded-full bg-surface-subtle overflow-hidden">
                <div
                  className="h-full rounded-full bg-navy transition-[width] duration-200"
                  style={{ width: `${(i.value / max) * 100}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function AdminIndicatorsPage() {
  const { state, clusters, universities } = useApp();
  const { t } = useI18n();

  const avgMatch = useMemo(() => {
    if (state.applications.length === 0) return 0;
    const sum = state.applications.reduce((acc, a) => {
      const s = state.students.find((x) => x.id === a.studentId);
      const v = state.vacancies.find((x) => x.id === a.vacancyId);
      if (!s || !v) return acc;
      return acc + calculateMatch(s, v).score;
    }, 0);
    return Math.round(sum / state.applications.length);
  }, [state.applications, state.students, state.vacancies]);

  const byCluster = useMemo(() => {
    return clusters
      .map((cl) => ({
        label: cl.name,
        value: state.vacancies.filter((v) => v.clusterId === cl.id).length,
      }))
      .filter((x) => x.value > 0);
  }, [clusters, state.vacancies]);

  const byUniversity = useMemo(() => {
    return universities
      .map((u) => ({
        label: u.shortName,
        value: state.students.filter((s) => s.universityId === u.id).length,
      }))
      .filter((x) => x.value > 0);
  }, [universities, state.students]);

  const byStatus = useMemo(() => {
    const map = new Map<string, number>();
    state.applications.forEach((a) => {
      const label = t.statuses[a.status];
      map.set(label, (map.get(label) ?? 0) + 1);
    });
    return Array.from(map.entries()).map(([label, value]) => ({ label, value }));
  }, [state.applications, t.statuses]);

  const byReason = useMemo(() => {
    const map = new Map<string, number>();
    state.applications.forEach((a) => {
      a.feedbackReasons.forEach((r) => {
        const label =
          (t.feedbackPositive as Record<string, string>)[r] ||
          (t.feedbackNegative as Record<string, string>)[r] ||
          r;
        map.set(label, (map.get(label) ?? 0) + 1);
      });
    });
    const list = Array.from(map.entries()).map(([label, value]) => ({ label, value }));
    return list.length > 0 ? list : [{ label: 'Sin motivos registrados aún', value: 0 }];
  }, [state.applications, t.feedbackPositive, t.feedbackNegative]);

  const exportCsv = () => {
    const header = 'ApplicationID,Student,Vacancy,Status,FeedbackReasons\n';
    const body = state.applications
      .map((a) => {
        const s = state.students.find((x) => x.id === a.studentId);
        const v = state.vacancies.find((x) => x.id === a.vacancyId);
        return [
          sanitizeCsvCell(a.id),
          sanitizeCsvCell(s ? `${s.firstName} ${s.lastName}` : ''),
          sanitizeCsvCell(v?.title ?? ''),
          sanitizeCsvCell(a.status),
          sanitizeCsvCell(a.feedbackReasons.join(';')),
        ].join(',');
      })
      .join('\n');
    const blob = new Blob([header + body], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'talent_bridge_indicadores.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  const linkedCount = state.applications.filter(
    (a) => a.status === 'vinculada' || a.status === 'entrevista_agendada'
  ).length;

  return (
    <PortalLayout role="admin">
      <div className="space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-6">
          <div className="space-y-1">
            <h1 className="font-academic text-2xl font-medium tracking-tight text-text sm:text-3xl">
              {t.admin.indicatorsTitle}
            </h1>
            <p className="text-sm text-text-muted">{t.admin.indicatorsSubtitle}</p>
          </div>
          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex items-center gap-1.5 rounded-lg bg-navy px-4 py-2 text-xs font-medium text-navy-fg hover:bg-navy-hover transition-colors duration-200 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            {t.admin.exportCsv}
          </button>
        </div>

        {/* Unified 4-column editorial KPI band */}
        <div className="grid grid-cols-2 gap-y-5 border-b border-border pb-7 lg:grid-cols-4 lg:divide-x lg:divide-border">
          {[
            { label: 'Postulaciones activas', val: state.applications.length },
            { label: 'Compatibilidad promedio', val: `${avgMatch}%` },
            { label: 'Entrevistas / Vinculados', val: linkedCount },
            { label: 'Vacantes en clústeres', val: state.vacancies.length },
          ].map((k, idx) => (
            <div key={k.label} className={idx === 0 ? 'lg:pr-6' : 'lg:px-6'}>
              <p className="text-xs font-medium text-text-muted">{k.label}</p>
              <p className="mt-1.5 font-academic tabular-nums-clean text-3xl font-medium text-text">
                {k.val}
              </p>
            </div>
          ))}
        </div>

        {/* 2x2 Charts with accessible Ver tabla toggle */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <MetricBarCard
            title="Vacantes por clúster productivo"
            items={byCluster}
            toggleLabelChart={t.admin.viewChart}
            toggleLabelTable={t.admin.viewTable}
          />
          <MetricBarCard
            title="Estudiantes por universidad de Córdoba"
            items={byUniversity}
            toggleLabelChart={t.admin.viewChart}
            toggleLabelTable={t.admin.viewTable}
          />
          <MetricBarCard
            title="Postulaciones por estado"
            items={byStatus}
            toggleLabelChart={t.admin.viewChart}
            toggleLabelTable={t.admin.viewTable}
          />
          <MetricBarCard
            title="Motivos frecuentes en feedback de empresas"
            items={byReason}
            toggleLabelChart={t.admin.viewChart}
            toggleLabelTable={t.admin.viewTable}
          />
        </div>
      </div>
    </PortalLayout>
  );
}

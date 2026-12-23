import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, Upload, X } from 'lucide-react';
import { PortalLayout } from '../../components/PortalLayout';
import { useApp } from '../../store/AppContext';
import { useI18n } from '../../i18n/I18nContext';
import { SAMPLE_IMPORT_CSV } from '../../data/seedData';

export function AdminDirectoryPage() {
  const { state, clusters, universities, importVacanciesFromCsv } = useApp();
  const { t } = useI18n();
  const [params, setParams] = useSearchParams();

  const tab = (params.get('tab') as 'vacancies' | 'companies' | 'students') || 'vacancies';
  const [query, setQuery] = useState('');
  const [importOpen, setImportOpen] = useState(false);
  const [csvText, setCsvText] = useState(SAMPLE_IMPORT_CSV);
  const [importMsg, setImportMsg] = useState<string | null>(null);

  const q = query.trim().toLowerCase();

  const filteredVacancies = state.vacancies.filter((v) => {
    const comp = state.companies.find((c) => c.id === v.companyId);
    return (
      !q ||
      v.title.toLowerCase().includes(q) ||
      v.area.toLowerCase().includes(q) ||
      (comp?.name.toLowerCase().includes(q) ?? false)
    );
  });

  const filteredCompanies = state.companies.filter((c) => {
    const cl = clusters.find((x) => x.id === c.clusterId);
    return (
      !q ||
      c.name.toLowerCase().includes(q) ||
      (cl?.name.toLowerCase().includes(q) ?? false)
    );
  });

  const filteredStudents = state.students.filter(
    (s) =>
      !q ||
      `${s.firstName} ${s.lastName}`.toLowerCase().includes(q) ||
      s.career.toLowerCase().includes(q) ||
      s.country.toLowerCase().includes(q) ||
      s.skills.some((sk) => sk.displayName.toLowerCase().includes(q))
  );

  const handleImport = () => {
    const added = importVacanciesFromCsv(csvText);
    setImportMsg(`Se importaron y normalizaron ${added} vacantes correctamente.`);
    setTimeout(() => {
      setImportMsg(null);
      setImportOpen(false);
    }, 1400);
  };

  return (
    <PortalLayout role="admin">
      <div className="space-y-7">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-6">
          <div className="space-y-1">
            <h1 className="font-academic text-2xl font-medium tracking-tight text-text sm:text-3xl">
              {t.admin.directoryTitle}
            </h1>
            <p className="text-sm text-text-muted">{t.admin.directorySubtitle}</p>
          </div>
          <button
            type="button"
            onClick={() => setImportOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-gold-border bg-surface px-4 py-2 text-xs font-medium text-text hover:border-gold transition-colors duration-200 cursor-pointer"
          >
            <Upload className="h-3.5 w-3.5 text-gold" />
            {t.admin.importCsvBtn}
          </button>
        </div>

        {/* Connected Segmented Tabs + Search */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div
            role="tablist"
            className="inline-flex max-w-full flex-wrap items-center rounded-lg border border-border bg-surface p-1 text-xs font-medium self-start"
          >
            {(
              [
                { key: 'vacancies', label: `${t.admin.tabVacancies} (${state.vacancies.length})` },
                { key: 'companies', label: `${t.admin.tabCompanies} (${state.companies.length})` },
                { key: 'students', label: `${t.admin.tabStudents} (${state.students.length})` },
              ] as const
            ).map((item) => (
              <button
                key={item.key}
                type="button"
                role="tab"
                aria-selected={tab === item.key}
                onClick={() => setParams({ tab: item.key })}
                className={`tabular-nums-clean rounded-md px-3.5 py-1.5 transition-colors duration-200 cursor-pointer ${
                  tab === item.key ? 'bg-navy text-navy-fg' : 'text-text-muted hover:text-text'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-80">
            <Search className="h-4 w-4 text-text-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.common.search}
              className="w-full rounded-lg border border-border bg-surface pl-9 pr-3 py-2 text-xs text-text focus:border-gold focus:outline-none"
            />
          </div>
        </div>

        {/* Precision Editorial Table */}
        <div className="overflow-x-auto rounded-xl border border-border bg-surface">
          {tab === 'vacancies' && (
            <table className="w-full min-w-[640px] text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-border bg-surface-subtle text-xs font-medium text-text-muted">
                  <th className="py-3.5 px-4">Vacante</th>
                  <th className="py-3.5 px-4">Empresa y clúster</th>
                  <th className="py-3.5 px-4">Cupos</th>
                  <th className="py-3.5 px-4">Modalidad</th>
                  <th className="py-3.5 px-4">Estado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredVacancies.map((v) => {
                  const comp = state.companies.find((c) => c.id === v.companyId);
                  const cl = clusters.find((x) => x.id === v.clusterId);
                  return (
                    <tr key={v.id} className="hover:bg-surface-subtle/60 transition-colors duration-150">
                      <td className="py-3.5 px-4">
                        <p className="font-medium text-text text-sm">{v.title}</p>
                        <p className="text-xs text-text-muted">{t.programs[v.programType]}</p>
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-medium text-text">{comp?.name}</p>
                        <p className="text-xs text-gold">{cl?.name}</p>
                      </td>
                      <td className="tabular-nums-clean py-3.5 px-4 font-medium text-text">
                        {v.slotsFilled}/{v.slotsTotal}
                      </td>
                      <td className="tabular-nums-clean py-3.5 px-4 text-text-muted">
                        {t.modalities[v.modality]} · {v.hoursPerWeek} h
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`rounded-md border px-2.5 py-0.5 text-xs font-medium ${
                            v.status === 'active'
                              ? 'border-success/20 bg-success-soft text-success'
                              : v.status === 'paused'
                              ? 'border-warn/20 bg-warn-soft text-warn'
                              : 'border-border bg-surface-subtle text-text-muted'
                          }`}
                        >
                          {v.status === 'active'
                            ? 'Activa'
                            : v.status === 'paused'
                            ? 'Pausada'
                            : 'Cerrada'}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}

          {tab === 'companies' && (
            <table className="w-full min-w-[640px] text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-border bg-surface-subtle text-xs font-medium text-text-muted">
                  <th className="py-3.5 px-4">Empresa</th>
                  <th className="py-3.5 px-4">Clúster</th>
                  <th className="py-3.5 px-4">Contacto</th>
                  <th className="py-3.5 px-4">Vacantes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredCompanies.map((c) => {
                  const cl = clusters.find((x) => x.id === c.clusterId);
                  const vacCount = state.vacancies.filter((v) => v.companyId === c.id).length;
                  return (
                    <tr key={c.id} className="hover:bg-surface-subtle/60 transition-colors duration-150">
                      <td className="py-3.5 px-4 font-medium text-text text-sm">{c.name}</td>
                      <td className="py-3.5 px-4 text-gold font-medium">{cl?.name}</td>
                      <td className="py-3.5 px-4 text-text-muted">
                        {c.contactName} · {c.contactEmail}
                      </td>
                      <td className="tabular-nums-clean py-3.5 px-4 font-medium text-text">
                        {vacCount}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}

          {tab === 'students' && (
            <table className="w-full min-w-[640px] text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-border bg-surface-subtle text-xs font-medium text-text-muted">
                  <th className="py-3.5 px-4">Estudiante</th>
                  <th className="py-3.5 px-4">Carrera y universidad</th>
                  <th className="py-3.5 px-4">Top habilidades (1–10)</th>
                  <th className="py-3.5 px-4">Estado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredStudents.map((s) => {
                  const uni = universities.find((u) => u.id === s.universityId);
                  return (
                    <tr key={s.id} className="hover:bg-surface-subtle/60 transition-colors duration-150">
                      <td className="py-3.5 px-4">
                        <p className="font-medium text-text text-sm">
                          {s.firstName} {s.lastName}
                        </p>
                        <p className="text-xs text-text-muted">
                          {s.country} · {s.email}
                        </p>
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="text-text font-medium">{s.career}</p>
                        <p className="text-xs text-text-muted">
                          {uni?.shortName ?? s.universityOther}
                        </p>
                      </td>
                      <td className="tabular-nums-clean py-3.5 px-4 text-text-muted">
                        {s.skills
                          .slice(0, 3)
                          .map((sk) => `${sk.displayName} ${sk.level}/10`)
                          .join(' · ')}
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`rounded-md border px-2.5 py-0.5 text-xs font-medium ${
                            s.profileStatus === 'validated'
                              ? 'border-success/20 bg-success-soft text-success'
                              : 'border-warn/20 bg-warn-soft text-warn'
                          }`}
                        >
                          {s.profileStatus === 'validated' ? 'Validado' : 'Pendiente'}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* CSV Importer Modal */}
      {importOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4">
          <div
            role="dialog"
            aria-modal="true"
            className="w-full max-w-2xl rounded-2xl border border-border bg-surface p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h2 className="font-academic text-xl font-medium text-text">
                {t.admin.importCsvBtn}
              </h2>
              <button
                type="button"
                onClick={() => setImportOpen(false)}
                className="text-text-muted hover:text-text cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="text-xs text-text-muted">
              Pegá filas CSV normalizadas (ya incluye ejemplos reales de la planilla de Study Córdoba: Bitsion, Ingenera SRL y Ecokil).
            </p>
            <textarea
              rows={7}
              value={csvText}
              onChange={(e) => setCsvText(e.target.value)}
              className="w-full rounded-xl border border-border bg-surface-subtle p-3 font-mono text-xs text-text"
            />
            {importMsg && (
              <p className="rounded-lg bg-success-soft px-3 py-2 text-xs font-medium text-success">
                {importMsg}
              </p>
            )}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setImportOpen(false)}
                className="rounded-lg border border-border px-4 py-2 text-xs font-medium text-text cursor-pointer"
              >
                {t.company.cancel}
              </button>
              <button
                type="button"
                onClick={handleImport}
                className="rounded-lg bg-navy px-5 py-2 text-xs font-medium text-navy-fg hover:bg-navy-hover cursor-pointer"
              >
                Importar y normalizar
              </button>
            </div>
          </div>
        </div>
      )}
    </PortalLayout>
  );
}

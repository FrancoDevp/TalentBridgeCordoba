-- ============================================================================
-- TALENT BRIDGE CÓRDOBA — Setup Completo para Supabase (Tablas + Storage + Seed)
-- Pegá este archivo completo en Supabase -> SQL Editor y presioná "Run".
-- Es 100% idempotente (podés ejecutarlo más de una vez sin errores).
-- ============================================================================

-- 1. TABLAS PRINCIPALES
create table if not exists public.clusters (
  id text primary key,
  slug text not null unique,
  name text not null
);

create table if not exists public.universities (
  id text primary key,
  short_name text not null,
  name text not null unique
);

create table if not exists public.skills_catalog (
  slug text primary key,
  display_name text not null,
  category text not null default 'General'
);

create table if not exists public.companies (
  id text primary key,
  name text not null,
  cluster_id text not null references public.clusters(id),
  contact_name text not null,
  contact_email text not null,
  contact_phone text not null,
  website text,
  description text not null,
  size text not null,
  location text not null
);

create table if not exists public.students (
  id text primary key,
  first_name text not null,
  last_name text not null,
  email text not null,
  phone text not null default '',
  country text not null,
  career text not null,
  university_id text not null,
  university_other text,
  program_type text not null check (program_type in ('practica_pre_profesional', 'inside_cordoba')),
  languages jsonb not null default '[]'::jsonb,
  skills jsonb not null default '[]'::jsonb,
  cv_filename text not null,
  cv_summary text not null default '',
  custom_cv_filename text,
  custom_cv_url text,
  available_from text not null,
  available_to text not null,
  hours_per_week int not null default 20,
  modalities text[] not null default '{}',
  docs_ready boolean not null default true,
  privacy_consent_at timestamptz,
  profile_status text not null default 'pending_validation' check (profile_status in ('draft', 'pending_validation', 'validated', 'needs_update')),
  validation_note text,
  validated_at timestamptz,
  deletion_requested_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.vacancies (
  id text primary key,
  company_id text not null references public.companies(id) on delete cascade,
  cluster_id text not null references public.clusters(id),
  title text not null,
  area text not null,
  program_type text not null check (program_type in ('practica_pre_profesional', 'inside_cordoba')),
  slots_total int not null check (slots_total >= 1),
  slots_filled int not null default 0 check (slots_filled >= 0),
  description text not null,
  first_week_tasks text not null,
  required_skills jsonb not null default '[]'::jsonb,
  required_languages jsonb not null default '[]'::jsonb,
  modality text not null check (modality in ('presencial', 'hibrida', 'remota')),
  hours_per_week int not null default 20,
  start_date text not null,
  end_date text not null,
  sla_days int not null default 15,
  deadline_at timestamptz not null,
  status text not null default 'active' check (status in ('active', 'paused', 'closed')),
  created_at timestamptz not null default now()
);

create table if not exists public.applications (
  id text primary key,
  student_id text not null references public.students(id) on delete cascade,
  vacancy_id text not null references public.vacancies(id) on delete cascade,
  status text not null check (status in (
    'en_validacion', 'ajuste_solicitado', 'enviada_empresa', 'rechazada_coord',
    'interes_empresa', 'micro_prueba_solicitada', 'descartada_empresa',
    'entrevista_agendada', 'vinculada', 'feedback_enviado'
  )),
  company_decision text check (company_decision in ('ok', 'micro_test', 'discarded')),
  feedback_reasons text[] not null default '{}',
  company_feedback_text text,
  coordinator_feedback_text text,
  micro_test_prompt text,
  micro_test_submission_url text,
  interview_at timestamptz,
  interview_link text,
  interview_note text,
  rri_notified boolean default false,
  created_at timestamptz not null default now(),
  last_action_at timestamptz not null default now(),
  sla_due_at timestamptz not null
);

create table if not exists public.notifications (
  id text primary key,
  target_role text not null check (target_role in ('student', 'company', 'admin')),
  target_entity_id text,
  title text not null,
  body text not null,
  deep_link text not null,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

-- 2. ROW LEVEL SECURITY (Habilitado con políticas abiertas para validación/demo V1)
-- Nota: al sumar Supabase Auth en etapa siguiente, restringir usando auth.uid() y rol.
alter table public.clusters enable row level security;
alter table public.universities enable row level security;
alter table public.skills_catalog enable row level security;
alter table public.companies enable row level security;
alter table public.students enable row level security;
alter table public.vacancies enable row level security;
alter table public.applications enable row level security;
alter table public.notifications enable row level security;

do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'clusters','universities','skills_catalog','companies',
    'students','vacancies','applications','notifications'
  ] loop
    execute format('drop policy if exists "tb_public_all_%s" on public.%I', tbl, tbl);
    execute format('create policy "tb_public_all_%s" on public.%I for all using (true) with check (true)', tbl, tbl);
  end loop;
end $$;

-- 3. STORAGE BUCKET PARA CVS PERSONALIZADOS
insert into storage.buckets (id, name, public)
values ('cvs', 'cvs', true)
on conflict (id) do nothing;

drop policy if exists "tb_cvs_public_read" on storage.objects;
create policy "tb_cvs_public_read" on storage.objects
  for select using (bucket_id = 'cvs');

drop policy if exists "tb_cvs_public_insert" on storage.objects;
create policy "tb_cvs_public_insert" on storage.objects
  for insert with check (bucket_id = 'cvs');

drop policy if exists "tb_cvs_public_update" on storage.objects;
create policy "tb_cvs_public_update" on storage.objects
  for update using (bucket_id = 'cvs');

drop policy if exists "tb_cvs_public_delete" on storage.objects;
create policy "tb_cvs_public_delete" on storage.objects
  for delete using (bucket_id = 'cvs');

-- 4. DATOS SEMILLA REALES DE CÓRDOBA
insert into public.clusters (id, slug, name) values
  ('cl-bim', 'cordoba-bim', 'Cordoba BIM Cluster'),
  ('cl-bpo', 'bpo-kpo', 'BPO & KPO Córdoba Cluster'),
  ('cl-turismo-salud', 'turismo-salud', 'Cluster Turismo Salud Córdoba'),
  ('cl-welcome', 'cordoba-welcome', 'Córdoba Welcome, Clúster de Eventos'),
  ('cl-franquicias', 'franquicias', 'Cluster Franquicias Córdoba'),
  ('cl-localizacion', 'localizacion', 'Cluster de Localización e Interpretación de Córdoba'),
  ('cl-fintech', 'fintech', 'Cluster Fintech Córdoba'),
  ('cl-creativa', 'cordoba-creativa', 'Córdoba Creativa - Capital de Ideas'),
  ('cl-salud-humana', 'salud-humana', 'Cluster de Investigación e Innovación en Salud Humana'),
  ('cl-otro', 'otro-organizacion', 'Otro / Organización sin clúster')
on conflict (id) do nothing;

insert into public.universities (id, short_name, name) values
  ('uni-unc', 'UNC', 'Universidad Nacional de Córdoba'),
  ('uni-utn', 'UTN FRC', 'Universidad Tecnológica Nacional · Facultad Regional Córdoba'),
  ('uni-ucc', 'UCC', 'Universidad Católica de Córdoba'),
  ('uni-ubp', 'UBP', 'Universidad Blas Pascal'),
  ('uni-s21', 'Siglo 21', 'Universidad Siglo 21'),
  ('uni-upc', 'UPC', 'Universidad Provincial de Córdoba'),
  ('uni-iua', 'IUA', 'Instituto Universitario Aeronáutico'),
  ('uni-unvm', 'UNVM', 'Universidad Nacional de Villa María (Sede Córdoba)')
on conflict (id) do nothing;

insert into public.skills_catalog (slug, display_name, category) values
  ('python', 'Python', 'Tecnología y Datos'),
  ('sql', 'SQL', 'Tecnología y Datos'),
  ('power-bi', 'Power BI', 'Tecnología y Datos'),
  ('analisis-de-datos', 'Análisis de Datos', 'Tecnología y Datos'),
  ('react', 'React', 'Tecnología y Datos'),
  ('typescript', 'TypeScript', 'Tecnología y Datos'),
  ('testing-qa', 'Testing Manual (QA)', 'Tecnología y Datos'),
  ('autocad', 'AutoCAD', 'Arquitectura e Ingeniería'),
  ('revit-bim', 'Revit / BIM', 'Arquitectura e Ingeniería'),
  ('photoshop', 'Adobe Photoshop', 'Diseño y Comunicación'),
  ('illustrator', 'Adobe Illustrator', 'Diseño y Comunicación'),
  ('meta-ads', 'Meta Ads / Redes Sociales', 'Marketing'),
  ('redaccion-creativa', 'Redacción Creativa', 'Marketing'),
  ('excel-avanzado', 'Excel y Planillas', 'Gestión y Negocios'),
  ('gestion-comercial', 'Gestión Comercial y CRM', 'Gestión y Negocios'),
  ('analisis-de-riesgo', 'Análisis Operativo y Riesgo', 'Finanzas y Operaciones'),
  ('calidad-procesos', 'Calidad y Mejora de Procesos', 'Operaciones'),
  ('biotecnologia-lab', 'Laboratorio y Biotecnología', 'Ciencia y Salud'),
  ('analisis-genomico', 'Análisis Genómico / R', 'Ciencia y Salud'),
  ('gestion-humana', 'Gestión de Talento / RRHH', 'Gestión y Negocios')
on conflict (slug) do nothing;

insert into public.companies (id, name, cluster_id, contact_name, contact_email, contact_phone, website, description, size, location) values
  ('comp-olpa', 'Olpa Group', 'cl-fintech', 'Carolina Bustos', 'talento@olpagroup.com.ar', '+54 351 512-4401', 'https://olpagroup.com.ar', 'Grupo fintech y analytics enfocado en inteligencia de mercado, tableros con IA y crecimiento digital.', '45 colaboradores', 'Córdoba Capital · Nueva Córdoba'),
  ('comp-gp', 'G+P The Brand Band S.A.', 'cl-creativa', 'Martín Salgado', 'equipo@thebrandband.com.ar', '+54 351 489-2210', 'https://thebrandband.com.ar', 'Estudio integral de branding, identidad visual, packaging y estrategia digital para marcas e industrias.', '28 colaboradores', 'Córdoba Capital · 100% Remoto'),
  ('comp-suring', 'SURING S.A.S.', 'cl-bim', 'Arq. Valeria Méndez', 'proyectos@suring.com.ar', '+54 351 602-1180', 'https://suring.com.ar', 'Ingeniería civil, arquitectura y modelado BIM orientado a infraestructura y desarrollo comercial internacional.', '35 colaboradores', 'Córdoba Capital · Remoto / Híbrido'),
  ('comp-vnglobal', 'VN GLOBAL', 'cl-bpo', 'Sofía Pereyra', 'rrhh@vnglobal.com.ar', '+54 351 421-9030', 'https://vnglobal.com.ar', 'Soluciones tecnológicas, soporte BPO/KPO y desarrollo de sistemas empresariales en Córdoba.', '140 colaboradores', 'Córdoba Capital · Centro'),
  ('comp-biocba', 'BioCórdoba Labs S.A.', 'cl-salud-humana', 'Dr. Esteban Luján', 'id@biocordobalabs.com.ar', '+54 351 550-7712', 'https://biocordobalabs.com.ar', 'Laboratorio de investigación aplicada en biotecnología, salud humana y análisis genómico vinculado a universidades locales.', '65 colaboradores', 'Córdoba Capital · Ciudad Universitaria'),
  ('comp-celesol', 'Red Unisol · Mutual Celesol', 'cl-fintech', 'Lucas Ferreyra', 'operaciones@redunisol.org.ar', '+54 351 428-3390', null, 'Servicios integrales y herramientas digitales para entidades mutuales, análisis operativo y gestión de riesgo.', '50 colaboradores', 'Córdoba Capital · Centro')
on conflict (id) do nothing;

insert into public.students (
  id, first_name, last_name, email, phone, country, career, university_id, program_type,
  languages, skills, cv_filename, cv_summary, available_from, available_to, hours_per_week,
  modalities, docs_ready, privacy_consent_at, profile_status, validated_at, deletion_requested_at
) values
  (
    'stu-maria', 'María', 'Rossi', 'maria.rossi@studenti.unibo.it', '+54 9 351 612-8840', 'Italia',
    'Ingeniería en Sistemas y Ciencia de Datos', 'uni-unc', 'practica_pre_profesional',
    '[{"language":"Italiano","level":"Nativo","isNative":true},{"language":"Español","level":"B2","isNative":false},{"language":"Inglés","level":"C1","isNative":false}]'::jsonb,
    '[{"slug":"python","displayName":"Python","level":8},{"slug":"sql","displayName":"SQL","level":8},{"slug":"power-bi","displayName":"Power BI","level":7},{"slug":"analisis-de-datos","displayName":"Análisis de Datos","level":8},{"slug":"excel-avanzado","displayName":"Excel y Planillas","level":9},{"slug":"meta-ads","displayName":"Meta Ads / Redes Sociales","level":5}]'::jsonb,
    'CV_Maria_Rossi_Data_2026.pdf',
    'Estudiante de último año de Ingeniería en Sistemas en intercambio en la UNC. Experiencia académica en tableros de BI, Python para limpieza de datos y automatización de reportes.',
    '2026-09-01', '2026-12-15', 25, array['presencial','hibrida','remota'], true,
    '2026-08-18T14:20:00Z', 'validated', '2026-08-19T10:15:00Z', null
  ),
  (
    'stu-lucas', 'Lucas', 'Almeida', 'lucas.almeida@usp.br', '+54 9 351 540-2193', 'Brasil',
    'Arquitectura y Urbanismo', 'uni-unc', 'practica_pre_profesional',
    '[{"language":"Portugués","level":"Nativo","isNative":true},{"language":"Español","level":"B2","isNative":false},{"language":"Inglés","level":"B2","isNative":false}]'::jsonb,
    '[{"slug":"autocad","displayName":"AutoCAD","level":9},{"slug":"revit-bim","displayName":"Revit / BIM","level":7},{"slug":"photoshop","displayName":"Adobe Photoshop","level":7},{"slug":"sketchup-pro","displayName":"SketchUp Pro","level":8,"isCustom":true}]'::jsonb,
    'Portfolio_Lucas_Almeida_BIM.pdf',
    'Estudiante de 5° año de Arquitectura (USP / intercambio UNC). Especializado en documentación ejecutiva con AutoCAD, modelado BIM en Revit y visualización arquitectónica.',
    '2026-09-01', '2026-11-30', 20, array['hibrida','remota'], true,
    '2026-08-20T09:10:00Z', 'pending_validation', null, null
  ),
  (
    'stu-camille', 'Camille', 'Dubois', 'camille.dubois@sciencespo.fr', '+54 9 351 398-1142', 'Francia',
    'Comunicación Digital y Diseño de Marcas', 'uni-ucc', 'inside_cordoba',
    '[{"language":"Francés","level":"Nativo","isNative":true},{"language":"Español","level":"C1","isNative":false},{"language":"Inglés","level":"C1","isNative":false}]'::jsonb,
    '[{"slug":"photoshop","displayName":"Adobe Photoshop","level":8},{"slug":"illustrator","displayName":"Adobe Illustrator","level":8},{"slug":"meta-ads","displayName":"Meta Ads / Redes Sociales","level":7},{"slug":"redaccion-creativa","displayName":"Redacción Creativa","level":9},{"slug":"figma","displayName":"Figma","level":8,"isCustom":true}]'::jsonb,
    'Camille_Dubois_Brand_CV.pdf',
    'Profesional en comunicación y branding del programa Inside Córdoba. Experiencia en campañas multilingües, diseño de piezas en Adobe Suite y estrategia de redes.',
    '2026-09-01', '2027-06-30', 30, array['remota','hibrida'], true,
    '2026-08-16T16:40:00Z', 'validated', '2026-08-17T11:00:00Z', null
  ),
  (
    'stu-diego', 'Diego', 'Ramírez', 'diego.ramirez@unal.edu.co', '+54 9 351 701-5520', 'Colombia',
    'Desarrollo en Software', 'uni-utn', 'practica_pre_profesional',
    '[{"language":"Español","level":"Nativo","isNative":true},{"language":"Inglés","level":"B2","isNative":false}]'::jsonb,
    '[{"slug":"react","displayName":"React","level":8},{"slug":"typescript","displayName":"TypeScript","level":7},{"slug":"sql","displayName":"SQL","level":7},{"slug":"testing-qa","displayName":"Testing Manual (QA)","level":8},{"slug":"python","displayName":"Python","level":6}]'::jsonb,
    'Diego_Ramirez_Software_CV.pdf',
    'Estudiante de Ingeniería y Desarrollo de Software en UTN FRC. Foco en aplicaciones React/TypeScript, pruebas QA funcionales y soporte a plataformas internas.',
    '2026-09-01', '2026-12-20', 25, array['presencial','hibrida','remota'], true,
    '2026-08-21T12:00:00Z', 'pending_validation', null, null
  ),
  (
    'stu-hannah', 'Hannah', 'Weber', 'hannah.weber@tum.de', '+54 9 351 677-3011', 'Alemania',
    'Biotecnología y Biología Molecular', 'uni-unc', 'practica_pre_profesional',
    '[{"language":"Alemán","level":"Nativo","isNative":true},{"language":"Inglés","level":"C2","isNative":false},{"language":"Español","level":"B1","isNative":false}]'::jsonb,
    '[{"slug":"biotecnologia-lab","displayName":"Laboratorio y Biotecnología","level":9},{"slug":"analisis-genomico","displayName":"Análisis Genómico / R","level":8},{"slug":"python","displayName":"Python","level":6},{"slug":"analisis-de-datos","displayName":"Análisis de Datos","level":7}]'::jsonb,
    'Hannah_Weber_Biotech_CV.pdf',
    'Estudiante de Biotecnología (TU Munich) en semestre académico en Córdoba. Experiencia en laboratorio molecular, estadística en R y análisis de datos experimentales.',
    '2026-09-01', '2027-02-28', 25, array['presencial','hibrida'], true,
    '2026-08-15T10:00:00Z', 'validated', '2026-08-16T09:30:00Z', '2026-08-22T15:00:00Z'
  )
on conflict (id) do nothing;

insert into public.vacancies (
  id, company_id, cluster_id, title, area, program_type, slots_total, slots_filled,
  description, first_week_tasks, required_skills, required_languages, modality,
  hours_per_week, start_date, end_date, sla_days, deadline_at, status, created_at
) values
  (
    'vac-olpa-data', 'comp-olpa', 'cl-fintech', 'Analista de Datos y Tableros con IA', 'Analytics & Growth', 'practica_pre_profesional', 2, 0,
    'Sumate al equipo de inteligencia de negocio de Olpa Group para estructurar fuentes de datos comerciales, diseñar tableros de seguimiento y acompañar análisis de mercado.',
    'Relevar planillas actuales de campañas, armar un tablero base en Power BI con métricas clave y documentar consultas SQL de limpieza.',
    '[{"slug":"python","displayName":"Python","requiredLevel":7,"priority":"key"},{"slug":"sql","displayName":"SQL","requiredLevel":7,"priority":"key"},{"slug":"power-bi","displayName":"Power BI","requiredLevel":7,"priority":"key"},{"slug":"analisis-de-datos","displayName":"Análisis de Datos","requiredLevel":7,"priority":"nice_to_have"},{"slug":"excel-avanzado","displayName":"Excel y Planillas","requiredLevel":8,"priority":"nice_to_have"}]'::jsonb,
    '[{"language":"Español","minLevel":"B2"},{"language":"Inglés","minLevel":"B2"}]'::jsonb,
    'presencial', 20, '2026-09-01', '2026-11-30', 12, '2026-09-05T23:59:00Z', 'active', '2026-08-14T10:00:00Z'
  ),
  (
    'vac-suring-bim', 'comp-suring', 'cl-bim', 'Asistente Técnico de Arquitectura y BIM', 'Área Técnica · Ingeniería y Arquitectura', 'practica_pre_profesional', 2, 0,
    'Acompañamiento técnico en documentación de proyectos de infraestructura y arquitectura utilizando metodologías BIM y planos ejecutivos.',
    'Revisar planos base en AutoCAD, estandarizar capas del proyecto piloto y apoyar el modelado de familias simples en Revit.',
    '[{"slug":"autocad","displayName":"AutoCAD","requiredLevel":8,"priority":"key"},{"slug":"revit-bim","displayName":"Revit / BIM","requiredLevel":7,"priority":"key"},{"slug":"photoshop","displayName":"Adobe Photoshop","requiredLevel":6,"priority":"nice_to_have"}]'::jsonb,
    '[{"language":"Español","minLevel":"B1"}]'::jsonb,
    'remota', 20, '2026-09-01', '2026-11-30', 15, '2026-09-10T23:59:00Z', 'active', '2026-08-15T11:30:00Z'
  ),
  (
    'vac-gp-design', 'comp-gp', 'cl-creativa', 'Diseño Gráfico y Contenido Digital', 'Branding y Redes Sociales', 'inside_cordoba', 1, 0,
    'Desarrollo de piezas de identidad visual, contenido editorial para redes sociales y apoyo creativo en campañas para clientes industriales y comerciales.',
    'Adaptar piezas gráficas de un manual de marca existente en Illustrator/Photoshop y proponer un calendario semanal de contenidos.',
    '[{"slug":"photoshop","displayName":"Adobe Photoshop","requiredLevel":7,"priority":"key"},{"slug":"illustrator","displayName":"Adobe Illustrator","requiredLevel":7,"priority":"key"},{"slug":"meta-ads","displayName":"Meta Ads / Redes Sociales","requiredLevel":6,"priority":"nice_to_have"},{"slug":"redaccion-creativa","displayName":"Redacción Creativa","requiredLevel":7,"priority":"nice_to_have"}]'::jsonb,
    '[{"language":"Español","minLevel":"B2"}]'::jsonb,
    'remota', 25, '2026-09-01', '2027-06-30', 20, '2026-09-18T23:59:00Z', 'active', '2026-08-16T09:00:00Z'
  ),
  (
    'vac-vn-tech', 'comp-vnglobal', 'cl-bpo', 'Soporte de Tecnología, QA y Sistemas', 'Tecnología y Sistemas', 'practica_pre_profesional', 1, 0,
    'Participación en pruebas funcionales de aplicaciones internas, soporte evolutivo en frontend React y validación de incidencias con el equipo de sistemas.',
    'Ejecutar checklist de pruebas QA en un módulo web interno, documentar bugs reproducibles y corregir ajustes de interfaz en React.',
    '[{"slug":"testing-qa","displayName":"Testing Manual (QA)","requiredLevel":7,"priority":"key"},{"slug":"react","displayName":"React","requiredLevel":7,"priority":"key"},{"slug":"sql","displayName":"SQL","requiredLevel":6,"priority":"key"},{"slug":"typescript","displayName":"TypeScript","requiredLevel":6,"priority":"nice_to_have"}]'::jsonb,
    '[{"language":"Español","minLevel":"B2"}]'::jsonb,
    'presencial', 20, '2026-09-01', '2026-11-30', 10, '2026-09-04T23:59:00Z', 'active', '2026-08-17T14:00:00Z'
  ),
  (
    'vac-biocba-id', 'comp-biocba', 'cl-salud-humana', 'Investigador Jr. en Biotecnología y Genómica', 'I+D Biotecnología', 'practica_pre_profesional', 1, 0,
    'Colaboración en proyectos de análisis genómico, procesamiento estadístico de datos experimentales e informes técnicos junto a investigadores senior.',
    'Familiarizarse con protocolos de bioseguridad del laboratorio, limpiar un dataset experimental en R/Python y redactar un informe breve de resultados.',
    '[{"slug":"biotecnologia-lab","displayName":"Laboratorio y Biotecnología","requiredLevel":8,"priority":"key"},{"slug":"analisis-genomico","displayName":"Análisis Genómico / R","requiredLevel":7,"priority":"key"},{"slug":"analisis-de-datos","displayName":"Análisis de Datos","requiredLevel":7,"priority":"nice_to_have"}]'::jsonb,
    '[{"language":"Inglés","minLevel":"C1"},{"language":"Español","minLevel":"B1"}]'::jsonb,
    'hibrida', 25, '2026-09-01', '2027-02-28', 14, '2026-09-12T23:59:00Z', 'active', '2026-08-18T08:45:00Z'
  ),
  (
    'vac-celesol-risk', 'comp-celesol', 'cl-fintech', 'Asistente de Análisis Operativo y Riesgo', 'Análisis y Riesgo', 'practica_pre_profesional', 1, 0,
    'Control y ordenamiento de documentación operativa, seguimiento de indicadores en planillas y detección temprana de inconsistencias en procesos internos.',
    'Auditar una muestra de planillas operativas, detectar datos faltantes y armar un reporte semanal de control.',
    '[{"slug":"excel-avanzado","displayName":"Excel y Planillas","requiredLevel":8,"priority":"key"},{"slug":"analisis-de-riesgo","displayName":"Análisis Operativo y Riesgo","requiredLevel":6,"priority":"key"},{"slug":"analisis-de-datos","displayName":"Análisis de Datos","requiredLevel":6,"priority":"nice_to_have"}]'::jsonb,
    '[{"language":"Español","minLevel":"B2"}]'::jsonb,
    'presencial', 20, '2026-09-01', '2026-11-30', 15, '2026-09-14T23:59:00Z', 'active', '2026-08-19T12:10:00Z'
  )
on conflict (id) do nothing;

insert into public.applications (
  id, student_id, vacancy_id, status, company_decision, feedback_reasons,
  company_feedback_text, coordinator_feedback_text, interview_at, interview_link,
  rri_notified, created_at, last_action_at, sla_due_at
) values
  ('app-1', 'stu-maria', 'vac-olpa-data', 'enviada_empresa', null, '{}', null, null, null, null, false, '2026-08-19T11:00:00Z', '2026-08-20T09:30:00Z', '2026-08-25T18:00:00Z'),
  ('app-2', 'stu-diego', 'vac-olpa-data', 'en_validacion', null, '{}', null, null, null, null, false, '2026-08-18T16:00:00Z', '2026-08-18T16:00:00Z', '2026-08-24T18:00:00Z'),
  ('app-3', 'stu-lucas', 'vac-suring-bim', 'en_validacion', null, '{}', null, null, null, null, false, '2026-08-21T10:15:00Z', '2026-08-21T10:15:00Z', '2026-08-24T10:15:00Z'),
  ('app-4', 'stu-diego', 'vac-vn-tech', 'en_validacion', null, '{}', null, null, null, null, false, '2026-08-21T14:30:00Z', '2026-08-21T14:30:00Z', '2026-08-24T14:30:00Z'),
  ('app-5', 'stu-camille', 'vac-gp-design', 'interes_empresa', 'ok', array['strong_skills','great_language'], 'Excelente dominio de Adobe Suite y redacción creativa en tres idiomas. Queremos avanzar con una entrevista técnica breve esta semana para mostrarle los proyectos activos.', null, null, null, false, '2026-08-17T12:00:00Z', '2026-08-21T17:00:00Z', '2026-08-25T17:00:00Z'),
  ('app-6', 'stu-maria', 'vac-celesol-risk', 'descartada_empresa', 'discarded', array['role_alignment'], 'María tiene un perfil técnico muy sólido en programación y BI, pero esta vacante está más orientada a auditoría documental administrativa. Recomendamos priorizar su postulación en roles de Analytics.', null, null, null, false, '2026-08-18T10:00:00Z', '2026-08-21T16:10:00Z', '2026-08-24T16:10:00Z'),
  ('app-7', 'stu-hannah', 'vac-biocba-id', 'entrevista_agendada', 'ok', array['strong_skills','academic_fit'], 'Cumple con creces la formación en biología molecular y análisis en R. Ideal para integrarse al proyecto de genómica.', 'Coordinamos entrevista con Dr. Esteban Luján y notificamos al Área de Relaciones Internacionales de UNC.', '2026-08-27T14:00:00Z', 'https://meet.google.com/cba-biolab-2026', true, '2026-08-16T11:00:00Z', '2026-08-20T15:00:00Z', '2026-08-27T14:00:00Z')
on conflict (id) do nothing;

insert into public.notifications (id, target_role, target_entity_id, title, body, deep_link, is_read, created_at) values
  ('not-1', 'student', 'stu-maria', 'Tu perfil fue validado por Coordinación', 'Lisandro validó tus habilidades y tu postulación en Olpa Group ya fue enviada a la empresa.', '/estudiante/postulaciones?app=app-1', false, '2026-08-20T09:35:00Z'),
  ('not-2', 'company', 'comp-olpa', 'Candidato validado por Coordinación listo para veredicto', 'Lisandro validó los datos y habilidades de María Rossi para Analista de Datos y Tableros con IA. Revisá su perfil completo y enviá tu veredicto.', '/empresa/candidatos?vacancy=vac-olpa-data', false, '2026-08-20T09:36:00Z'),
  ('not-3', 'admin', null, '3 postulaciones pendientes de tu validación', 'Diego Ramírez (Olpa Group y VN GLOBAL) y Lucas Almeida (SURING) esperan que valides sus datos antes de llegar a las empresas.', '/admin?tab=validation', false, '2026-08-21T14:35:00Z'),
  ('not-4', 'admin', null, 'G+P The Brand Band respondió OK sobre Camille Dubois', 'La empresa dejó feedback positivo y solicita coordinar entrevista.', '/admin?tab=responses', false, '2026-08-21T17:05:00Z'),
  ('not-5', 'admin', null, 'Solicitud de baja de datos (Ley 25.326)', 'Hannah Weber registró una consulta de privacidad para revisar en la pestaña Alertas.', '/admin/alertas?tab=privacy', false, '2026-08-22T15:05:00Z')
on conflict (id) do nothing;

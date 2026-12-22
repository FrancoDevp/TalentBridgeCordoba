-- Talent Bridge Córdoba — Esquema relacional PostgreSQL / Supabase
-- Listo para migrar desde la capa local de validación rápida (Etapa 1) a Supabase (Etapa 2).

create extension if not exists "pgcrypto";

create table if not exists app_config (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

insert into app_config (key, value) values
  ('require_coordinator_validation', 'true'::jsonb),
  ('company_direct_interview_scheduling', 'false'::jsonb),
  ('auto_send_rejection_feedback', 'false'::jsonb),
  ('default_sla_days', '{"validation": 3, "company_response": 5}'::jsonb),
  ('matching_weights', '{"key_skills": 0.55, "languages": 0.20, "nice_skills": 0.15, "availability": 0.10}'::jsonb)
on conflict (key) do nothing;

create table if not exists universities (
  id uuid primary key default gen_random_uuid(),
  short_name text not null,
  name text not null unique
);

create table if not exists clusters (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null
);

create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  role text not null check (role in ('student', 'company', 'admin')),
  full_name text not null,
  phone text,
  preferred_locale text not null default 'es' check (preferred_locale in ('es', 'en', 'pt')),
  preferred_theme text not null default 'light' check (preferred_theme in ('light', 'dark', 'system')),
  created_at timestamptz not null default now()
);

create table if not exists students (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references users(id) on delete cascade,
  country text not null,
  career_text text not null,
  university_id uuid references universities(id),
  university_other text,
  program_type text not null check (program_type in ('practica_pre_profesional', 'inside_cordoba')),
  languages jsonb not null default '[]'::jsonb,
  cv_url text,
  cv_filename text,
  available_from date not null,
  available_to date not null,
  hours_per_week int not null check (hours_per_week between 5 and 45),
  modalities text[] not null default '{}',
  docs_ready boolean not null default true,
  privacy_consent_at timestamptz,
  profile_status text not null default 'draft' check (profile_status in ('draft', 'pending_validation', 'validated', 'needs_update')),
  validation_note text,
  validated_by uuid references users(id),
  validated_at timestamptz,
  deletion_requested_at timestamptz
);

create table if not exists companies (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references users(id) on delete cascade,
  name text not null,
  cluster_id uuid references clusters(id),
  website text,
  description text,
  size text,
  location text default 'Córdoba Capital'
);

create table if not exists skills_catalog (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  display_name text not null,
  category text default 'General',
  is_custom boolean not null default false,
  created_by uuid references users(id)
);

create table if not exists student_skills (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references students(id) on delete cascade,
  skill_id uuid not null references skills_catalog(id),
  level int not null check (level between 1 and 10),
  updated_at timestamptz not null default now(),
  unique (student_id, skill_id)
);

create table if not exists vacancies (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies(id) on delete cascade,
  cluster_id uuid references clusters(id),
  title text not null,
  area text not null,
  program_type text not null check (program_type in ('practica_pre_profesional', 'inside_cordoba')),
  slots_total int not null check (slots_total >= 1),
  slots_filled int not null default 0 check (slots_filled >= 0),
  description text not null,
  first_week_tasks text not null,
  languages_required jsonb not null default '[]'::jsonb,
  modality text not null check (modality in ('presencial', 'hibrida', 'remota')),
  hours_per_week int not null check (hours_per_week between 5 and 45),
  start_date date not null,
  end_date date not null,
  sla_days int not null default 15,
  deadline_at timestamptz not null,
  status text not null default 'active' check (status in ('draft', 'active', 'paused', 'closed')),
  created_at timestamptz not null default now()
);

create table if not exists vacancy_skills (
  id uuid primary key default gen_random_uuid(),
  vacancy_id uuid not null references vacancies(id) on delete cascade,
  skill_id uuid not null references skills_catalog(id),
  required_level int not null check (required_level between 1 and 10),
  priority text not null default 'key' check (priority in ('key', 'nice_to_have')),
  unique (vacancy_id, skill_id)
);

create table if not exists applications (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references students(id) on delete cascade,
  vacancy_id uuid not null references vacancies(id) on delete cascade,
  match_score numeric(5,2) not null,
  match_label text not null check (match_label in ('strong', 'low_gap', 'high_gap')),
  match_breakdown jsonb not null default '{}'::jsonb,
  status text not null check (status in (
    'enviada', 'en_validacion', 'ajuste_solicitado', 'enviada_empresa',
    'rechazada_coord', 'interes_empresa', 'micro_prueba_solicitada',
    'descartada_empresa', 'entrevista_agendada', 'vinculada', 'feedback_enviado'
  )),
  company_decision text check (company_decision in ('ok', 'micro_test', 'discarded')),
  feedback_reasons text[] not null default '{}',
  feedback_text text,
  coordinator_feedback_text text,
  micro_test_prompt text,
  micro_test_submission_url text,
  interview_at timestamptz,
  interview_link text,
  last_action_at timestamptz not null default now(),
  sla_due_at timestamptz not null,
  created_at timestamptz not null default now(),
  unique (student_id, vacancy_id)
);

create table if not exists application_events (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references applications(id) on delete cascade,
  actor_user_id uuid references users(id),
  event_type text not null,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  title text not null,
  body text not null,
  deep_link text not null,
  is_read boolean not null default false,
  channel text not null default 'in_app' check (channel in ('in_app', 'email', 'whatsapp')),
  created_at timestamptz not null default now()
);

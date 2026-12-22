-- ============================================================================
-- TALENT BRIDGE CÓRDOBA — Endurecimiento de Seguridad de Producción (Opción 2)
-- Incluye:
--   1. Tabla user_profiles + Trigger automático de registro (siempre rol 'student')
--   2. Funciones seguras (SECURITY DEFINER) de rol y visibilidad V1
--   3. Protección contra auto-validación de estudiantes (trigger)
--   4. RLS estricto por usuario/rol en las 8 tablas (reemplaza tb_public_all_*)
--   5. Bucket Storage 'cvs' PRIVADO + límite 10 MB + solo PDF/DOC/DOCX + RLS
--   6. Límites de longitud (CHECK) en campos de texto críticos
--
-- Pegá este archivo completo en Supabase -> SQL Editor y presioná "Run".
-- ============================================================================

-- 1. PERFILES DE USUARIO VINCULADOS A SUPABASE AUTH
create table if not exists public.user_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'student' check (role in ('student', 'company', 'admin')),
  student_id text references public.students(id) on delete set null,
  company_id text references public.companies(id) on delete set null,
  full_name text check (full_name is null or char_length(full_name) <= 140),
  created_at timestamptz not null default now()
);

alter table public.user_profiles enable row level security;

-- 2. FUNCIONES AUXILIARES DE SEGURIDAD (search_path fijado para prevenir hijacking)
create or replace function public.current_user_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role from public.user_profiles where id = auth.uid();
$$;

create or replace function public.current_student_id()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select student_id from public.user_profiles where id = auth.uid();
$$;

create or replace function public.current_company_id()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select company_id from public.user_profiles where id = auth.uid();
$$;

-- Una empresa SOLO puede ver estudiantes que tengan una postulación YA VALIDADA por Lisandro
-- en una vacante de esa misma empresa (aplica la regla de negocio V1 a nivel base de datos)
create or replace function public.company_can_view_student(p_student_id text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.applications a
    join public.vacancies v on v.id = a.vacancy_id
    where a.student_id = p_student_id
      and v.company_id = public.current_company_id()
      and a.status not in ('en_validacion', 'ajuste_solicitado', 'rechazada_coord')
  );
$$;

-- Trigger: todo usuario que se registra por formulario público recibe SIEMPRE rol 'student'
-- (nunca confía en metadatos del cliente para asignar admin/company)
create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.user_profiles (id, role, full_name)
  values (
    new.id,
    'student',
    left(coalesce(new.raw_user_meta_data->>'full_name', ''), 140)
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_auth_user();

-- RPC segura para que un estudiante recién registrado vincule su perfil de onboarding
create or replace function public.link_my_student_profile(p_student_id text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'No autenticado';
  end if;

  if public.current_user_role() <> 'student' then
    raise exception 'Solo disponible para cuentas de estudiante';
  end if;

  if public.current_student_id() is not null then
    raise exception 'Esta cuenta ya tiene un perfil de estudiante vinculado';
  end if;

  if not exists (select 1 from public.students where id = p_student_id) then
    raise exception 'El perfil de estudiante indicado no existe';
  end if;

  if exists (select 1 from public.user_profiles where student_id = p_student_id) then
    raise exception 'Ese perfil ya pertenece a otra cuenta';
  end if;

  update public.user_profiles
     set student_id = p_student_id
   where id = auth.uid()
     and student_id is null;
end;
$$;

revoke all on function public.link_my_student_profile(text) from public;
grant execute on function public.link_my_student_profile(text) to authenticated;

-- Trigger: impide que un estudiante se auto-valide (solo Coordinación puede validar perfiles)
create or replace function public.protect_student_validation_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.role() = 'authenticated' and public.current_user_role() <> 'admin' then
    if new.profile_status = 'validated' and old.profile_status is distinct from 'validated' then
      raise exception 'Solo Coordinación puede validar perfiles de estudiantes';
    end if;
    new.validated_at := old.validated_at;
    new.validation_note := old.validation_note;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_protect_student_validation on public.students;
create trigger trg_protect_student_validation
  before update on public.students
  for each row execute function public.protect_student_validation_fields();

-- Backfill: si ya existen usuarios en auth.users, crearles perfil base 'student' si les falta
insert into public.user_profiles (id, role, full_name)
select id, 'student', left(coalesce(raw_user_meta_data->>'full_name', ''), 140)
from auth.users
on conflict (id) do nothing;

-- 3. ELIMINAR POLÍTICAS ABIERTAS DE DEMO ANTERIORES
do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'clusters','universities','skills_catalog','companies',
    'students','vacancies','applications','notifications'
  ] loop
    execute format('drop policy if exists "tb_public_all_%s" on public.%I', tbl, tbl);
  end loop;
end $$;

-- 4. POLÍTICAS RLS ESTRICTAS POR ROL Y PROPIETARIO

-- user_profiles
drop policy if exists "tb_user_profiles_select" on public.user_profiles;
create policy "tb_user_profiles_select" on public.user_profiles
  for select to authenticated
  using (id = auth.uid() or public.current_user_role() = 'admin');

drop policy if exists "tb_user_profiles_admin_all" on public.user_profiles;
create policy "tb_user_profiles_admin_all" on public.user_profiles
  for all to authenticated
  using (public.current_user_role() = 'admin')
  with check (public.current_user_role() = 'admin');

-- Catálogos públicos no sensibles (clusters, universities, skills_catalog)
drop policy if exists "tb_clusters_select" on public.clusters;
create policy "tb_clusters_select" on public.clusters
  for select using (true);

drop policy if exists "tb_clusters_admin_write" on public.clusters;
create policy "tb_clusters_admin_write" on public.clusters
  for all to authenticated
  using (public.current_user_role() = 'admin')
  with check (public.current_user_role() = 'admin');

drop policy if exists "tb_universities_select" on public.universities;
create policy "tb_universities_select" on public.universities
  for select using (true);

drop policy if exists "tb_universities_admin_write" on public.universities;
create policy "tb_universities_admin_write" on public.universities
  for all to authenticated
  using (public.current_user_role() = 'admin')
  with check (public.current_user_role() = 'admin');

drop policy if exists "tb_skills_select" on public.skills_catalog;
create policy "tb_skills_select" on public.skills_catalog
  for select using (true);

drop policy if exists "tb_skills_auth_insert" on public.skills_catalog;
create policy "tb_skills_auth_insert" on public.skills_catalog
  for insert to authenticated
  with check (char_length(display_name) between 1 and 80);

drop policy if exists "tb_skills_admin_write" on public.skills_catalog;
create policy "tb_skills_admin_write" on public.skills_catalog
  for all to authenticated
  using (public.current_user_role() = 'admin')
  with check (public.current_user_role() = 'admin');

-- companies (solo usuarios autenticados pueden leer; solo admin o la propia empresa edita)
drop policy if exists "tb_companies_select" on public.companies;
create policy "tb_companies_select" on public.companies
  for select to authenticated
  using (true);

drop policy if exists "tb_companies_insert" on public.companies;
create policy "tb_companies_insert" on public.companies
  for insert to authenticated
  with check (public.current_user_role() = 'admin');

drop policy if exists "tb_companies_update" on public.companies;
create policy "tb_companies_update" on public.companies
  for update to authenticated
  using (
    public.current_user_role() = 'admin'
    or (public.current_user_role() = 'company' and id = public.current_company_id())
  )
  with check (
    public.current_user_role() = 'admin'
    or (public.current_user_role() = 'company' and id = public.current_company_id())
  );

drop policy if exists "tb_companies_delete" on public.companies;
create policy "tb_companies_delete" on public.companies
  for delete to authenticated
  using (public.current_user_role() = 'admin');

-- vacancies (estudiantes ven activas; empresas ven/gestionan las propias; admin todo)
drop policy if exists "tb_vacancies_select" on public.vacancies;
create policy "tb_vacancies_select" on public.vacancies
  for select to authenticated
  using (
    public.current_user_role() = 'admin'
    or (public.current_user_role() = 'company' and company_id = public.current_company_id())
    or (public.current_user_role() = 'student' and status = 'active')
  );

drop policy if exists "tb_vacancies_insert" on public.vacancies;
create policy "tb_vacancies_insert" on public.vacancies
  for insert to authenticated
  with check (
    public.current_user_role() = 'admin'
    or (public.current_user_role() = 'company' and company_id = public.current_company_id())
  );

drop policy if exists "tb_vacancies_update" on public.vacancies;
create policy "tb_vacancies_update" on public.vacancies
  for update to authenticated
  using (
    public.current_user_role() = 'admin'
    or (public.current_user_role() = 'company' and company_id = public.current_company_id())
  )
  with check (
    public.current_user_role() = 'admin'
    or (public.current_user_role() = 'company' and company_id = public.current_company_id())
  );

drop policy if exists "tb_vacancies_delete" on public.vacancies;
create policy "tb_vacancies_delete" on public.vacancies
  for delete to authenticated
  using (public.current_user_role() = 'admin');

-- students (DATOS PERSONALES LEY 25.326: cero acceso anónimo, aislamiento total)
drop policy if exists "tb_students_select" on public.students;
create policy "tb_students_select" on public.students
  for select to authenticated
  using (
    public.current_user_role() = 'admin'
    or (public.current_user_role() = 'student' and id = public.current_student_id())
    or public.company_can_view_student(id)
  );

drop policy if exists "tb_students_insert" on public.students;
create policy "tb_students_insert" on public.students
  for insert to authenticated
  with check (
    public.current_user_role() = 'admin'
    or (
      public.current_user_role() = 'student'
      and public.current_student_id() is null
      and profile_status in ('draft', 'pending_validation')
    )
  );

drop policy if exists "tb_students_update" on public.students;
create policy "tb_students_update" on public.students
  for update to authenticated
  using (
    public.current_user_role() = 'admin'
    or (public.current_user_role() = 'student' and id = public.current_student_id())
  )
  with check (
    public.current_user_role() = 'admin'
    or (public.current_user_role() = 'student' and id = public.current_student_id())
  );

drop policy if exists "tb_students_delete" on public.students;
create policy "tb_students_delete" on public.students
  for delete to authenticated
  using (public.current_user_role() = 'admin');

-- applications (V1 supervisado por Lisandro aplicado en DB)
drop policy if exists "tb_applications_select" on public.applications;
create policy "tb_applications_select" on public.applications
  for select to authenticated
  using (
    public.current_user_role() = 'admin'
    or (public.current_user_role() = 'student' and student_id = public.current_student_id())
    or (
      public.current_user_role() = 'company'
      and status not in ('en_validacion', 'ajuste_solicitado', 'rechazada_coord')
      and exists (
        select 1 from public.vacancies v
        where v.id = vacancy_id and v.company_id = public.current_company_id()
      )
    )
  );

drop policy if exists "tb_applications_insert" on public.applications;
create policy "tb_applications_insert" on public.applications
  for insert to authenticated
  with check (
    public.current_user_role() = 'admin'
    or (
      public.current_user_role() = 'student'
      and student_id = public.current_student_id()
      and status = 'en_validacion'
    )
  );

drop policy if exists "tb_applications_update" on public.applications;
create policy "tb_applications_update" on public.applications
  for update to authenticated
  using (
    public.current_user_role() = 'admin'
    or (
      public.current_user_role() = 'company'
      and status in ('enviada_empresa', 'interes_empresa', 'micro_prueba_solicitada', 'descartada_empresa')
      and exists (
        select 1 from public.vacancies v
        where v.id = vacancy_id and v.company_id = public.current_company_id()
      )
    )
  )
  with check (
    public.current_user_role() = 'admin'
    or (
      public.current_user_role() = 'company'
      and status in ('interes_empresa', 'micro_prueba_solicitada', 'descartada_empresa')
      and exists (
        select 1 from public.vacancies v
        where v.id = vacancy_id and v.company_id = public.current_company_id()
      )
    )
  );

drop policy if exists "tb_applications_delete" on public.applications;
create policy "tb_applications_delete" on public.applications
  for delete to authenticated
  using (public.current_user_role() = 'admin');

-- notifications (cada rol solo lee y marca como leídas sus propias notificaciones)
drop policy if exists "tb_notifications_select" on public.notifications;
create policy "tb_notifications_select" on public.notifications
  for select to authenticated
  using (
    public.current_user_role() = 'admin'
    or (
      public.current_user_role() = 'student'
      and target_role = 'student'
      and (target_entity_id is null or target_entity_id = public.current_student_id())
    )
    or (
      public.current_user_role() = 'company'
      and target_role = 'company'
      and (target_entity_id is null or target_entity_id = public.current_company_id())
    )
  );

drop policy if exists "tb_notifications_insert" on public.notifications;
create policy "tb_notifications_insert" on public.notifications
  for insert to authenticated
  with check (char_length(title) <= 240 and char_length(body) <= 2000);

drop policy if exists "tb_notifications_update" on public.notifications;
create policy "tb_notifications_update" on public.notifications
  for update to authenticated
  using (
    public.current_user_role() = 'admin'
    or (
      public.current_user_role() = 'student'
      and target_role = 'student'
      and (target_entity_id is null or target_entity_id = public.current_student_id())
    )
    or (
      public.current_user_role() = 'company'
      and target_role = 'company'
      and (target_entity_id is null or target_entity_id = public.current_company_id())
    )
  )
  with check (
    public.current_user_role() = 'admin'
    or (
      public.current_user_role() = 'student'
      and target_role = 'student'
      and (target_entity_id is null or target_entity_id = public.current_student_id())
    )
    or (
      public.current_user_role() = 'company'
      and target_role = 'company'
      and (target_entity_id is null or target_entity_id = public.current_company_id())
    )
  );

drop policy if exists "tb_notifications_delete" on public.notifications;
create policy "tb_notifications_delete" on public.notifications
  for delete to authenticated
  using (public.current_user_role() = 'admin');

-- 5. STORAGE PRIVADO PARA CVS (solo PDF/DOC/DOCX hasta 10 MB + Signed URLs por RLS)
update storage.buckets
set
  public = false,
  file_size_limit = 10485760,
  allowed_mime_types = array[
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ]
where id = 'cvs';

drop policy if exists "tb_cvs_public_read" on storage.objects;
drop policy if exists "tb_cvs_public_insert" on storage.objects;
drop policy if exists "tb_cvs_public_update" on storage.objects;
drop policy if exists "tb_cvs_public_delete" on storage.objects;

drop policy if exists "tb_cvs_private_read" on storage.objects;
create policy "tb_cvs_private_read" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'cvs'
    and (
      public.current_user_role() = 'admin'
      or (public.current_user_role() = 'student' and (storage.foldername(name))[1] = public.current_student_id())
      or public.company_can_view_student((storage.foldername(name))[1])
    )
  );

drop policy if exists "tb_cvs_private_insert" on storage.objects;
create policy "tb_cvs_private_insert" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'cvs'
    and (
      public.current_user_role() = 'admin'
      or (public.current_user_role() = 'student' and (storage.foldername(name))[1] = public.current_student_id())
    )
  );

drop policy if exists "tb_cvs_private_update" on storage.objects;
create policy "tb_cvs_private_update" on storage.objects
  for update to authenticated
  using (
    bucket_id = 'cvs'
    and (
      public.current_user_role() = 'admin'
      or (public.current_user_role() = 'student' and (storage.foldername(name))[1] = public.current_student_id())
    )
  );

drop policy if exists "tb_cvs_private_delete" on storage.objects;
create policy "tb_cvs_private_delete" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'cvs'
    and (
      public.current_user_role() = 'admin'
      or (public.current_user_role() = 'student' and (storage.foldername(name))[1] = public.current_student_id())
    )
  );

-- 6. LÍMITES DE LONGITUD EN CAMPOS DE TEXTO (previene abuso de almacenamiento)
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'chk_students_lengths') then
    alter table public.students
      add constraint chk_students_lengths check (
        char_length(first_name) <= 100
        and char_length(last_name) <= 100
        and char_length(email) <= 180
        and char_length(cv_summary) <= 3000
      );
  end if;

  if not exists (select 1 from pg_constraint where conname = 'chk_vacancies_lengths') then
    alter table public.vacancies
      add constraint chk_vacancies_lengths check (
        char_length(title) <= 200
        and char_length(description) <= 4000
        and char_length(first_week_tasks) <= 2000
      );
  end if;

  if not exists (select 1 from pg_constraint where conname = 'chk_applications_lengths') then
    alter table public.applications
      add constraint chk_applications_lengths check (
        (company_feedback_text is null or char_length(company_feedback_text) <= 3000)
        and (coordinator_feedback_text is null or char_length(coordinator_feedback_text) <= 3000)
        and (interview_link is null or interview_link ~* '^https?://')
      );
  end if;
end $$;

-- ============================================================================
-- OPCIONAL (PASO FINAL): ASIGNAR ROLES A TUS CUENTAS REALES
-- Después de crear los usuarios en Supabase -> Authentication -> Users,
-- ejecutá estas 3 líneas ajustando los emails que creaste:
--
-- update public.user_profiles set role = 'admin', full_name = 'Lisandro (Coordinación)'
--   where id = (select id from auth.users where email = 'lisandro@test.com');
--
-- update public.user_profiles set role = 'company', company_id = 'comp-olpa', full_name = 'Carolina Bustos · Olpa Group'
--   where id = (select id from auth.users where email = 'talento@olpagroup.com.ar');
--
-- update public.user_profiles set role = 'student', student_id = 'stu-maria', full_name = 'María Rossi'
--   where id = (select id from auth.users where email = 'maria.rossi@studenti.unibo.it');
-- ============================================================================

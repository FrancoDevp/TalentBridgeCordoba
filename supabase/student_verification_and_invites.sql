-- ============================================================================
-- TALENT BRIDGE CÓRDOBA — Verificación de identidad de estudiantes
-- Incluye:
--   1. Columnas account_status / invited_by_code / verification_note / email en user_profiles
--   2. Tabla invite_codes (códigos de invitación opcionales de RRI / Study Córdoba)
--   3. Función segura public.is_account_approved()
--   4. Trigger handle_new_auth_user() actualizado (con consumo atómico de código)
--   5. RPC public.redeem_invite_code(p_code) para cuentas pendientes
--   6. RPC public.admin_set_account_status(p_user_id, p_status, p_note) solo admin
--   7. Endurecimiento RLS: estudiantes pending_approval NO leen vacantes/empresas ni postulan
--
-- Script idempotente: podés pegarlo en Supabase -> SQL Editor y presionar "Run".
-- ============================================================================

-- 1. COLUMNAS ADICIONALES EN user_profiles (default 'approved' para no romper cuentas existentes)
alter table public.user_profiles
  add column if not exists account_status text not null default 'approved'
    check (account_status in ('pending_approval', 'approved', 'rejected'));

alter table public.user_profiles
  add column if not exists invited_by_code text;

alter table public.user_profiles
  add column if not exists verification_note text
    check (verification_note is null or char_length(verification_note) <= 400);

alter table public.user_profiles
  add column if not exists email text;

-- Backfill de email desde auth.users para cuentas ya creadas
update public.user_profiles up
   set email = u.email
  from auth.users u
 where up.id = u.id
   and up.email is null;

-- 2. TABLA DE CÓDIGOS DE INVITACIÓN (RRI / Study Córdoba)
create table if not exists public.invite_codes (
  code text primary key check (char_length(code) between 4 and 40),
  label text not null check (char_length(label) between 2 and 120),
  university_id text references public.universities(id) on delete set null,
  max_uses integer not null default 50 check (max_uses > 0),
  used_count integer not null default 0 check (used_count >= 0),
  expires_at timestamptz,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.invite_codes enable row level security;

drop policy if exists "tb_invite_codes_admin_only" on public.invite_codes;
create policy "tb_invite_codes_admin_only" on public.invite_codes
  for all to authenticated
  using (public.current_user_role() = 'admin')
  with check (public.current_user_role() = 'admin');

-- Códigos iniciales de ejemplo (podés editarlos o pausarlos desde el panel de Coordinación)
insert into public.invite_codes (code, label, university_id, max_uses, active)
values
  ('STUDY-CBA-2026', 'Study Córdoba · Cohorte General 2026', null, 100, true),
  ('UNC-RRI-2026', 'Relaciones Internacionales · UNC', 'u-unc', 50, true)
on conflict (code) do nothing;

-- 3. FUNCIÓN HELPER: ¿La cuenta actual tiene acceso habilitado al portal?
-- admin y company siempre aprobados; student requiere account_status = 'approved'
create or replace function public.is_account_approved()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (
      select (role in ('admin', 'company')) or (account_status = 'approved')
      from public.user_profiles
      where id = auth.uid()
    ),
    false
  );
$$;

-- 4. TRIGGER DE REGISTRO ACTUALIZADO
-- Todo registro público recibe SIEMPRE rol 'student'.
-- Si envía un invite_code válido (activo, no vencido y con cupo), se auto-aprueba;
-- caso contrario (o nómade de Inside Córdoba sin código) queda en 'pending_approval'.
create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_raw_code text;
  v_used_code text := null;
  v_status text := 'pending_approval';
  v_note text := null;
begin
  v_raw_code := upper(trim(coalesce(new.raw_user_meta_data->>'invite_code', '')));

  if v_raw_code <> '' then
    update public.invite_codes
       set used_count = used_count + 1
     where code = v_raw_code
       and active = true
       and (expires_at is null or expires_at > now())
       and used_count < max_uses
     returning code into v_used_code;

    if v_used_code is not null then
      v_status := 'approved';
      v_note := 'Auto-aprobado con código ' || v_used_code;
    end if;
  end if;

  insert into public.user_profiles (
    id, role, full_name, email, account_status, invited_by_code, verification_note
  )
  values (
    new.id,
    'student',
    left(coalesce(new.raw_user_meta_data->>'full_name', ''), 140),
    new.email,
    v_status,
    v_used_code,
    v_note
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_auth_user();

-- 5. RPC PARA CANJEAR UN CÓDIGO DE INVITACIÓN DESDE LA PANTALLA DE VERIFICACIÓN PENDIENTE
create or replace function public.redeem_invite_code(p_code text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_code text;
  v_label text;
begin
  if auth.uid() is null then
    return jsonb_build_object('ok', false, 'error', 'No autenticado.');
  end if;

  if public.current_user_role() <> 'student' then
    return jsonb_build_object('ok', false, 'error', 'Solo disponible para cuentas de estudiante.');
  end if;

  v_code := upper(trim(coalesce(p_code, '')));
  if char_length(v_code) < 4 then
    return jsonb_build_object('ok', false, 'error', 'Ingresá un código válido.');
  end if;

  update public.invite_codes
     set used_count = used_count + 1
   where code = v_code
     and active = true
     and (expires_at is null or expires_at > now())
     and used_count < max_uses
   returning label into v_label;

  if v_label is null then
    return jsonb_build_object('ok', false, 'error', 'Código inválido, vencido o sin cupo disponible.');
  end if;

  update public.user_profiles
     set account_status = 'approved',
         invited_by_code = v_code,
         verification_note = 'Auto-aprobado con código ' || v_code
   where id = auth.uid()
     and role = 'student';

  return jsonb_build_object('ok', true, 'code', v_code, 'label', v_label);
end;
$$;

revoke all on function public.redeem_invite_code(text) from public;
grant execute on function public.redeem_invite_code(text) to authenticated;

-- 6. RPC PARA QUE COORDINACIÓN (ADMIN) APRUEBE O RECHACE CUENTAS PENDIENTES
create or replace function public.admin_set_account_status(
  p_user_id uuid,
  p_status text,
  p_note text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null or public.current_user_role() <> 'admin' then
    raise exception 'Solo Coordinación puede aprobar o rechazar cuentas';
  end if;

  if p_status not in ('pending_approval', 'approved', 'rejected') then
    raise exception 'Estado inválido';
  end if;

  update public.user_profiles
     set account_status = p_status,
         verification_note = left(nullif(trim(coalesce(p_note, '')), ''), 400)
   where id = p_user_id
     and role = 'student';
end;
$$;

revoke all on function public.admin_set_account_status(uuid, text, text) from public;
grant execute on function public.admin_set_account_status(uuid, text, text) to authenticated;

-- 7. ENDURECIMIENTO RLS PARA BLOQUEAR ACCESO A DATOS HASTA SER APROBADO

-- companies: solo cuentas aprobadas (o admin/company)
drop policy if exists "tb_companies_select" on public.companies;
create policy "tb_companies_select" on public.companies
  for select to authenticated
  using (public.is_account_approved());

-- vacancies: estudiantes solo ven vacantes activas SI su cuenta está aprobada
drop policy if exists "tb_vacancies_select" on public.vacancies;
create policy "tb_vacancies_select" on public.vacancies
  for select to authenticated
  using (
    public.current_user_role() = 'admin'
    or (public.current_user_role() = 'company' and company_id = public.current_company_id())
    or (
      public.current_user_role() = 'student'
      and status = 'active'
      and public.is_account_approved()
    )
  );

-- applications: solo estudiantes aprobados pueden postularse
drop policy if exists "tb_applications_insert" on public.applications;
create policy "tb_applications_insert" on public.applications
  for insert to authenticated
  with check (
    public.current_user_role() = 'admin'
    or (
      public.current_user_role() = 'student'
      and student_id = public.current_student_id()
      and status = 'en_validacion'
      and public.is_account_approved()
    )
  );

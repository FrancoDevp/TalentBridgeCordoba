
-- 1. Agregar columnas opcionales para notas de accesibilidad / ajustes razonables
alter table public.students
  add column if not exists accessibility_notes text;

alter table public.vacancies
  add column if not exists accessibility_notes text;

-- 2. Agregar límites de longitud de forma idempotente (máx. 1500 caracteres)
do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'chk_students_accessibility_notes_len'
  ) then
    alter table public.students
      add constraint chk_students_accessibility_notes_len
      check (accessibility_notes is null or char_length(accessibility_notes) <= 1500);
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'chk_vacancies_accessibility_notes_len'
  ) then
    alter table public.vacancies
      add constraint chk_vacancies_accessibility_notes_len
      check (accessibility_notes is null or char_length(accessibility_notes) <= 1500);
  end if;
end $$;

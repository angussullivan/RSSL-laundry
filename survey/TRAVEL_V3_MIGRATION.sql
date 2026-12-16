-- RSSL travel questions — ADDITIVE migration for survey version 3.
-- Do not run this until the owner approves it.
-- Apply only in the 67 Res project SQL editor:
-- https://supabase.com/dashboard/project/yslpaxzfpdzxzhuspmij/sql/new
--
-- Touches only public.rssl_customer_surveys. Existing rows stay valid:
-- both new columns are nullable, and survey versions 1 and 2 remain allowed.

begin;

alter table public.rssl_customer_surveys
  add column if not exists travel_mode text,
  add column if not exists travel_time text;

do $$
declare
  old_version record;
begin
  for old_version in
    select conname
    from pg_constraint
    where conrelid = 'public.rssl_customer_surveys'::regclass
      and contype = 'c'
      and pg_get_constraintdef(oid) ilike '%survey_version%'
  loop
    execute format(
      'alter table public.rssl_customer_surveys drop constraint %I',
      old_version.conname
    );
  end loop;

  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.rssl_customer_surveys'::regclass
      and conname = 'rssl_v3_version_check'
  ) then
    alter table public.rssl_customer_surveys
      add constraint rssl_v3_version_check
      check (survey_version is null or survey_version in (1, 2, 3));
  end if;

  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.rssl_customer_surveys'::regclass
      and conname = 'rssl_v3_travel_mode_check'
  ) then
    alter table public.rssl_customer_surveys
      add constraint rssl_v3_travel_mode_check
      check (travel_mode is null or travel_mode in
        ('walked', 'train', 'bus', 'car', 'taxi', 'bike'));
  end if;

  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.rssl_customer_surveys'::regclass
      and conname = 'rssl_v3_travel_time_check'
  ) then
    alter table public.rssl_customer_surveys
      add constraint rssl_v3_travel_time_check
      check (travel_time is null or travel_time in
        ('under_5', '5_15', '15_30', 'over_30'));
  end if;
end $$;

comment on column public.rssl_customer_surveys.travel_mode is
  'V3: how the customer travelled to the laundry today. English code, not free text.';
comment on column public.rssl_customer_surveys.travel_time is
  'V3: journey duration band for the same visit. English code, not free text.';
comment on column public.rssl_customer_surveys.survey_version is
  '1=original survey, 2=acquisition questions, 3=acquisition plus travel mode and time.';

commit;

-- Read-only check. Expect travel_mode and travel_time, both nullable text.
select column_name, data_type, is_nullable
from information_schema.columns
where table_schema = 'public'
  and table_name = 'rssl_customer_surveys'
  and column_name in ('travel_mode', 'travel_time', 'survey_version')
order by column_name;

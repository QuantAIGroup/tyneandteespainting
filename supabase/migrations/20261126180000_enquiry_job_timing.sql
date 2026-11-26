-- =====================================================================
-- JOB TIMING: when the customer would like the work completed, and how
-- urgently. Run AFTER the earlier migrations (including revision 11).
--
-- Adds four EMPTY columns to enquiries and one rule that keeps them
-- consistent. No rows, prices, payment rules or permissions are changed;
-- enquiries made before this existed keep all four columns empty.
--
-- These are the customer's REQUESTS only: a preferred date is not a
-- booking, and urgency never changes the calculated price – any extra
-- labour charge for an urgent or rush job is agreed with the customer.
--
-- ALL-OR-NOTHING (one DO block) and SAFE TO RE-RUN.
-- =====================================================================

do $migration$
declare
  k text;
begin
  alter table public.enquiries add column if not exists completion_preference text;     -- 'flexible' or 'by_date'
  alter table public.enquiries add column if not exists preferred_completion_date date;  -- only when 'by_date'
  alter table public.enquiries add column if not exists urgency text;                    -- 'standard', 'urgent' or 'rush'
  alter table public.enquiries add column if not exists urgency_notes text;              -- optional, urgent/rush only

  -- Either nothing was asked (older enquiries), or a complete, consistent answer.
  -- Written so it can never evaluate to NULL (a NULL check result would count as a pass).
  alter table public.enquiries drop constraint if exists enquiries_job_timing_valid;
  alter table public.enquiries add constraint enquiries_job_timing_valid check (
    (completion_preference is null and preferred_completion_date is null and urgency is null and urgency_notes is null)
    or (
      completion_preference is not null and urgency is not null
      and ((completion_preference = 'flexible' and preferred_completion_date is null)
           or (completion_preference = 'by_date' and preferred_completion_date is not null))
      and urgency in ('standard', 'urgent', 'rush')
      and (urgency_notes is null or (urgency <> 'standard' and length(urgency_notes) between 1 and 500))
    )
  );

  comment on column public.enquiries.completion_preference is 'Customer request: flexible, or completed by a certain date. Not a booking.';
  comment on column public.enquiries.preferred_completion_date is 'Customer''s requested completion date (only when completion_preference = by_date). Not guaranteed.';
  comment on column public.enquiries.urgency is 'Customer''s requested urgency: standard, urgent or rush. Never changes the calculated price.';
  comment on column public.enquiries.urgency_notes is 'Optional reason given for an urgent or rush request.';

  -- Verify: the four columns exist with the right types, and the rule is in force
  select string_agg(e, ', ') into k
  from unnest(array['completion_preference:text', 'preferred_completion_date:date', 'urgency:text', 'urgency_notes:text']) e
  where not exists (select 1 from information_schema.columns c
                    where c.table_schema = 'public' and c.table_name = 'enquiries'
                      and c.column_name = split_part(e, ':', 1) and c.udt_name = split_part(e, ':', 2));
  if k is not null then
    raise exception 'Stopped: enquiries columns missing or with the wrong type: %. Nothing was changed.', k;
  end if;
  if not exists (select 1 from pg_constraint where conrelid = 'public.enquiries'::regclass and conname = 'enquiries_job_timing_valid' and convalidated) then
    raise exception 'Stopped: the job timing rule is not in force. Nothing was changed.';
  end if;
end
$migration$;

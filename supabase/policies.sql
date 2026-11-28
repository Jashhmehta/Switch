-- Row Level Security. Run immediately after schema.sql and BEFORE any data is
-- inserted. The anon key ships in the browser bundle, so a table without a
-- policy is world readable.
alter table profile       enable row level security;
alter table jobs          enable row level security;
alter table resumes       enable row level security;
alter table applications  enable row level security;
alter table jd_keywords   enable row level security;
alter table naukri_weekly enable row level security;
alter table events        enable row level security;

do $$
declare t text;
begin
  foreach t in array array['profile','jobs','resumes','applications',
                           'jd_keywords','naukri_weekly','events']
  loop
    execute format(
      'create policy %I_owner_all on %I for all
         using (owner_id = auth.uid())
         with check (owner_id = auth.uid())', t, t);
  end loop;
end $$;

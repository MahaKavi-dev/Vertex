-- ============================================
-- Profile Insert RLS Policy & Existing User Backfill
-- ============================================

-- Allow authenticated users to insert their own profile if missing
create policy "Users can insert their own profile"
on public.profiles
for insert
to authenticated
with check (auth.uid() = id);

-- Backfill existing auth.users who do not have a profile row
insert into public.profiles (id, display_name)
select id, coalesce(raw_user_meta_data->>'display_name', email, 'Student Researcher')
from auth.users
on conflict (id) do nothing;

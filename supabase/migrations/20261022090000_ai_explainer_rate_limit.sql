create table if not exists public.ai_explainer_rate_limits (
  user_id uuid primary key references auth.users(id) on delete cascade,
  window_started_at timestamptz not null default now(),
  request_count integer not null default 0 check (request_count >= 0)
);

alter table public.ai_explainer_rate_limits enable row level security;

create or replace function public.consume_ai_explainer_rate_limit(p_user_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_count integer;
begin
  if auth.uid() is null or auth.uid() <> p_user_id then
    return false;
  end if;
  insert into public.ai_explainer_rate_limits(user_id) values (p_user_id)
  on conflict (user_id) do update set
    window_started_at = case
      when public.ai_explainer_rate_limits.window_started_at < now() - interval '1 minute' then now()
      else public.ai_explainer_rate_limits.window_started_at end,
    request_count = case
      when public.ai_explainer_rate_limits.window_started_at < now() - interval '1 minute' then 1
      else public.ai_explainer_rate_limits.request_count + 1 end
  returning request_count into current_count;
  return current_count <= 10;
end;
$$;

revoke all on function public.consume_ai_explainer_rate_limit(uuid) from public, anon;
grant execute on function public.consume_ai_explainer_rate_limit(uuid) to authenticated;

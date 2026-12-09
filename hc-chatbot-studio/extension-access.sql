begin;
create table public.hc_extension_requests (
 user_id uuid not null references auth.users(id) on delete cascade,
 extension_id text not null check(extension_id='maps-lead-finder'),
 display_name text not null check(char_length(trim(display_name)) between 1 and 100),
 status text not null default 'pending' check(status in ('pending','approved','rejected','revoked')),
 created_at timestamptz not null default now(),
 primary key(user_id,extension_id)
);
alter table public.hc_extension_requests enable row level security;
revoke all on public.hc_extension_requests from public,anon,authenticated;
grant select on public.hc_extension_requests to authenticated;
grant insert(user_id,extension_id,display_name) on public.hc_extension_requests to authenticated;
grant update(status) on public.hc_extension_requests to authenticated;
grant all on public.hc_extension_requests to service_role;
create policy hc_ext_read on public.hc_extension_requests for select to authenticated using((select auth.uid())=user_id or (select auth.jwt()->'app_metadata'->>'hc_role')='admin');
create policy hc_ext_request on public.hc_extension_requests for insert to authenticated with check((select auth.uid())=user_id and status='pending' and (select auth.jwt()->>'is_anonymous') is distinct from 'true');
create policy hc_ext_review on public.hc_extension_requests for update to authenticated using((select auth.jwt()->'app_metadata'->>'hc_role')='admin') with check((select auth.jwt()->'app_metadata'->>'hc_role')='admin');
commit;
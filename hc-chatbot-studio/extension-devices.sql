begin;
alter table public.hc_extension_requests add column expires_at timestamptz;
grant update(expires_at) on public.hc_extension_requests to authenticated;
create table public.hc_extension_devices (
 device_hash text primary key check(device_hash ~ '^[a-f0-9]{64}$'),
 user_id uuid not null references auth.users(id) on delete cascade,
 created_at timestamptz not null default now(),
 expires_at timestamptz not null default (now()+interval '7 days')
);
alter table public.hc_extension_devices enable row level security;
revoke all on public.hc_extension_devices from public,anon,authenticated;
grant select,insert,delete on public.hc_extension_devices to service_role;
create index hc_devices_uid_idx on public.hc_extension_devices(user_id);
commit;
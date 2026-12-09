-- Apply ONLY to a dedicated HC Chatbot Studio Supabase project.
begin;
create table public.hc_knowledge (
 id uuid primary key default gen_random_uuid(),
 title text not null check (char_length(title) between 1 and 150),
 answer text not null check (char_length(answer) between 1 and 4000),
 keywords text[] not null default '{}',
 language text not null default 'en' check(language in ('en','ur','roman-ur')),
 published boolean not null default false,
 created_at timestamptz not null default now()
);
create table public.hc_leads (
 id uuid primary key default gen_random_uuid(),
 name text not null check(char_length(name) between 1 and 100),
 contact text not null check(char_length(contact) between 3 and 200),
 service text not null check(char_length(service) between 1 and 150),
 brief text not null check(char_length(brief) between 1 and 2000),
 budget text check(char_length(budget)<=150),
 consent boolean not null check(consent),
 status text not null default 'new' check(status in ('new','contacted','qualified','closed')),
 created_at timestamptz not null default now()
);
alter table public.hc_knowledge enable row level security;
alter table public.hc_leads enable row level security;
revoke all on public.hc_knowledge,public.hc_leads from public,anon,authenticated;
grant select on public.hc_knowledge to anon,authenticated;
grant insert,update,delete on public.hc_knowledge to authenticated;
grant select,update,delete on public.hc_leads to authenticated;
grant select,insert,update,delete on public.hc_leads,public.hc_knowledge to service_role;
create policy hc_public_knowledge on public.hc_knowledge for select to anon,authenticated using(published);
create policy hc_admin_knowledge on public.hc_knowledge for all to authenticated using((select auth.jwt()->'app_metadata'->>'hc_role')='admin') with check((select auth.jwt()->'app_metadata'->>'hc_role')='admin');
create policy hc_staff_leads_read on public.hc_leads for select to authenticated using((select auth.jwt()->'app_metadata'->>'hc_role') = 'admin');
create policy hc_admin_leads_update on public.hc_leads for update to authenticated using((select auth.jwt()->'app_metadata'->>'hc_role')='admin') with check((select auth.jwt()->'app_metadata'->>'hc_role')='admin');
create policy hc_admin_leads_delete on public.hc_leads for delete to authenticated using((select auth.jwt()->'app_metadata'->>'hc_role')='admin');
create index hc_leads_created_idx on public.hc_leads(created_at desc);
create index hc_leads_status_idx on public.hc_leads(status);
insert into public.hc_knowledge(title,answer,keywords,published) values
('Website development','We create responsive business websites, portfolios, WordPress and custom HTML websites.',array['website','wordpress','portfolio','elementor'],true),
('Project pricing','Pricing depends on scope. Contact our team for a tailored quote.',array['price','cost','budget','quote'],true),
('Video editing','We offer video editing, motion graphics and promotional videos.',array['video','motion','reels'],true),
('Contact','Use the website contact page or WhatsApp to reach the team.',array['contact','whatsapp','team'],true);
-- Jarvis sees only an isolated summary without customer contact details.
create table public.hc_lead_summary (
 id uuid primary key references public.hc_leads(id) on delete cascade,
 service text not null, status text not null, created_at timestamptz not null
);
alter table public.hc_lead_summary enable row level security;
revoke all on public.hc_lead_summary from public,anon,authenticated;
grant select,insert,update,delete on public.hc_lead_summary to authenticated,service_role;
create policy hc_summary_read on public.hc_lead_summary for select to authenticated using((select auth.jwt()->'app_metadata'->>'hc_role') in ('admin','jarvis_reader'));
create policy hc_summary_admin on public.hc_lead_summary for all to authenticated using((select auth.jwt()->'app_metadata'->>'hc_role')='admin') with check((select auth.jwt()->'app_metadata'->>'hc_role')='admin');
create function public.hc_sync_lead_summary() returns trigger language plpgsql security invoker set search_path='' as $hc_sync$
begin
 insert into public.hc_lead_summary(id,service,status,created_at)
 values(new.id,new.service,new.status,new.created_at)
 on conflict(id) do update set service=excluded.service,status=excluded.status,created_at=excluded.created_at;
 return new;
end; $hc_sync$;
revoke execute on function public.hc_sync_lead_summary() from public,anon,authenticated;
grant execute on function public.hc_sync_lead_summary() to service_role,authenticated;
create trigger hc_summary_sync after insert or update on public.hc_leads for each row execute function public.hc_sync_lead_summary();
create index hc_summary_created_idx on public.hc_lead_summary(created_at desc);
commit;

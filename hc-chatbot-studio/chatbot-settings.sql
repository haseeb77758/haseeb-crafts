begin;
create table public.hc_chatbot_settings (
 id integer primary key check(id=1),
 enabled boolean not null default true,
 welcome_message text not null check(char_length(trim(welcome_message)) between 1 and 500),
 quick_replies text[] not null check(cardinality(quick_replies) between 1 and 6 and char_length(array_to_string(quick_replies,','))<=300)
);
insert into public.hc_chatbot_settings values(1,true,'Assalamualaikum! Welcome to Haseeb Crafts. How can we help you today?',array['Website Development','Video Editing','Project Pricing','AI Chatbots','Contact Team']);
alter table public.hc_chatbot_settings enable row level security;
revoke all on public.hc_chatbot_settings from public,anon,authenticated;
grant select on public.hc_chatbot_settings to anon,authenticated;
grant update(enabled,welcome_message,quick_replies) on public.hc_chatbot_settings to authenticated;
create policy hc_chatbot_public_settings on public.hc_chatbot_settings for select to anon,authenticated using(true);
create policy hc_chatbot_admin_settings on public.hc_chatbot_settings for update to authenticated using((select auth.jwt()->'app_metadata'->>'hc_role')='admin') with check((select auth.jwt()->'app_metadata'->>'hc_role')='admin');
commit;
begin;
create or replace function public.hc_submit_lead(p_name text,p_contact text,p_service text,p_brief text,p_budget text,p_consent boolean)
returns boolean language plpgsql security invoker set search_path='' as $hc_limit$
begin
 if p_consent is distinct from true or p_service is null or p_service not in ('Website Development','Video Editing','Graphic Design','AI Chatbots','Other') then return false; end if;
 perform pg_catalog.pg_advisory_xact_lock(731928, 1);
 if (select count(*) from public.hc_leads where created_at >= now()-interval '1 minute') >= 15 then return false; end if;
 if (select count(*) from public.hc_leads where created_at >= now()-interval '1 hour' and lower(contact)=lower(p_contact)) >= 3 then return false; end if;
 insert into public.hc_leads(name,contact,service,brief,budget,consent) values(p_name,p_contact,p_service,p_brief,p_budget,p_consent);
 return true;
end;
$hc_limit$;
revoke all on function public.hc_submit_lead(text,text,text,text,text,boolean) from public,anon,authenticated;
grant execute on function public.hc_submit_lead(text,text,text,text,text,boolean) to service_role;
commit;
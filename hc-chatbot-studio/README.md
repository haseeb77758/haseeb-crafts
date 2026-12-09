# HC Chatbot Studio — staging release

Dedicated project: https://supabase.com/dashboard/project/tpcichuuhrefawkjroyk
Production website remains unchanged. No paid generative AI API.

## Provisioned
- Initial schema and rate-limit migration are applied to the dedicated database.
- Public published knowledge is readable; leads are private; Jarvis sees only lead summaries.
- hc-lead-intake Edge Function is deployed, but intake fails closed until CAPTCHA configuration is provided.
- Admin and lead page source is in this branch. No public sign-up UI.

## Owner activation
1. In the dedicated project's Authentication > Users, add or invite the confirmed HC administrator. Set a unique password privately; never put it in GitHub or chat.
2. Once the owner has confirmed the identity, authorize the exact user UUID via a trusted SQL editor:
   ```sql
   update auth.users
   set raw_app_meta_data = coalesce(raw_app_meta_data,'{}'::jsonb) || '{"hc_role":"admin"}'::jsonb
   where id = '<CONFIRMED_ADMIN_UUID>'::uuid;
   ```
   The placeholder must be replaced with the actual verified UUID. Existing sessions must sign in again.
3. For Jarvis, create a separate identity and assign hc_role = jarvis_reader via the same trusted process. Never share an admin session with Jarvis. The adapter accepts a short-lived access token from its trusted session manager; secure refresh-token storage and host integration remain required.
4. Create a Cloudflare Turnstile widget for haseebcrafts.com and www.haseebcrafts.com. Store its secret ONLY in Supabase Edge Function secrets as HC_TURNSTILE_SECRET. Configure the public site key in config.js and enable leadIntakeEnabled only after testing.
5. Set a customer data retention/deletion policy, review the privacy notice, then test real browser submissions, dashboard authentication and permissions before merging.
6. The public website can use the local FAQ fallback if database requests fail. No visitor chat transcripts are stored. No service-role key belongs in browser or repo.

## Tests completed
- Database role simulation: admin vs normal authenticated vs Jarvis reader.
- Three contact submissions accepted, fourth rejected within one hour; synthetic transaction rolled back.
- Lead summary synchronization verified.
- JavaScript syntax and mocked DOM checks for chatbot; endpoint mock checks for origin, method and missing configuration.
- Actual signed JWTs, real network endpoint, browser and Jarvis desktop remain unverified. Do not claim production readiness.

# HC Chatbot Studio — backend staging

Status: source only; not deployed. No existing client project was modified.

1. Provision an independent Supabase project when a free slot or an approved paid plan is available.
2. Apply schema.sql to that project, review grants, and test anonymous, regular authenticated, admin and jarvis_reader roles.
3. Create admin and separate Jarvis reader identities via trusted Auth administration. Set hc_role in app_metadata (never user_metadata). Revoke access when no longer required.
4. Configure a server-side lead intake endpoint with validation, explicit consent, CAPTCHA and rate limits before allowing customer submissions. Anonymous users have NO direct lead table privileges. Do not log chat text by default. Set retention and deletion policy before enabling lead intake.
5. Use a publishable key in the website; never a service-role key. The Jarvis adapter requires an authenticated access token supplied by the trusted Jarvis session manager; token refresh and secure storage must be integrated on the Jarvis host.
6. Public knowledge read is published-only; private leads are not available to anonymous or regular users. Jarvis adapter defaults to metadata only, with no write operations. The reader role has database-level read access to all lead columns; for production, replace this with a separate restricted view or RPC if column-level privacy is required.
7. Test RLS, rate limiting, dashboard and real browser before merging the staging branch. This is not a live connection. No paid AI API required.

Jarvis integration sample:
    recent_leads(access_token, days=1)
    published_knowledge(access_token)
The recent-leads result is capped and must not be described as an exact total. Do not send customer data to an external model without authorization.

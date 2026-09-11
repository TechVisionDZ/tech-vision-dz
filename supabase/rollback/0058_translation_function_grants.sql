-- Rollback 0058_translation_function_grants.sql
alter function public.mark_translations_outdated() security invoker;
alter function public.queue_translations_on_publish() security invoker;

revoke select on public.roles from service_role;
revoke select on public.user_roles from service_role;
revoke select on public.languages from service_role;
revoke select, insert, update, delete on public.translation_jobs from service_role;
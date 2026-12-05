grant select, insert, update on table public.contact_messages to service_role;
revoke insert on table public.contact_messages from public, anon, authenticated;
drop policy if exists "Anyone can submit contact messages" on public.contact_messages;

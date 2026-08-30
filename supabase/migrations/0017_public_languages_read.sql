-- Allow public clients to read active languages only.
create policy "languages_select_public_active"
on public.languages
for select
to anon, authenticated
using (is_active = true);

-- GramaSP: só quem fez login acessa as vistorias.
-- Rode no painel do Supabase: SQL Editor > New query > cole tudo > Run.
-- Pode rodar mais de uma vez sem problema.

-- 1) Liga a proteção por linha (RLS) na tabela de vistorias.
--    Sem nenhuma regra, ninguém acessa; as regras abaixo liberam só quem está logado.
alter table public.vistorias enable row level security;

-- 2) Remove regras antigas com estes nomes (caso já tenha rodado antes).
drop policy if exists "logados leem vistorias"    on public.vistorias;
drop policy if exists "logados criam vistorias"   on public.vistorias;
drop policy if exists "logados editam vistorias"  on public.vistorias;
drop policy if exists "logados apagam vistorias"  on public.vistorias;

-- 3) Regras novas: só usuários logados (role "authenticated").
create policy "logados leem vistorias"   on public.vistorias for select to authenticated using (true);
create policy "logados criam vistorias"  on public.vistorias for insert to authenticated with check (true);
create policy "logados editam vistorias" on public.vistorias for update to authenticated using (true) with check (true);
create policy "logados apagam vistorias" on public.vistorias for delete to authenticated using (true);

-- 4) Fotos: só quem está logado pode enviar ou apagar fotos.
--    (As fotos continuam abertas para visualização, como o app usa hoje.)
drop policy if exists "logados enviam fotos" on storage.objects;
drop policy if exists "logados apagam fotos" on storage.objects;
create policy "logados enviam fotos" on storage.objects for insert to authenticated with check (bucket_id = 'fotos-gramas');
create policy "logados apagam fotos" on storage.objects for delete to authenticated using (bucket_id = 'fotos-gramas');

-- 5) Confira se sobrou alguma regra antiga liberando acesso sem login.
--    Se aparecer alguma linha com roles = {anon} ou {public} na tabela vistorias, apague essa regra
--    (Authentication > Policies, ou: drop policy "nome da regra" on public.vistorias;).
select policyname, roles, cmd from pg_policies where schemaname = 'public' and tablename = 'vistorias';

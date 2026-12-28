-- GramaSP: guarda a espécie da grama de cada área.
-- Como usar: Supabase > SQL Editor > New query > cole tudo > Run.
-- É seguro rodar mais de uma vez e não apaga nada.

alter table public.vistorias add column if not exists especie text;

-- Confere: deve aparecer uma linha "especie | text"
select column_name, data_type
from information_schema.columns
where table_schema = 'public' and table_name = 'vistorias' and column_name = 'especie';

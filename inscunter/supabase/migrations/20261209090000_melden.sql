-- inscunter: Melden.
--   Wer etwas Schlimmes sieht (ein Profil, einen Einblick, einen Zuruf, ein Treffen), meldet es mit einem Grund.
--   Die Meldung sieht nur, wer sie geschickt hat, und das Team (admins). Die gemeldete Person erfährt nichts.
--   Pro Person und Sache gibt es eine Meldung; ein zweites Tippen ändert nur den Grund.

create table public.meldungen (
  von uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  art text not null check (art in ('profil', 'einblick', 'zuruf', 'treffen', 'spur')),
  sache text not null check (char_length(sache) between 1 and 80),
  wen uuid references public.profiles (id) on delete set null,
  grund text not null check (grund in ('belaestigung', 'gefahr', 'zu_jung', 'falsch', 'anderes')),
  at timestamptz not null default now(),
  erledigt boolean not null default false,
  primary key (von, art, sache)
);
create index meldungen_offen_idx on public.meldungen (at) where not erledigt;

revoke all on public.meldungen from anon, authenticated;
grant select, insert, update on public.meldungen to authenticated;
alter table public.meldungen enable row level security;

create policy "eigene Meldungen und das Team" on public.meldungen for select to authenticated using (von = auth.uid() or public.is_admin());
create policy "melden" on public.meldungen for insert to authenticated with check (von = auth.uid() and not erledigt);
create policy "Grund ändern oder erledigen" on public.meldungen for update to authenticated
  using (von = auth.uid() or public.is_admin())
  with check ((von = auth.uid() and not erledigt) or public.is_admin());

-- Niemand meldet in Massen: höchstens 30 Meldungen pro Stunde und Konto.
create or replace function public.meldungen_pruefen() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from public.meldungen m where m.von = new.von and m.at > now() - interval '1 hour') >= 30 then
    raise exception 'zu_viele' using errcode = 'P0001';
  end if;
  return new;
end $$;
create trigger meldungen_pruefen before insert on public.meldungen for each row execute function public.meldungen_pruefen();

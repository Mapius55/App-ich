-- Mehr Lieder: freie Musik (Creative Commons, über Openverse) und Links zu Spotify oder SoundCloud.
-- Gespielt wird nur Ton von wenigen bekannten Quellen. Ein Link wird nie gespielt, nur gezeigt.
create or replace function public.lied_ok(s jsonb) returns boolean
language sql immutable as $$
  select s is null or (
    jsonb_typeof(s) = 'object'
    and not (s ? 'blob')
    and char_length(coalesce(s->>'title', '')) <= 40
    and octet_length(s::text) <= 700
    and (
      -- eines der sechs Lieder der App
      ((s ? 'id') and (s->>'id') ~ '^l[0-9]{2}$' and not (s ? 'path') and not (s ? 'url') and not (s ? 'link'))
      -- eine eigene Tondatei im Speicher
      or ((s ? 'path') and (s->>'path') ~ '^[A-Za-z0-9-]{1,40}/[A-Za-z0-9._-]{1,80}$' and not (s ? 'id') and not (s ? 'url') and not (s ? 'link'))
      -- freie Musik: Datei, Urheber, Lizenz, Quelle
      or ((s ? 'url')
          and (s->>'url') ~ '^https://(prod-1\.storage\.jamendo\.com|ccmixter\.org|upload\.wikimedia\.org|cdn\.freesound\.org)/[^\s"''<>]{1,200}$'
          and coalesce(s->>'lizenz', '') ~ '^(cc0|pdm|by|by-sa)( [0-9.]{1,4})?$'
          and char_length(coalesce(s->>'von', '')) <= 40
          and (not (s ? 'quelle') or (s->>'quelle') ~ '^https://(www\.jamendo\.com|jamendo\.com|ccmixter\.org|commons\.wikimedia\.org|freesound\.org)/[^\s"''<>]{1,200}$')
          and not (s ? 'id') and not (s ? 'path') and not (s ? 'link'))
      -- ein Link zu Spotify oder SoundCloud
      or ((s ? 'link')
          and (
            ((s->>'dienst') = 'spotify' and (s->>'link') ~ '^https://open\.spotify\.com/(track|album|playlist)/[A-Za-z0-9]{10,40}$')
            or ((s->>'dienst') = 'soundcloud' and (s->>'link') ~ '^https://soundcloud\.com/[A-Za-z0-9_-]{1,60}/[A-Za-z0-9_-]{1,120}(/[A-Za-z0-9_-]{1,120})?$')
          )
          and not (s ? 'id') and not (s ? 'path') and not (s ? 'url'))
    )
  )
$$;

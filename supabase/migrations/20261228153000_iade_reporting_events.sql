-- Préparation du suivi pédagogique IADE. Aucune donnée historique n'est inventée.
-- L'alimentation et la lecture passeront par des services serveur authentifiés.
create table if not exists public.iade_reporting_events (
  id uuid primary key,
  student_id uuid not null references auth.users(id) on delete cascade,
  occurred_at timestamptz not null,
  received_at timestamptz not null default now(),
  event_kind text not null check (event_kind in ('activity', 'question_view', 'question_correction')),
  activity_source text not null check (activity_source in ('app', 'daily', 'quiz', 'domain')),
  question_type text check (question_type in ('qcm', 'qroc', 'unknown')),
  question_id text check (question_id is null or char_length(question_id) between 1 and 255),
  domain_id text check (domain_id is null or char_length(domain_id) between 1 and 255),
  score_ratio numeric check (score_ratio is null or score_ratio between 0 and 1),
  check ((event_kind = 'activity' and question_type is null and score_ratio is null)
      or (event_kind <> 'activity' and question_type is not null)),
  check (score_ratio is null or (event_kind = 'question_correction' and question_type = 'qcm'))
);

create index if not exists iade_reporting_events_student_time_idx
  on public.iade_reporting_events (student_id, occurred_at);

alter table public.iade_reporting_events enable row level security;
revoke all on table public.iade_reporting_events from public, anon, authenticated;
grant select, insert on table public.iade_reporting_events to service_role;

comment on table public.iade_reporting_events is
  'Événements pédagogiques IADE minimisés. Pas de texte de question ni de réponse. Alimenté uniquement par un service authentifié.';
comment on column public.iade_reporting_events.occurred_at is
  'Instant déclaré de l’action ; toute ingestion doit valider cet instant et conserver received_at.';

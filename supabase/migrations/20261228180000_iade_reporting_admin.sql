-- Agrégats de reporting IADE : uniquement derrière une Edge Function qui vérifie l'admin.
-- Aucun accès direct par anon/authenticated ; pas de texte de question ni de réponse.
create or replace function public.iade_reporting_students()
returns jsonb language sql stable security invoker set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'email', p.email, 'name', s.nom)
         order by coalesce(nullif(s.nom,''),p.email), p.id), '[]'::jsonb)
  from public.profiles p
  left join lateral (
    select st.nom from public.students st where lower(st.email)=lower(p.email)
    order by st.email limit 1
  ) s on true
  where p.user_type='infirmier' and p.subscription_status='active';
$$;

create or replace function public.iade_reporting_month(p_student_id uuid, p_month date)
returns jsonb language plpgsql stable security invoker set search_path = '' as $$
declare result jsonb;
begin
  if p_student_id is null or p_month is null or p_month <> date_trunc('month', p_month::timestamp)::date
     or p_month < '2020-01-01'::date or p_month > date_trunc('month', now() at time zone 'Europe/Paris')::date then
    raise exception 'INVALID_REPORT_PARAMETERS' using errcode='22023';
  end if;
  if not exists (select 1 from public.profiles p where p.id=p_student_id and p.user_type='infirmier' and p.subscription_status='active') then
    raise exception 'STUDENT_NOT_ELIGIBLE' using errcode='22023';
  end if;
  with months as (
    select g::date as month from generate_series((p_month - interval '11 months')::timestamp, p_month::timestamp, interval '1 month') g
  ), events as (
    select e.*, date_trunc('month', e.occurred_at at time zone 'Europe/Paris')::date as month,
      (e.occurred_at at time zone 'Europe/Paris')::date as day
    from public.iade_reporting_events e
    where e.student_id=p_student_id
      and e.occurred_at >= ((p_month - interval '11 months')::timestamp at time zone 'Europe/Paris')
      and e.occurred_at < ((p_month + interval '1 month')::timestamp at time zone 'Europe/Paris')
  ), agg as (
    select e.month, count(*) as events,
      count(distinct e.day) as days,
      count(*) filter (where e.event_kind='question_view' and e.question_type='qcm') as qcm_views,
      count(*) filter (where e.event_kind='question_view' and e.question_type='qroc') as qroc_views,
      count(*) filter (where e.event_kind='question_view' and e.question_type='unknown') as unknown_views,
      count(*) filter (where e.event_kind='question_correction' and e.question_type='qcm' and e.score_ratio is not null) as qcm_scored,
      round((avg(e.score_ratio) filter (where e.event_kind='question_correction' and e.question_type='qcm' and e.score_ratio is not null))*100,1) as qcm_average,
      count(*) filter (where e.event_kind='question_view' and e.activity_source='daily') as daily_views,
      count(*) filter (where e.event_kind='question_view' and e.activity_source='quiz') as quiz_views,
      count(*) filter (where e.event_kind='question_view' and e.activity_source='domain') as domain_views
    from events e group by e.month
  ), domain_agg as (
    select e.domain_id, count(*) as views
    from events e where e.month=p_month and e.activity_source='domain' and e.event_kind='question_view'
    group by e.domain_id
  ), domain_json as (
    select coalesce(jsonb_agg(jsonb_build_object('id',d.domain_id,'label',coalesce(v.domain_label,d.domain_id),'views',d.views)
       order by d.views desc,d.domain_id), '[]'::jsonb) as data
    from domain_agg d left join lateral (
      select x.domain_label from public.v_iade_domains x where x.batch_id=d.domain_id order by x.domain_label limit 1
    ) v on true
  ), video_counts as (
    select count(distinct v.notion_id) as total,
      count(distinct v.notion_id) filter (where exists (select 1 from public.watch_history h where h.user_id=p_student_id and h.video_notion_id=v.notion_id)) as watched
    from public.videos_cache v where v.category='iade'
  )
  select jsonb_build_object(
    'student', jsonb_build_object('id', p.id, 'email',p.email,'name',s.nom),
    'month', p_month::text,
    'generated_at', now(),
    'series', (select jsonb_agg(jsonb_build_object('month',m.month::text,'events',a.events,'days',a.days,
      'qcm_views',a.qcm_views,'qroc_views',a.qroc_views,'unknown_views',a.unknown_views,'qcm_scored',a.qcm_scored,
      'qcm_average',a.qcm_average,'daily_views',a.daily_views,'quiz_views',a.quiz_views,'domain_views',a.domain_views)
      order by m.month) from months m left join agg a on a.month=m.month),
    'domains',(select data from domain_json),
    'videos', (select jsonb_build_object('watched', watched,'total',total) from video_counts)
  ) into result
  from public.profiles p
  left join lateral (select st.nom from public.students st where lower(st.email)=lower(p.email) order by st.email limit 1) s on true
  where p.id=p_student_id;
  return result;
end;
$$;
revoke all on function public.iade_reporting_students() from public, anon, authenticated;
revoke all on function public.iade_reporting_month(uuid,date) from public, anon, authenticated;
grant execute on function public.iade_reporting_students() to service_role;
grant execute on function public.iade_reporting_month(uuid,date) to service_role;

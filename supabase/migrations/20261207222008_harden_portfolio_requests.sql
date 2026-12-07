-- Recorded under this version by the hosted Supabase migration runner.
begin;

create schema if not exists app_private;
grant usage on schema app_private to service_role;

create table app_private.portfolio_otp_challenges (
  id uuid primary key,
  code_digest text not null,
  attempts integer not null default 0,
  expires_at timestamptz not null default (now() + interval '10 minutes')
);

create index portfolio_otp_expiry on app_private.portfolio_otp_challenges (expires_at);

create table app_private.portfolio_rate_limits (
  bucket_key text primary key,
  hits integer not null,
  expires_at timestamptz not null
);

create index portfolio_rate_limit_expiry on app_private.portfolio_rate_limits (expires_at);

alter table app_private.portfolio_otp_challenges enable row level security;
alter table app_private.portfolio_rate_limits enable row level security;
revoke all on app_private.portfolio_otp_challenges, app_private.portfolio_rate_limits from public, anon, authenticated;
grant select, insert, update, delete on app_private.portfolio_otp_challenges, app_private.portfolio_rate_limits to service_role;

create function public.create_portfolio_otp(p_id uuid, p_digest text)
returns void language sql security invoker set search_path = '' as $$
  delete from app_private.portfolio_otp_challenges where expires_at <= now();
  insert into app_private.portfolio_otp_challenges (id, code_digest) values (p_id, p_digest);
$$;

create function public.consume_portfolio_otp(p_id uuid, p_digest text)
returns boolean language plpgsql security invoker set search_path = '' as $$
declare
  challenge app_private.portfolio_otp_challenges%rowtype;
begin
  select * into challenge from app_private.portfolio_otp_challenges
  where id = p_id and expires_at > now() and attempts < 5 for update;

  if not found then return false; end if;
  if challenge.code_digest = p_digest then
    delete from app_private.portfolio_otp_challenges where id = p_id;
    return true;
  end if;

  update app_private.portfolio_otp_challenges set attempts = attempts + 1 where id = p_id;
  return false;
end;
$$;

create function public.allow_portfolio_request(p_key text, p_limit integer, p_window_seconds integer)
returns boolean language plpgsql security invoker set search_path = '' as $$
declare
  allowed boolean;
begin
  insert into app_private.portfolio_rate_limits as bucket (bucket_key, hits, expires_at)
  values (p_key, 1, now() + make_interval(secs => p_window_seconds))
  on conflict (bucket_key) do update
    set hits = case when bucket.expires_at <= now() then 1 else bucket.hits + 1 end,
        expires_at = case when bucket.expires_at <= now() then excluded.expires_at else bucket.expires_at end
    where bucket.expires_at <= now() or bucket.hits < p_limit
  returning true into allowed;

  return coalesce(allowed, false);
end;
$$;

create function public.purge_portfolio_rate_limits()
returns void language sql security invoker set search_path = '' as $$
  delete from app_private.portfolio_rate_limits where expires_at <= now();
$$;

revoke execute on function public.create_portfolio_otp(uuid, text), public.consume_portfolio_otp(uuid, text),
  public.allow_portfolio_request(text, integer, integer), public.purge_portfolio_rate_limits() from public, anon, authenticated;
grant execute on function public.create_portfolio_otp(uuid, text), public.consume_portfolio_otp(uuid, text),
  public.allow_portfolio_request(text, integer, integer), public.purge_portfolio_rate_limits() to service_role;

notify pgrst, 'reload schema';

commit;

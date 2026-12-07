-- Cooldown for emails that the account-email Edge Function sends about an existing account
-- ("Someone tried to sign up with your email", later also the forgot-username email).
-- One email per address and kind per hour, so the function cannot be used to spam a person or to
-- use up the daily sending limit of the mail provider.
--
-- The table keeps only a SHA-256 hash of the lowercase address, never the address itself.
-- Nobody reads or writes the table directly: RLS is on, there are no policies and no grants.
-- The only way in is public.claim_account_email, which only service_role (the Edge Function) may run.

create table public.account_email_sends (
  email_hash text not null,
  kind text not null,
  sent_at timestamptz not null default now(),
  primary key (email_hash, kind),
  constraint account_email_sends_hash_format check (email_hash ~ '^[0-9a-f]{64}$'),
  constraint account_email_sends_kind_allowed check (kind in ('signup_existing', 'forgot_username'))
);

alter table public.account_email_sends enable row level security;

-- Default privileges may have given the Data API roles access to the new table: remove it all.
revoke all on table public.account_email_sends from public, anon, authenticated, service_role;

-- Tries to take the right to send one email. Returns true if the caller may send now (and records
-- the time), false if an email of this kind went to this address less than an hour ago.
-- The insert-or-update is one statement, so two calls at the same moment cannot both win.
create function public.claim_account_email(p_email_hash text, p_kind text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_claimed boolean;
begin
  insert into public.account_email_sends as s (email_hash, kind, sent_at)
  values (p_email_hash, p_kind, now())
  on conflict (email_hash, kind) do update
    set sent_at = now()
    where s.sent_at <= now() - interval '1 hour'
  returning true into v_claimed;

  return coalesce(v_claimed, false);
end;
$$;

revoke execute on function public.claim_account_email(text, text) from public, anon, authenticated;
grant execute on function public.claim_account_email(text, text) to service_role;

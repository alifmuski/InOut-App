-- 1. AKTIFKAN RLS & BERSIHKAN POLICY LAMA YANG TERLALU TERBUKA
alter table if exists public.accounts enable row level security;
alter table if exists public.transactions enable row level security;
alter table if exists public.budgets enable row level security;
alter table if exists public.goals enable row level security;

drop policy if exists "Public Access" on public.transactions;
drop policy if exists "Public Accounts" on public.accounts;
drop policy if exists "Public Budgets" on public.budgets;
drop policy if exists "User Tx" on public.transactions;
drop policy if exists "User Acc" on public.accounts;
drop policy if exists "User Bud" on public.budgets;
drop policy if exists "User Goals" on public.goals;

-- Pastikan default user_id terisi otomatis dari JWT auth.uid()
alter table public.accounts alter column user_id set default auth.uid();
alter table public.transactions alter column user_id set default auth.uid();
alter table public.budgets alter column user_id set default auth.uid();
alter table public.goals alter column user_id set default auth.uid();

-- Policy ketat per pemilik data (user_id = auth.uid())
create policy "rls_accounts_owner" on public.accounts
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "rls_transactions_owner" on public.transactions
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "rls_budgets_owner" on public.budgets
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "rls_goals_owner" on public.goals
  for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 2. KONVERSI NOMINAL KE BIGINT (RUPIAH UTUH) & CONSTRAINT INTEGRITAS
alter table public.accounts alter column initial_balance type bigint using round(coalesce(initial_balance, 0))::bigint;
alter table public.transactions alter column amount type bigint using round(amount)::bigint;
alter table public.budgets alter column limit_amount type bigint using round(limit_amount)::bigint;
alter table public.goals alter column target_amount type bigint using round(target_amount)::bigint;
alter table public.goals alter column saved_amount type bigint using round(coalesce(saved_amount, 0))::bigint;

alter table public.transactions drop constraint if exists chk_tx_amount_positive;
alter table public.transactions add constraint chk_tx_amount_positive check (amount > 0);

alter table public.transactions drop constraint if exists chk_tx_type_enum;
alter table public.transactions add constraint chk_tx_type_enum check (type in ('income', 'expense'));

alter table public.goals drop constraint if exists chk_goal_non_negative;
alter table public.goals add constraint chk_goal_non_negative check (saved_amount >= 0 and target_amount > 0);

-- 3. VIEW SALDO AKUN & AGREGASI BERBASIS TIMEZONE ASIA/JAKARTA (WIB)
-- Menggunakan security_invoker = true agar View tetap mematuhi RLS user masing-masing
create or replace view public.v_account_balances with (security_invoker = true) as
select
  a.id,
  a.user_id,
  a.name,
  a.type,
  a.initial_balance,
  a.initial_balance
    + coalesce(sum(case when lower(t.account) = lower(a.name) and t.type = 'income' then t.amount else 0 end), 0)
    - coalesce(sum(case when lower(t.account) = lower(a.name) and t.type = 'expense' then t.amount else 0 end), 0)
    as current_balance
from public.accounts a
left join public.transactions t on t.user_id = a.user_id
group by a.id, a.user_id, a.name, a.type, a.initial_balance;

create or replace view public.v_daily_spending_wib with (security_invoker = true) as
select
  extract(dow from (created_at at time zone 'Asia/Jakarta'))::int as dow,
  sum(amount)::bigint as total_amount
from public.transactions
where type = 'expense'
  and category not in ('Internal Transfer', 'Goal Allocation')
group by 1;

-- 4. FUNGSI TRANSAKSI ATOMIK (RPC): ALOKASI / PENARIKAN GOAL
create or replace function public.allocate_goal_atomic(
  p_goal_id uuid,
  p_account_name text,
  p_amount bigint,
  p_mode text -- 'save' atau 'withdraw'
) returns void
language plpgsql
security invoker
as $$
declare
  v_goal_title text;
  v_saved bigint;
begin
  if p_amount <= 0 then
    raise exception 'Amount must be greater than 0';
  end if;

  select title, saved_amount into v_goal_title, v_saved
  from public.goals
  where id = p_goal_id and user_id = auth.uid()
  for update;

  if not found then
    raise exception 'Goal not found or unauthorized';
  end if;

  if p_mode = 'withdraw' then
    if p_amount > v_saved then
      raise exception 'Insufficient goal balance';
    end if;
    update public.goals set saved_amount = saved_amount - p_amount where id = p_goal_id;
    insert into public.transactions (type, amount, category, account, note)
    values ('income', p_amount, 'Goal Allocation', p_account_name, 'Withdraw from Goal: ' || v_goal_title);
  else
    update public.goals set saved_amount = saved_amount + p_amount where id = p_goal_id;
    insert into public.transactions (type, amount, category, account, note)
    values ('expense', p_amount, 'Goal Allocation', p_account_name, 'Transfer to Goal: ' || v_goal_title);
  end if;
end;
$$;

-- 5. FUNGSI TRANSAKSI ATOMIK (RPC): TRANSFER ANTAR AKUN
create or replace function public.transfer_between_accounts(
  p_from_account text,
  p_to_account text,
  p_amount bigint
) returns void
language plpgsql
security invoker
as $$
begin
  if p_amount <= 0 then
    raise exception 'Transfer amount must be greater than 0';
  end if;
  if lower(trim(p_from_account)) = lower(trim(p_to_account)) then
    raise exception 'Source and destination accounts must differ';
  end if;

  insert into public.transactions (type, amount, category, account, note) values
    ('expense', p_amount, 'Internal Transfer', p_from_account, 'Transfer to ' || p_to_account),
    ('income', p_amount, 'Internal Transfer', p_to_account, 'Transfer from ' || p_from_account);
end;
$$;

grant select on public.v_account_balances, public.v_daily_spending_wib to authenticated;
grant execute on function public.allocate_goal_atomic(uuid, text, bigint, text) to authenticated;
grant execute on function public.transfer_between_accounts(text, text, bigint) to authenticated;
notify pgrst, 'reload schema';

-- Sparky.CL RPC functions. Multi-step writes are wrapped in SECURITY DEFINER
-- functions so they run atomically and bypass RLS for the internal steps, while
-- still stamping auth.uid() as the acting user.

-- ---------------------------------------------------------------------------
-- is_admin() — used by RLS policies and admin-only RPCs
-- ---------------------------------------------------------------------------
create or replace function is_admin()
returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from profiles
    where id = auth.uid() and role = 'admin' and is_active
  );
$$;

-- ---------------------------------------------------------------------------
-- increment_counter(name) -> next value  (atomic upsert)
-- ---------------------------------------------------------------------------
create or replace function increment_counter(p_name text)
returns bigint
language plpgsql security definer set search_path = public as $$
declare v bigint;
begin
  insert into counters (name, value) values (p_name, 1)
  on conflict (name) do update set value = counters.value + 1
  returning value into v;
  return v;
end;
$$;

-- ---------------------------------------------------------------------------
-- email_for_username(username) -> auth email  (used by the username login UX)
-- Callable by anon so the /login page can resolve username -> email pre-auth.
-- ---------------------------------------------------------------------------
create or replace function email_for_username(p_username text)
returns text
language sql stable security definer set search_path = public, auth as $$
  select u.email
  from profiles p
  join auth.users u on u.id = p.id
  where p.username = p_username and p.is_active
  limit 1;
$$;

-- ---------------------------------------------------------------------------
-- create_client(payload) -> clients   (employees + admins)
-- ---------------------------------------------------------------------------
create or replace function create_client(payload jsonb)
returns clients
language plpgsql security definer set search_path = public as $$
declare
  v_num bigint;
  v_row clients;
begin
  if auth.uid() is null then
    raise exception 'No autenticado';
  end if;
  if coalesce(trim(payload->>'name'), '') = '' then
    raise exception 'Nombre requerido';
  end if;

  v_num := increment_counter('client_number');

  insert into clients (client_number, name, location, email, phone, curp, codigo_postal, regimen_fiscal)
  values (
    v_num,
    trim(payload->>'name'),
    nullif(trim(coalesce(payload->>'location','')), ''),
    nullif(trim(coalesce(payload->>'email','')), ''),
    nullif(trim(coalesce(payload->>'phone','')), ''),
    nullif(trim(coalesce(payload->>'curp','')), ''),
    nullif(trim(coalesce(payload->>'codigo_postal','')), ''),
    nullif(trim(coalesce(payload->>'regimen_fiscal','')), '')
  )
  returning * into v_row;

  return v_row;
end;
$$;

-- ---------------------------------------------------------------------------
-- create_ticket(...) -> tickets   (employees + admins)
-- items: jsonb array of { product_id, product_name, unit_price, quantity }
-- ---------------------------------------------------------------------------
create or replace function create_ticket(
  p_client_id bigint,
  p_items jsonb,
  p_discount_percent numeric default 0,
  p_notes text default null,
  p_ticket_date timestamptz default null
)
returns tickets
language plpgsql security definer set search_path = public as $$
declare
  v_discount   numeric := least(100, greatest(0, coalesce(p_discount_percent, 0)));
  v_subtotal   numeric := 0;
  v_total      numeric;
  v_name_snap  text;
  v_primary    bigint;
  v_seq        bigint;
  v_row        tickets;
  v_item       jsonb;
  v_parts      text[] := '{}';
  v_qty        numeric;
  v_price      numeric;
begin
  if auth.uid() is null then
    raise exception 'No autenticado';
  end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Se requiere al menos un producto/servicio';
  end if;
  if not exists (select 1 from clients where id = p_client_id and not is_deleted) then
    raise exception 'Cliente no encontrado';
  end if;

  for v_item in select * from jsonb_array_elements(p_items) loop
    if coalesce(trim(v_item->>'product_name'), '') = '' then
      raise exception 'Nombre de producto requerido';
    end if;
    v_price := coalesce((v_item->>'unit_price')::numeric, -1);
    v_qty   := coalesce((v_item->>'quantity')::numeric, 0);
    if v_price < 0 then raise exception 'Precio inválido'; end if;
    if v_qty <= 0 then raise exception 'Cantidad inválida'; end if;
    v_subtotal := v_subtotal + v_price * v_qty;
    if v_qty <> 1 then
      v_parts := v_parts || format('%s ×%s', trim(v_item->>'product_name'), v_qty);
    else
      v_parts := v_parts || trim(v_item->>'product_name');
    end if;
  end loop;

  v_total := round(v_subtotal * (1 - v_discount / 100), 2);

  if jsonb_array_length(p_items) = 1 then
    v_name_snap := trim(p_items->0->>'product_name');
  else
    v_name_snap := array_to_string(v_parts, ', ');
  end if;

  v_primary := nullif(p_items->0->>'product_id', '')::bigint;
  v_seq := increment_counter('ticket_seq');

  insert into tickets (
    ticket_code, ticket_seq, client_id, created_by_user_id,
    product_id, product_name_snapshot, product_price_snapshot,
    discount_percent, status, notes, created_at
  ) values (
    'NVL' || v_seq, v_seq, p_client_id, auth.uid(),
    v_primary, v_name_snap, v_total,
    v_discount, 'open', nullif(trim(coalesce(p_notes, '')), ''),
    coalesce(p_ticket_date, now())
  )
  returning * into v_row;

  for v_item in select * from jsonb_array_elements(p_items) loop
    v_price := (v_item->>'unit_price')::numeric;
    v_qty   := (v_item->>'quantity')::numeric;
    insert into ticket_items (ticket_id, product_id, product_name, unit_price, quantity, subtotal)
    values (
      v_row.id,
      nullif(v_item->>'product_id', '')::bigint,
      trim(v_item->>'product_name'),
      v_price, v_qty, round(v_price * v_qty, 2)
    );
  end loop;

  return v_row;
end;
$$;

-- ---------------------------------------------------------------------------
-- register_payment(...) -> payments   (employees + admins)
-- paid_date uses the Mexico City local date so the cash cut groups correctly.
-- Ticket status is recomputed by trigger (see below).
-- ---------------------------------------------------------------------------
create or replace function register_payment(
  p_ticket_id bigint,
  p_method payment_method,
  p_amount numeric,
  p_notes text default null
)
returns payments
language plpgsql security definer set search_path = public as $$
declare v_row payments;
begin
  if auth.uid() is null then
    raise exception 'No autenticado';
  end if;
  if coalesce(p_amount, 0) <= 0 then
    raise exception 'Monto inválido';
  end if;
  if not exists (select 1 from tickets where id = p_ticket_id) then
    raise exception 'Ticket no encontrado';
  end if;

  insert into payments (ticket_id, method, amount, received_by_user_id, paid_at, paid_date, notes)
  values (
    p_ticket_id, p_method, p_amount, auth.uid(), now(),
    (now() at time zone 'America/Mexico_City')::date,
    nullif(trim(coalesce(p_notes, '')), '')
  )
  returning * into v_row;

  return v_row;
end;
$$;

-- ---------------------------------------------------------------------------
-- Recompute ticket status whenever its payments change.
-- Fully-paid -> 'paid'; otherwise 'open' (never overrides 'cancelled').
-- ---------------------------------------------------------------------------
create or replace function recompute_ticket_status()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_ticket_id bigint := coalesce(new.ticket_id, old.ticket_id);
  v_total numeric;
  v_paid  numeric;
  v_status ticket_status;
begin
  select product_price_snapshot, status into v_total, v_status
  from tickets where id = v_ticket_id;

  if v_status = 'cancelled' then
    return null;
  end if;

  select coalesce(sum(amount), 0) into v_paid
  from payments where ticket_id = v_ticket_id;

  update tickets
  set status = case when v_total > 0 and v_paid >= v_total then 'paid'::ticket_status else 'open'::ticket_status end
  where id = v_ticket_id;

  return null;
end;
$$;

create trigger payments_recompute_status
  after insert or update or delete on payments
  for each row execute function recompute_ticket_status();

-- ---------------------------------------------------------------------------
-- create_bill(...) -> bills   (employees + admins)
-- ---------------------------------------------------------------------------
create or replace function create_bill(
  p_ticket_id bigint,
  p_invoice_issuer_name text default null,
  p_invoice_receiver_name text default null
)
returns bills
language plpgsql security definer set search_path = public as $$
declare
  v_t tickets;
  v_c clients;
  v_seq bigint;
  v_row bills;
begin
  if auth.uid() is null then
    raise exception 'No autenticado';
  end if;
  select * into v_t from tickets where id = p_ticket_id;
  if v_t.id is null then raise exception 'Ticket no encontrado'; end if;
  select * into v_c from clients where id = v_t.client_id;
  if v_c.id is null then raise exception 'Cliente no encontrado'; end if;

  v_seq := increment_counter('bill_seq');

  insert into bills (
    bill_code, bill_seq, ticket_id, ticket_code_snapshot,
    client_id_ref, client_name_snapshot, client_curp_snapshot, client_email_snapshot,
    client_address_snapshot, client_regimen_fiscal_snapshot, client_codigo_postal_snapshot,
    product_name_snapshot, product_price_snapshot,
    invoice_issuer_name, invoice_receiver_name,
    total_amount, created_by_user_id, status
  ) values (
    'FL' || v_seq, v_seq, v_t.id, v_t.ticket_code,
    v_c.id, v_c.name, v_c.curp, v_c.email,
    v_c.location, v_c.regimen_fiscal, v_c.codigo_postal,
    v_t.product_name_snapshot, v_t.product_price_snapshot,
    nullif(trim(coalesce(p_invoice_issuer_name, '')), ''),
    nullif(trim(coalesce(p_invoice_receiver_name, '')), ''),
    v_t.product_price_snapshot, auth.uid(), 'draft'
  )
  returning * into v_row;

  return v_row;
end;
$$;

-- ---------------------------------------------------------------------------
-- soft_delete_client(client_id)  (admin only)
-- Marks deleted and cancels the client's open tickets; bills untouched.
-- ---------------------------------------------------------------------------
create or replace function soft_delete_client(p_client_id bigint)
returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then
    raise exception 'Solo administradores pueden eliminar clientes';
  end if;

  update tickets set status = 'cancelled'
  where client_id = p_client_id and status = 'open';

  update clients set is_deleted = true, deleted_at = now()
  where id = p_client_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- resync_after_migration() — run once after importing legacy data with explicit
-- ids. Advances identity sequences past the imported ids and re-seeds counters.
-- ---------------------------------------------------------------------------
create or replace function resync_after_migration()
returns void
language plpgsql security definer set search_path = public as $$
declare t text;
begin
  foreach t in array array['clients','patients','products','tickets','ticket_items','payments','bills']
  loop
    execute format(
      'select setval(pg_get_serial_sequence(%L, %L), greatest((select coalesce(max(id),0) from %I), 1))',
      t, 'id', t
    );
  end loop;

  update counters set value = coalesce((select max(client_number) from clients), 0) where name = 'client_number';
  update counters set value = coalesce((select max(ticket_seq)    from tickets), 0) where name = 'ticket_seq';
  update counters set value = coalesce((select max(bill_seq)      from bills),   0) where name = 'bill_seq';
end;
$$;
revoke execute on function resync_after_migration() from anon, authenticated;

-- grants
grant execute on function email_for_username(text) to anon, authenticated;
grant execute on function is_admin() to authenticated;
grant execute on function create_client(jsonb) to authenticated;
grant execute on function create_ticket(bigint, jsonb, numeric, text, timestamptz) to authenticated;
grant execute on function register_payment(bigint, payment_method, numeric, text) to authenticated;
grant execute on function create_bill(bigint, text, text) to authenticated;
grant execute on function soft_delete_client(bigint) to authenticated;

-- Row Level Security — replicates the app's admin/employee permission matrix.
-- Multi-step writes happen through SECURITY DEFINER RPCs (which bypass RLS),
-- so most tables only need SELECT + the direct UPDATE/DELETE paths the UI uses.

-- Base privileges (RLS still gates every row). anon gets nothing here;
-- the only anon entry point is the email_for_username() RPC.
grant select, insert, update, delete on all tables in schema public to authenticated;

-- ---------------------------------------------------------------------------
-- profiles: everyone authenticated can read; only admins write
-- ---------------------------------------------------------------------------
alter table profiles enable row level security;
create policy profiles_select on profiles for select to authenticated using (true);
create policy profiles_admin_write on profiles for all to authenticated
  using (is_admin()) with check (is_admin());

-- ---------------------------------------------------------------------------
-- clients: read + edit for both roles; create via RPC; delete via RPC (admin)
-- ---------------------------------------------------------------------------
alter table clients enable row level security;
create policy clients_select on clients for select to authenticated using (true);
create policy clients_update on clients for update to authenticated using (true) with check (true);

-- ---------------------------------------------------------------------------
-- patients: full CRUD for both roles (sub-records of a client)
-- ---------------------------------------------------------------------------
alter table patients enable row level security;
create policy patients_select on patients for select to authenticated using (true);
create policy patients_insert on patients for insert to authenticated with check (true);
create policy patients_update on patients for update to authenticated using (true) with check (true);
create policy patients_delete on patients for delete to authenticated using (true);

-- ---------------------------------------------------------------------------
-- products: read for all; writes admin only
-- ---------------------------------------------------------------------------
alter table products enable row level security;
create policy products_select on products for select to authenticated using (true);
create policy products_admin_write on products for all to authenticated
  using (is_admin()) with check (is_admin());

-- ---------------------------------------------------------------------------
-- tickets: read + edit for both roles; create via RPC; delete admin only
-- ---------------------------------------------------------------------------
alter table tickets enable row level security;
create policy tickets_select on tickets for select to authenticated using (true);
create policy tickets_update on tickets for update to authenticated using (true) with check (true);
create policy tickets_admin_delete on tickets for delete to authenticated using (is_admin());

-- ---------------------------------------------------------------------------
-- ticket_items: read only from the app; writes happen inside create_ticket RPC
-- ---------------------------------------------------------------------------
alter table ticket_items enable row level security;
create policy ticket_items_select on ticket_items for select to authenticated using (true);

-- ---------------------------------------------------------------------------
-- payments: read for both roles; create via RPC; delete admin only
-- ---------------------------------------------------------------------------
alter table payments enable row level security;
create policy payments_select on payments for select to authenticated using (true);
create policy payments_admin_delete on payments for delete to authenticated using (is_admin());

-- ---------------------------------------------------------------------------
-- bills: read + update (issue/cancel) for both roles; create via RPC; never deleted
-- ---------------------------------------------------------------------------
alter table bills enable row level security;
create policy bills_select on bills for select to authenticated using (true);
create policy bills_update on bills for update to authenticated using (true) with check (true);

-- ---------------------------------------------------------------------------
-- counters: locked down — only the SECURITY DEFINER RPCs touch it
-- ---------------------------------------------------------------------------
alter table counters enable row level security;

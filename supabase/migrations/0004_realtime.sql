-- Enable Supabase Realtime change feeds for the Corte de Caja live updates.
alter publication supabase_realtime add table tickets;
alter publication supabase_realtime add table payments;

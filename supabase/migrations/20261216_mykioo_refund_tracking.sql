alter table public.mykioo_billing_invoices
  add column if not exists refunded_at timestamptz,
  add column if not exists refunded_by uuid references auth.users(id) on delete set null,
  add column if not exists refund_reference text,
  add column if not exists refund_note text;

alter table public.mykioo_billing_invoices
  drop constraint if exists mykioo_billing_invoices_state_check;

alter table public.mykioo_billing_invoices
  add constraint mykioo_billing_invoices_state_check
  check (state = any (array[
    'awaiting_method'::text,
    'awaiting_instructions'::text,
    'awaiting_payment'::text,
    'payment_submitted'::text,
    'paid'::text,
    'refunded'::text,
    'cancelled'::text
  ]));

alter table public.mykioo_billing_invoices
  add constraint mykioo_billing_invoices_refund_reference_check
  check (refund_reference is null or length(refund_reference) <= 160);

alter table public.mykioo_billing_invoices
  add constraint mykioo_billing_invoices_refund_note_check
  check (refund_note is null or length(refund_note) <= 500);

alter table public.mykioo_billing_invoices
  add column if not exists refund_amount numeric;

alter table public.mykioo_billing_invoices
  drop constraint if exists mykioo_billing_invoices_state_check;

alter table public.mykioo_billing_invoices
  add constraint mykioo_billing_invoices_state_check
  check (state = any (array[
    'awaiting_method'::text,'awaiting_instructions'::text,'awaiting_payment'::text,
    'payment_submitted'::text,'paid'::text,'partially_refunded'::text,'refunded'::text,'cancelled'::text
  ]));

alter table public.mykioo_billing_invoices
  add constraint mykioo_billing_invoices_refund_amount_check
  check (refund_amount is null or refund_amount > 0);

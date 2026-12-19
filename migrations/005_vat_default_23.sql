-- New invoices default to the current SK standard VAT (23% since 2025).
-- Existing rows keep their stored vat_rate.
alter table invoices alter column vat_rate set default 23;

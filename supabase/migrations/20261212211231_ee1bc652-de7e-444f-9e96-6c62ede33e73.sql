ALTER TABLE public.mercadopago_charges
  ADD COLUMN connection_slot text NOT NULL DEFAULT 'legacy';

ALTER TABLE public.mercadopago_charges
  ADD CONSTRAINT mercadopago_charges_connection_slot_check
  CHECK (connection_slot IN ('legacy', 'business'));

INSERT INTO public.system_settings (setting_key, setting_value, setting_type, description)
VALUES
  ('mercadopago_account_mode', 'legacy', 'string', 'Conta para novas cobranças: legacy, business_test ou business'),
  ('mercadopago_test_user_id', '', 'string', 'Único usuário autorizado a testar a conta jurídica do Mercado Pago')
ON CONFLICT (setting_key) DO NOTHING;
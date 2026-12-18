CREATE TABLE public.internal_function_tickets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  purpose text NOT NULL,
  expires_at timestamptz NOT NULL DEFAULT now() + interval '2 minutes',
  used_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.internal_function_tickets TO service_role;
ALTER TABLE public.internal_function_tickets ENABLE ROW LEVEL SECURITY;
CREATE INDEX internal_function_tickets_valid_idx ON public.internal_function_tickets (purpose, expires_at) WHERE used_at IS NULL;

CREATE OR REPLACE FUNCTION public.create_internal_function_ticket(p_purpose text)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  v_ticket uuid;
BEGIN
  IF p_purpose NOT IN ('send-email', 'partner-weekly-payouts') THEN
    RAISE EXCEPTION 'invalid internal function purpose';
  END IF;
  INSERT INTO public.internal_function_tickets(purpose) VALUES (p_purpose) RETURNING id INTO v_ticket;
  RETURN v_ticket;
END;
$function$;
REVOKE ALL ON FUNCTION public.create_internal_function_ticket(text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.create_internal_function_ticket(text) FROM anon, authenticated;
GRANT EXECUTE ON FUNCTION public.create_internal_function_ticket(text) TO service_role;

CREATE OR REPLACE FUNCTION public.consume_internal_function_ticket(p_purpose text, p_ticket uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
BEGIN
  UPDATE public.internal_function_tickets
  SET used_at = now()
  WHERE id = p_ticket AND purpose = p_purpose AND used_at IS NULL AND expires_at > now();
  RETURN FOUND;
END;
$function$;
REVOKE ALL ON FUNCTION public.consume_internal_function_ticket(text, uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.consume_internal_function_ticket(text, uuid) FROM anon, authenticated;
GRANT EXECUTE ON FUNCTION public.consume_internal_function_ticket(text, uuid) TO service_role;

CREATE OR REPLACE FUNCTION public.notify_user(p_user_id uuid, p_type text, p_title text, p_message text DEFAULT NULL::text, p_link text DEFAULT NULL::text, p_metadata jsonb DEFAULT NULL::jsonb, p_email_type text DEFAULT NULL::text, p_email_data jsonb DEFAULT NULL::jsonb)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_notif_id uuid;
  v_email text;
  v_ticket uuid;
BEGIN
  IF p_user_id IS NULL THEN RETURN NULL; END IF;

  INSERT INTO public.notifications(user_id, type, title, message, link, metadata)
  VALUES (p_user_id, p_type, p_title, p_message, p_link, p_metadata)
  RETURNING id INTO v_notif_id;

  IF p_email_type IS NOT NULL THEN
    SELECT email INTO v_email FROM public.profiles WHERE user_id = p_user_id LIMIT 1;
    IF v_email IS NOT NULL AND v_email <> '' THEN
      BEGIN
        v_ticket := public.create_internal_function_ticket('send-email');
        PERFORM net.http_post(
          url := 'https://tlcdidkkxigofdhxnzzo.supabase.co/functions/v1/send-email',
          headers := jsonb_build_object('Content-Type', 'application/json'),
          body := jsonb_build_object('type', p_email_type, 'to', v_email, 'data', COALESCE(p_email_data, '{}'::jsonb), 'ticket', v_ticket)
        );
      EXCEPTION WHEN OTHERS THEN
        RAISE LOG 'notify_user: pg_net send-email failed: %', SQLERRM;
      END;
    END IF;
  END IF;

  RETURN v_notif_id;
END;
$function$;

CREATE OR REPLACE FUNCTION public.send_auction_win_email()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  winner_email text;
  winner_name text;
  v_ticket uuid;
BEGIN
  IF OLD.status IS DISTINCT FROM 'finished' AND NEW.status = 'finished' AND NEW.winner_id IS NOT NULL THEN
    SELECT email, full_name INTO winner_email, winner_name
    FROM public.profiles
    WHERE user_id = NEW.winner_id;
    IF winner_email IS NOT NULL THEN
      v_ticket := public.create_internal_function_ticket('send-email');
      PERFORM net.http_post(
        url := 'https://tlcdidkkxigofdhxnzzo.supabase.co/functions/v1/send-email',
        headers := jsonb_build_object('Content-Type', 'application/json'),
        body := jsonb_build_object(
          'type', 'auction_win',
          'to', winner_email,
          'data', jsonb_build_object(
            'userName', COALESCE(winner_name, 'Usuário'),
            'productName', NEW.title,
            'finalPrice', NEW.current_price,
            'marketValue', NEW.market_value,
            'auctionId', NEW.id::text
          ),
          'ticket', v_ticket
        )
      );
      RAISE LOG 'Auction win email triggered for auction % - winner: %', NEW.id, winner_email;
    END IF;
  END IF;
  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.send_order_status_email()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  winner_email text;
  winner_name text;
  v_ticket uuid;
BEGIN
  IF OLD.status IS DISTINCT FROM NEW.status THEN
    SELECT email, full_name INTO winner_email, winner_name
    FROM public.profiles
    WHERE user_id = NEW.winner_id;
    IF winner_email IS NOT NULL AND NEW.status IN ('paid', 'shipped', 'delivered') THEN
      v_ticket := public.create_internal_function_ticket('send-email');
      PERFORM net.http_post(
        url := 'https://tlcdidkkxigofdhxnzzo.supabase.co/functions/v1/send-email',
        headers := jsonb_build_object('Content-Type', 'application/json'),
        body := jsonb_build_object(
          'type', 'order_status',
          'to', winner_email,
          'data', jsonb_build_object(
            'userName', COALESCE(winner_name, 'Usuário'),
            'productName', NEW.product_name,
            'status', NEW.status,
            'trackingCode', NEW.tracking_code,
            'orderId', NEW.id::text
          ),
          'ticket', v_ticket
        )
      );
      RAISE LOG 'Order status email triggered for order % - status: % - user: %', NEW.id, NEW.status, winner_email;
    END IF;
  END IF;
  RETURN NEW;
END;
$function$;

SELECT cron.unschedule('partner-weekly-payouts') WHERE EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'partner-weekly-payouts');
SELECT cron.schedule(
  'partner-weekly-payouts',
  '5 2 * * 1',
  $cron$
  WITH ticket AS (SELECT public.create_internal_function_ticket('partner-weekly-payouts') AS id)
  SELECT net.http_post(
    url := 'https://tlcdidkkxigofdhxnzzo.supabase.co/functions/v1/partner-weekly-payouts',
    headers := '{"Content-Type": "application/json"}'::jsonb,
    body := jsonb_build_object('ticket', (SELECT id FROM ticket))
  ) AS request_id;
  $cron$
);
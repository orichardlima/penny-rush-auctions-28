CREATE POLICY "Service role manages internal function tickets"
ON public.internal_function_tickets
FOR ALL
TO service_role
USING (true)
WITH CHECK (true);
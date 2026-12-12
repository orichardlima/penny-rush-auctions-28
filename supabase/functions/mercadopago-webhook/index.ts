import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.53.0'
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors'
import { confirmMpCharge, notificationPaymentId } from '../_shared/mercadopago.ts'

const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })

// Unsigned trigger only: status and amount are always re-read from the Mercado Pago API.
Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  const url = new URL(req.url)
  const body = req.method === 'POST' ? await req.json().catch(() => ({})) : {}
  const paymentId = notificationPaymentId(url, body)
  if (!paymentId) return json({ received: true, ignored: true })
  const su = Deno.env.get('SUPABASE_URL'); const service = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  if (!su || !service) return json({ error: 'Configuration missing' }, 500)
  const sb = createClient(su, service)
  const { data: charge, error } = await sb.from('mercadopago_charges').select('*').eq('tx_id', paymentId).maybeSingle()
  if (error) return json({ error: 'Lookup failed' }, 500)
  if (!charge) return json({ received: true, ignored: true })
  try {
    const r = await confirmMpCharge(sb, charge)
    return json({ received: true, status: r?.status })
  } catch {
    console.error('Mercado Pago webhook confirmation failed')
    await sb.from('mercadopago_charges').update({ last_error: 'Webhook verification or atomic processing failed' }).eq('id', charge.id).eq('status', 'pending')
    return json({ error: 'Processing failed' }, 500)
  }
})

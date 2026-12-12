import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.53.0'
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors'
import { confirmCajuCharge, verifyCajuSignature } from '../_shared/cajupay.ts'

const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })

// The signed event only wakes confirmation; payment state is always re-read from the CajuPay API.
Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405)
  const secret = Deno.env.get('CAJUPAY_WEBHOOK_SECRET'); const url = Deno.env.get('SUPABASE_URL'); const service = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  if (!secret || !url || !service) return json({ error: 'Configuration missing' }, 500)
  const raw = await req.text()
  if (!(await verifyCajuSignature(raw, req.headers.get('X-CajuPay-Signature'), secret))) return json({ error: 'Invalid signature' }, 401)
  let event: any
  try { event = JSON.parse(raw) } catch { return json({ error: 'Invalid body' }, 400) }
  const eventId = String(req.headers.get('X-CajuPay-Event-Id') || event?.id || '')
  const type = String(event?.type || req.headers.get('X-CajuPay-Event') || '')
  const paymentId = event?.data?.object?.cajupay_payment_id
  if (!eventId || eventId.length > 200 || !type) return json({ error: 'Invalid event' }, 400)
  const sb = createClient(url, service)
  const { error: dupError } = await sb.from('cajupay_webhook_events').insert({ event_id: eventId, event_type: type.slice(0, 100), payment_id: typeof paymentId === 'string' ? paymentId.slice(0, 100) : null })
  if (dupError) return json({ received: true, duplicate: true })
  if (typeof paymentId !== 'string' || !/^[A-Za-z0-9_-]{8,100}$/.test(paymentId)) return json({ received: true, ignored: true })
  const { data: charge } = await sb.from('cajupay_charges').select('*').eq('tx_id', paymentId).maybeSingle()
  if (!charge) return json({ received: true, ignored: true })
  try {
    if (type === 'pix.payment.under_review') {
      await sb.from('cajupay_charges').update({ last_error: 'Em análise antifraude na CajuPay' }).eq('id', charge.id).eq('status', 'pending')
      return json({ received: true })
    }
    const result = await confirmCajuCharge(sb, charge)
    return json({ received: true, status: result?.status })
  } catch {
    console.error('CajuPay webhook confirmation failed')
    // Allow the event to be retried and let recovery confirm later.
    await sb.from('cajupay_webhook_events').delete().eq('event_id', eventId)
    await sb.from('cajupay_charges').update({ last_error: 'Webhook verification or atomic processing failed' }).eq('id', charge.id).eq('status', 'pending')
    return json({ error: 'Processing failed' }, 500)
  }
})

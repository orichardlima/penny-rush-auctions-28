// CajuPay PIX deposits. Secrets stay server-side; confirmations always re-read the payment from the API.
const API = 'https://api.cajupay.com.br'
const CHECKOUT_URL = 'https://showdelances.com/'

function creds() {
  const key = Deno.env.get('CAJUPAY_API_KEY'); const secret = Deno.env.get('CAJUPAY_API_SECRET')
  if (!key || !secret) throw new Error('CajuPay credentials missing')
  return { key, secret }
}

async function cajuFetch(path: string, init: { method?: string; body?: unknown; idempotencyKey?: string } = {}) {
  const { key, secret } = creds()
  const headers: Record<string, string> = { 'Content-Type': 'application/json', 'X-API-Key': key, 'X-API-Secret': secret }
  if (init.idempotencyKey) headers['Idempotency-Key'] = init.idempotencyKey
  const res = await fetch(`${API}${path}`, { method: init.method || 'GET', headers, body: init.body ? JSON.stringify(init.body) : undefined, signal: AbortSignal.timeout(15000) })
  if (!res.ok) { const t = (await res.text().catch(() => '')).slice(0, 500); console.error(`CajuPay ${path} HTTP ${res.status}: ${t}`); throw new Error(`CajuPay HTTP ${res.status}`) }
  return res.json()
}

export function toE164(phone?: string | null) {
  const d = String(phone || '').replace(/\D/g, '')
  if (d.length === 10 || d.length === 11) return `+55${d}`
  if ((d.length === 12 || d.length === 13) && d.startsWith('55')) return `+${d}`
  return undefined
}

export async function createCajuPix(p: { reference: string; amount: number; description?: string; name: string; email?: string; document: string; phone?: string | null }) {
  const cents = Math.round(p.amount * 100)
  if (cents < 200) throw new Error('Valor mínimo para PIX CajuPay é R$ 2,00')
  const phone = toE164(p.phone)
  const r = await cajuFetch('/api/payments/pix', {
    method: 'POST', idempotencyKey: `sdl-${p.reference}-${cents}`,
    body: { amount_cents: cents, currency: 'BRL', description: (p.description || 'Show de Lances').slice(0, 120), product_ref: p.reference,
      partner_checkout_url: CHECKOUT_URL, consumer: { name: p.name || 'Cliente', email: p.email || undefined, document: p.document, ...(phone ? { phone } : {}) } },
  })
  if (typeof r?.payment_id !== 'string' || !/^[A-Za-z0-9_-]{8,100}$/.test(r.payment_id) || !r.pix_copy_paste) throw new Error('Resposta PIX CajuPay inválida')
  return { paymentId: r.payment_id as string, pixCopyPaste: String(r.pix_copy_paste), status: String(r.status || 'pending') }
}

/** Pure check of a CajuPay payment against the stored charge. */
export function validateCajuPaid(charge: { tx_id: string; amount: number; payer_cpf: string }, p: any) {
  const status = String(p?.status || 'pending').toLowerCase()
  if (status !== 'paid') return { status }
  if (String(p?.payment_id ?? p?.id) !== charge.tx_id) throw new Error('Provider transaction mismatch')
  const cents = Number(p?.amount_cents)
  if (!Number.isFinite(cents) || cents <= 0 || cents !== Math.round(Number(charge.amount) * 100)) throw new Error('Provider amount mismatch')
  const doc = String(p?.payer?.document ?? p?.payer_document ?? '').replace(/\D/g, '')
  // When CajuPay reports the payer document it must be the account holder's.
  if (doc && doc !== charge.payer_cpf) throw new Error('Provider payer mismatch')
  return { status: 'paid', amount: cents / 100, cpf: charge.payer_cpf }
}

async function fetchPayment(paymentId: string) {
  try { return await cajuFetch(`/api/payments/${encodeURIComponent(paymentId)}`) }
  catch {
    const list = await cajuFetch('/api/payments?limit=100')
    return (Array.isArray(list) ? list : list?.data || []).find((x: any) => x?.payment_id === paymentId) ?? null
  }
}

export async function confirmCajuCharge(sb: any, charge: any) {
  if (charge.status === 'completed') return { status: 'paid', already_processed: true }
  if (charge.status !== 'pending') return { status: charge.status, processed: false }
  const payment = await fetchPayment(charge.tx_id)
  if (!payment) return { status: 'pending', processed: false }
  const verified = validateCajuPaid(charge, payment)
  if (verified.status === 'cancelled') {
    await sb.from('cajupay_charges').update({ status: 'cancelled', lease_until: null }).eq('id', charge.id).eq('status', 'pending')
    return { status: 'cancelled', processed: false }
  }
  if (verified.status !== 'paid') return { status: verified.status, processed: false }
  const { data, error } = await sb.rpc('cajupay_apply_paid', { p_charge_id: charge.id, p_tx_id: charge.tx_id, p_amount: verified.amount, p_cpf: verified.cpf })
  if (error) throw new Error('Atomic payment processing failed')
  return data
}

export async function saveCajuCharge(sb: any, prepared: any, reference: string, r: { paymentId: string; pixCopyPaste: string }, amount: number) {
  const type = prepared.snapshot.type
  const table = type === 'bid_purchase' ? 'bid_purchases' : type === 'partner_intent' ? 'partner_payment_intents' : type === 'order' ? 'orders' : null
  if (table) {
    const { error } = await sb.from(table).update({ payment_id: r.paymentId }).eq('id', prepared.snapshot.entity_id)
    if (error) throw new Error('Não foi possível vincular o PIX ao pedido')
  }
  const { data, error } = await sb.from('cajupay_charges').insert({ user_id: prepared.user_id, payer_cpf: prepared.payer_cpf, snapshot: prepared.snapshot,
    tx_id: r.paymentId, external_reference: reference, amount, pix_copy_paste: r.pixCopyPaste }).select('id').single()
  if (error || !data) throw new Error('Não foi possível salvar o vínculo do PIX')
  return data.id as string
}

/** Verifies `X-CajuPay-Signature: t=<unix>,v1=<hex>` over `t + "." + rawBody`. */
export async function verifyCajuSignature(rawBody: string, header: string | null, secret: string, nowSec = Math.floor(Date.now() / 1000)) {
  if (!header) return false
  const parts = Object.fromEntries(header.split(',').map(s => s.trim().split('=') as [string, string]))
  const t = Number(parts.t); const v1 = String(parts.v1 || '').toLowerCase()
  if (!Number.isFinite(t) || Math.abs(nowSec - t) > 300 || !/^[0-9a-f]{64}$/.test(v1)) return false
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`${parts.t}.${rawBody}`)))
  const hex = Array.from(sig, b => b.toString(16).padStart(2, '0')).join('')
  let diff = 0
  for (let i = 0; i < 64; i++) diff |= hex.charCodeAt(i) ^ v1.charCodeAt(i)
  return diff === 0
}

// Mercado Pago PIX deposits via the Lovable connector gateway. Notifications are only triggers;
// confirmations always re-read the payment from the Mercado Pago API.
const GATEWAY_URL = 'https://connector-gateway.lovable.dev/mercadopago'

export type MpConnectionSlot = 'legacy' | 'business'

export function mpConnectionKeyName(slot: MpConnectionSlot) {
  return slot === 'business' ? 'MERCADOPAGO_CONNECTION_KEY_1' : 'MERCADOPAGO_CONNECTION_KEY'
}

/** Fail closed to the existing account unless the business account was explicitly enabled. */
export function selectMpConnectionSlot(mode: string | null | undefined, testUserId: string | null | undefined, userId: string): MpConnectionSlot {
  if (mode === 'business') return 'business'
  if (mode === 'business_test' && testUserId && testUserId === userId) return 'business'
  return 'legacy'
}

async function mp(path: string, init: { method?: string; body?: unknown; idempotencyKey?: string; connectionSlot?: MpConnectionSlot } = {}) {
  const lovable = Deno.env.get('LOVABLE_API_KEY')
  const conn = Deno.env.get(mpConnectionKeyName(init.connectionSlot || 'legacy'))
  if (!lovable || !conn) throw new Error('Mercado Pago is not configured')
  const res = await fetch(`${GATEWAY_URL}/${path}`, {
    method: init.method ?? 'GET',
    headers: { Authorization: `Bearer ${lovable}`, 'X-Connection-Api-Key': conn, 'Content-Type': 'application/json',
      ...(init.idempotencyKey ? { 'X-Idempotency-Key': init.idempotencyKey } : {}) },
    ...(init.body ? { body: JSON.stringify(init.body) } : {}),
    signal: AbortSignal.timeout(15000),
  })
  if (!res.ok) {
    const t = (await res.text().catch(() => '')).slice(0, 500)
    console.error(`Mercado Pago ${path.split('?')[0]} HTTP ${res.status}: ${t}`)
    const e = new Error(`Mercado Pago HTTP ${res.status}`) as Error & { status?: number }
    e.status = res.status
    throw e
  }
  return res.json()
}

export async function createMpPix(p: { reference: string; amount: number; description?: string; name: string; email?: string; document: string; connectionSlot?: MpConnectionSlot }) {
  const cents = Math.round(p.amount * 100)
  if (cents < 100) throw new Error('Valor mínimo para PIX Mercado Pago é R$ 1,00')
  if (!p.email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(p.email)) throw new Error('E-mail do cadastro é obrigatório para gerar PIX')
  const [first, ...rest] = String(p.name || 'Cliente').trim().split(/\s+/)
  const url = Deno.env.get('SUPABASE_URL')
  const r = await mp('v1/payments', {
    method: 'POST', idempotencyKey: `pix-${p.reference}-${cents}`, connectionSlot: p.connectionSlot || 'legacy',
    body: { transaction_amount: cents / 100, payment_method_id: 'pix', description: (p.description || 'Show de Lances').slice(0, 120),
      external_reference: p.reference, notification_url: `${url}/functions/v1/mercadopago-webhook`,
      payer: { email: p.email, first_name: first, last_name: rest.join(' ') || first, identification: { type: p.document.length === 14 ? 'CNPJ' : 'CPF', number: p.document } } },
  })
  const tx = r?.point_of_interaction?.transaction_data
  if (r?.id == null || !/^\d{6,30}$/.test(String(r.id)) || !tx?.qr_code) throw new Error('Resposta PIX Mercado Pago inválida')
  return { paymentId: String(r.id), pixCopyPaste: String(tx.qr_code), qrCodeBase64: String(tx.qr_code_base64 || '') }
}

/** Pure check of a Mercado Pago payment against the stored charge. */
export function validateMpPaid(charge: { tx_id: string; amount: number; payer_cpf: string; external_reference: string }, p: any) {
  const raw = String(p?.status || 'pending').toLowerCase()
  if (raw === 'cancelled' || raw === 'rejected') return { status: 'cancelled' }
  if (raw !== 'approved') return { status: 'pending' }
  if (String(p?.id) !== charge.tx_id) throw new Error('Provider transaction mismatch')
  if (p?.external_reference != null && String(p.external_reference) !== charge.external_reference) throw new Error('Provider reference mismatch')
  if (String(p?.currency_id || 'BRL') !== 'BRL') throw new Error('Provider currency mismatch')
  const cents = Math.round(Number(p?.transaction_amount) * 100)
  if (!Number.isFinite(cents) || cents <= 0 || cents !== Math.round(Number(charge.amount) * 100)) throw new Error('Provider amount mismatch')
  return { status: 'paid', amount: cents / 100, cpf: charge.payer_cpf }
}

export async function confirmMpCharge(sb: any, charge: any) {
  if (charge.status === 'completed') return { status: 'paid', already_processed: true }
  if (charge.status !== 'pending') return { status: charge.status, processed: false }
  let payment: any
  try { payment = await mp(`v1/payments/${encodeURIComponent(charge.tx_id)}`, { connectionSlot: charge.connection_slot === 'business' ? 'business' : 'legacy' }) }
  catch (e) { if ((e as any)?.status === 404) return { status: 'pending', processed: false }; throw e }
  const verified = validateMpPaid(charge, payment)
  if (verified.status === 'cancelled') {
    await sb.from('mercadopago_charges').update({ status: 'cancelled', lease_until: null }).eq('id', charge.id).eq('status', 'pending')
    return { status: 'cancelled', processed: false }
  }
  if (verified.status !== 'paid') return { status: 'pending', processed: false }
  const { data, error } = await sb.rpc('mercadopago_apply_paid', { p_charge_id: charge.id, p_tx_id: charge.tx_id, p_amount: verified.amount, p_cpf: verified.cpf })
  if (error) throw new Error('Atomic payment processing failed')
  return data
}

export async function saveMpCharge(sb: any, prepared: any, reference: string, r: { paymentId: string; pixCopyPaste: string }, amount: number, connectionSlot: MpConnectionSlot = 'legacy') {
  const type = prepared.snapshot.type
  const table = type === 'bid_purchase' ? 'bid_purchases' : type === 'partner_intent' ? 'partner_payment_intents' : type === 'order' ? 'orders' : null
  if (table) {
    const { error } = await sb.from(table).update({ payment_id: r.paymentId }).eq('id', prepared.snapshot.entity_id)
    if (error) throw new Error('Não foi possível vincular o PIX ao pedido')
  }
  const { data, error } = await sb.from('mercadopago_charges').insert({ user_id: prepared.user_id, payer_cpf: prepared.payer_cpf, snapshot: prepared.snapshot,
    tx_id: r.paymentId, external_reference: reference, amount, pix_copy_paste: r.pixCopyPaste, connection_slot: connectionSlot }).select('id').single()
  if (error || !data) throw new Error('Não foi possível salvar o vínculo do PIX')
  return data.id as string
}

/** Payment id from an unsigned notification: `type=payment&data.id=` or `topic=payment&id=`. */
export function notificationPaymentId(url: URL, body: any): string | null {
  const type = url.searchParams.get('type') ?? body?.type; const topic = url.searchParams.get('topic') ?? body?.topic
  let id: unknown = null
  if (type === 'payment') id = url.searchParams.get('data.id') ?? body?.data?.id
  else if (topic === 'payment') id = url.searchParams.get('id') ?? body?.resource
  const s = String(id ?? '')
  return /^\d{1,30}$/.test(s) ? s : null
}

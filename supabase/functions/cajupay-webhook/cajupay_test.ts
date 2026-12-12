import { assert, assertEquals, assertThrows } from 'https://deno.land/std@0.224.0/assert/mod.ts'
import { validateCajuPaid, verifyCajuSignature } from '../_shared/cajupay.ts'

async function sign(secret: string, t: number, body: string) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  const s = new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`${t}.${body}`)))
  return `t=${t},v1=${Array.from(s, b => b.toString(16).padStart(2, '0')).join('')}`
}
const charge = { tx_id: 'pay_12345678', amount: 25.9, payer_cpf: '12345678901' }

Deno.test('accepts a valid CajuPay signature', async () => {
  const now = 1_800_000_000
  assert(await verifyCajuSignature('{"a":1}', await sign('s3', now, '{"a":1}'), 's3', now))
})
Deno.test('rejects wrong secret, changed body and old timestamp', async () => {
  const now = 1_800_000_000
  assertEquals(await verifyCajuSignature('{"a":1}', await sign('other', now, '{"a":1}'), 's3', now), false)
  assertEquals(await verifyCajuSignature('{"a":2}', await sign('s3', now, '{"a":1}'), 's3', now), false)
  assertEquals(await verifyCajuSignature('{"a":1}', await sign('s3', now - 301, '{"a":1}'), 's3', now), false)
  assertEquals(await verifyCajuSignature('{"a":1}', null, 's3', now), false)
})
Deno.test('paid payment must match id, amount and payer', () => {
  assertEquals(validateCajuPaid(charge, { payment_id: 'pay_12345678', status: 'paid', amount_cents: 2590 }).status, 'paid')
  assertEquals(validateCajuPaid(charge, { payment_id: 'pay_12345678', status: 'pending' }).status, 'pending')
  assertThrows(() => validateCajuPaid(charge, { payment_id: 'pay_12345678', status: 'paid', amount_cents: 2500 }))
  assertThrows(() => validateCajuPaid(charge, { payment_id: 'other_123456', status: 'paid', amount_cents: 2590 }))
  assertThrows(() => validateCajuPaid(charge, { payment_id: 'pay_12345678', status: 'paid', amount_cents: 2590, payer: { document: '99999999999' } }))
})

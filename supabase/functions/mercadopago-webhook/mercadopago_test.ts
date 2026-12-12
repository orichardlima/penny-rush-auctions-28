import { assertEquals, assertThrows } from 'https://deno.land/std@0.224.0/assert/mod.ts'
import { mpConnectionKeyName, notificationPaymentId, selectMpConnectionSlot, validateMpPaid } from '../_shared/mercadopago.ts'

const charge = { tx_id: '123456789', amount: 10, payer_cpf: '12345678901', external_reference: 'ref-1' }
Deno.test('credita só pagamento aprovado com valor e referência iguais', () => {
  assertEquals(validateMpPaid(charge, { id: 123456789, status: 'approved', currency_id: 'BRL', transaction_amount: 10, external_reference: 'ref-1' }).status, 'paid')
  assertEquals(validateMpPaid(charge, { id: 123456789, status: 'pending' }).status, 'pending')
  assertEquals(validateMpPaid(charge, { id: 123456789, status: 'rejected' }).status, 'cancelled')
  assertThrows(() => validateMpPaid(charge, { id: 123456789, status: 'approved', currency_id: 'BRL', transaction_amount: 9.99, external_reference: 'ref-1' }))
  assertThrows(() => validateMpPaid(charge, { id: 123456789, status: 'approved', currency_id: 'BRL', transaction_amount: 10, external_reference: 'outro' }))
})
Deno.test('aceita só ids numéricos dos dois formatos de aviso', () => {
  assertEquals(notificationPaymentId(new URL('https://x/?type=payment&data.id=987'), {}), '987')
  assertEquals(notificationPaymentId(new URL('https://x/?topic=payment&id=987'), {}), '987')
  assertEquals(notificationPaymentId(new URL('https://x/?type=payment&data.id=../users'), {}), null)
  assertEquals(notificationPaymentId(new URL('https://x/?topic=merchant_order&id=1'), {}), null)
})
Deno.test('mantém clientes na conta antiga até liberação explícita da jurídica', () => {
  assertEquals(selectMpConnectionSlot('legacy', 'cliente-teste', 'cliente-teste'), 'legacy')
  assertEquals(selectMpConnectionSlot('business_test', 'cliente-teste', 'outro-cliente'), 'legacy')
  assertEquals(selectMpConnectionSlot('business_test', '', 'cliente-teste'), 'legacy')
  assertEquals(selectMpConnectionSlot('business_test', 'cliente-teste', 'cliente-teste'), 'business')
  assertEquals(selectMpConnectionSlot('business', null, 'qualquer-cliente'), 'business')
  assertEquals(selectMpConnectionSlot('desconhecido', 'cliente-teste', 'cliente-teste'), 'legacy')
})
Deno.test('cada cobrança usa somente o nome da credencial da própria conta', () => {
  assertEquals(mpConnectionKeyName('legacy'), 'MERCADOPAGO_CONNECTION_KEY')
  assertEquals(mpConnectionKeyName('business'), 'MERCADOPAGO_CONNECTION_KEY_1')
})

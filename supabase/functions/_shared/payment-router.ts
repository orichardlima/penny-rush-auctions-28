import { createVeopagDeposit } from './veopag-auth.ts'
import { createMagenDeposit } from './magen-auth.ts'
import { prepareMagenCharge, saveMagenCharge } from './magen-charge.ts'
import { createCajuPix, saveCajuCharge } from './cajupay.ts'
import { createMpPix, saveMpCharge, selectMpConnectionSlot } from './mercadopago.ts'

interface DepositParams {
  amount: number
  externalId: string
  description?: string
  payerName: string
  payerEmail?: string
  payerDocument: string
  authorization?: string
}

interface DepositResult {
  transactionId: string
  status: string
  pixCopyPaste: string
  qrCodeBase64: string
  qrCodeUrl: string
  amount: number
  gateway?: 'magenpay' | 'cajupay' | 'mercadopago'
  chargeId?: string
  externalReference?: string
}

export async function createDeposit(
  supabase: any,
  params: DepositParams
): Promise<DepositResult> {
  // Read active gateway from system_settings
  const { data: setting } = await supabase
    .from('system_settings')
    .select('setting_value')
    .eq('setting_key', 'active_payment_gateway')
    .single()

  const gateway = setting?.setting_value || 'veopag'
  console.log(`🏦 Payment gateway ativo: ${gateway}`)

  if (gateway === 'cajupay') {
    const prepared = await prepareMagenCharge(supabase, params.externalId, params.amount, params.authorization, 'cajupay_charges')
    if (prepared.existing) {
      return {gateway:'cajupay',chargeId:prepared.existing.id,externalReference:params.externalId,transactionId:prepared.existing.tx_id,status:'pending',pixCopyPaste:prepared.existing.pix_copy_paste,qrCodeBase64:'',qrCodeUrl:'',amount:Number(prepared.existing.amount)}
    }
    const r = await createCajuPix({ reference: params.externalId, amount: params.amount, description: params.description, name: prepared.payer_name, email: prepared.payer_email, document: prepared.payer_cpf, phone: prepared.payer_phone })
    const chargeId = await saveCajuCharge(supabase, prepared, params.externalId, r, params.amount)
    return { gateway: 'cajupay', chargeId, externalReference: params.externalId, transactionId: r.paymentId, status: 'pending', pixCopyPaste: r.pixCopyPaste, qrCodeBase64: '', qrCodeUrl: '', amount: params.amount }
  }

  if (gateway === 'mercadopago') {
    const prepared = await prepareMagenCharge(supabase, params.externalId, params.amount, params.authorization, 'mercadopago_charges')
    if (prepared.existing) {
      return {gateway:'mercadopago',chargeId:prepared.existing.id,externalReference:params.externalId,transactionId:prepared.existing.tx_id,status:'pending',pixCopyPaste:prepared.existing.pix_copy_paste,qrCodeBase64:'',qrCodeUrl:'',amount:Number(prepared.existing.amount)}
    }
    const { data: migrationSettings, error: migrationError } = await supabase
      .from('system_settings')
      .select('setting_key, setting_value')
      .in('setting_key', ['mercadopago_account_mode', 'mercadopago_test_user_id'])
    if (migrationError) throw new Error('Não foi possível verificar a conta do Mercado Pago')
    const mode = migrationSettings?.find((s: any) => s.setting_key === 'mercadopago_account_mode')?.setting_value
    const testUserId = migrationSettings?.find((s: any) => s.setting_key === 'mercadopago_test_user_id')?.setting_value
    const connectionSlot = selectMpConnectionSlot(mode, testUserId, prepared.user_id)
    const r = await createMpPix({ reference: params.externalId, amount: params.amount, description: params.description, name: prepared.payer_name, email: prepared.payer_email, document: prepared.payer_cpf, connectionSlot })
    const chargeId = await saveMpCharge(supabase, prepared, params.externalId, r, params.amount, connectionSlot)
    return { gateway: 'mercadopago', chargeId, externalReference: params.externalId, transactionId: r.paymentId, status: 'pending', pixCopyPaste: r.pixCopyPaste, qrCodeBase64: r.qrCodeBase64, qrCodeUrl: '', amount: params.amount }
  }

  if (gateway === 'magenpay') {
    const prepared = await prepareMagenCharge(supabase, params.externalId, params.amount, params.authorization)
    if (prepared.existing) {
      return {gateway:'magenpay',chargeId:prepared.existing.id,externalReference:params.externalId,transactionId:prepared.existing.tx_id,status:'pending',pixCopyPaste:prepared.existing.pix_copy_paste,qrCodeBase64:'',qrCodeUrl:'',amount:Number(prepared.existing.amount)}
    }
    const result = await createMagenDeposit({
      amount: params.amount,
      txId: params.externalId,
      description: params.description,
      payerName: prepared.payer_name,
      payerTaxId: prepared.payer_cpf
    })
    const chargeId = await saveMagenCharge(supabase, prepared, params.externalId, result)
    return {
      gateway: 'magenpay', chargeId, externalReference: params.externalId,
      transactionId: result.transactionId,
      status: result.status,
      pixCopyPaste: result.pixCopyPaste,
      qrCodeBase64: result.qrCodeBase64,
      qrCodeUrl: result.qrCodeUrl,
      amount: result.amount
    }
  }

  // Default: VeoPag
  const result = await createVeopagDeposit({
    amount: params.amount,
    external_id: params.externalId,
    description: params.description,
    payer: {
      name: params.payerName || 'Usuario',
      email: params.payerEmail || '',
      document: params.payerDocument
    }
  })
  return {
    transactionId: result.transactionId,
    status: result.status,
    pixCopyPaste: result.pixCopyPaste,
    qrCodeBase64: result.qrCodeBase64,
    qrCodeUrl: result.qrCodeUrl,
    amount: result.amount
  }
}

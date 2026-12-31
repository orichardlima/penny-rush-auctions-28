import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.53.0'
import { verifyVeopagCallbackToken } from '../_shared/veopag-auth.ts'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
}

// ===== Performance Center (modo relatório) — nunca bloqueia fluxo =====
async function tryAttributeConversion(
  supabase: any,
  conversionType: 'purchase_approved' | 'partner_plan_approved',
  conversionId: string,
  userId: string,
  extraMetadata: Record<string, unknown>,
  fallbackVisitorId?: string | null,
) {
  try {
    const { data: flag } = await supabase
      .from('performance_settings')
      .select('setting_value')
      .eq('setting_key', 'performance_tracking_enabled')
      .maybeSingle()
    if (flag?.setting_value !== 'true') return

    let visitorId: string | null = fallbackVisitorId || null
    let refCode: string | null = null

    if (!visitorId) {
      try {
        const { data: u } = await supabase.auth.admin.getUserById(userId)
        const meta: any = u?.user?.user_metadata || {}
        visitorId = meta.perf_visitor_id || null
        refCode = meta.perf_ref_code || null
      } catch (_) { /* ignore */ }
    }

    await supabase.rpc('attribute_conversion', {
      p_conversion_type: conversionType,
      p_conversion_id: conversionId,
      p_user_id: userId,
      p_visitor_id: visitorId,
      p_metadata: {
        ...extraMetadata,
        perf_ref_code: refCode,
        source: 'veopag_webhook',
      },
    })
  } catch (perfErr) {
    console.error('⚠️ Performance attribution failed (non-blocking):', perfErr)
  }
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    console.log('=== VEOPAG WEBHOOK START ===')
    
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    
    const supabase = createClient(supabaseUrl, supabaseServiceKey)
    
    const body = await req.json()
    console.log('📨 VeoPag webhook payload:', JSON.stringify(body))

    const { type, external_id, transaction_id, status, amount } = body

    if (!external_id || !status) {
      console.log('ℹ️ Missing external_id or status, ignoring')
      return new Response('OK', { status: 200, headers: corsHeaders })
    }

    console.log('💳 Type:', type, 'External ID:', external_id, 'Status:', status, 'Transaction:', transaction_id)

    const isApproved = status === 'COMPLETED'
    const isRejected = status === 'FAILED'

    if (!isApproved && !isRejected) {
      console.log('ℹ️ Status not actionable:', status)
      return new Response('OK', { status: 200, headers: corsHeaders })
    }

    // 🔐 Autenticação do callback: o endereço enviado à VeoPag carrega uma
    // assinatura do external_id. Sem ela (ou divergente), nada é processado.
    const reqUrl = new URL(req.url)
    const cbToken = reqUrl.searchParams.get('t')
    const cbRef = reqUrl.searchParams.get('ref')
    const tokenOk = cbRef === String(external_id) && await verifyVeopagCallbackToken(String(external_id), cbToken)
    if (!tokenOk) {
      console.warn('🚫 VEOPAG_CALLBACK_REJECTED', JSON.stringify({ external_id, transaction_id, status, hasToken: !!cbToken }))
      return new Response(JSON.stringify({ error: 'unauthorized' }), { status: 401, headers: corsHeaders })
    }

    // Plan additions register confirmation and contract effects together, after signature verification.
    if (String(external_id).startsWith('plan-addition:')) {
      if (!isApproved) return new Response('OK', {headers:corsHeaders});
      const id = String(external_id).slice('plan-addition:'.length);
      if (!/^[0-9a-f-]{36}$/i.test(id) || !transaction_id || !Number.isFinite(Number(amount))) return new Response('Invalid addition payment', {status:400,headers:corsHeaders});
      const {data:r} = await supabase.from('partner_plan_additions').select('snapshot').eq('id',id).single();
      const {error} = await supabase.rpc('partner_apply_plan_addition',{p_addition_id:id,p_provider:'veopag',p_tx_id:String(transaction_id),p_amount:Number(amount),p_cpf:r?.snapshot?.payer_cpf});
      return new Response(error ? 'Addition requires review' : 'OK', {status:error ? 409 : 200,headers:corsHeaders});
    }

    // 🔁 Anti-reuso: cada transação do provedor confirma uma única referência.
    if (isApproved) {
      const txKey = String(transaction_id || external_id)
      const { error: regErr } = await supabase.from('payment_confirmations').insert({
        provider: 'veopag', external_transaction_id: txKey, external_reference: String(external_id),
        entity_type: String(external_id).includes(':') ? String(external_id).split(':')[0] : 'uuid',
        amount: typeof amount === 'number' ? amount : Number(amount) || null, raw_payload: body,
      })
      if (regErr) {
        const { data: existing } = await supabase.from('payment_confirmations')
          .select('external_transaction_id, external_reference')
          .eq('provider', 'veopag')
          .or(`external_transaction_id.eq.${txKey},external_reference.eq.${String(external_id)}`)
        const sameOne = (existing || []).every((r: any) => r.external_transaction_id === txKey && r.external_reference === String(external_id))
        if (!sameOne || !(existing || []).length) {
          console.warn('🚫 VEOPAG_TX_REUSE_BLOCKED', JSON.stringify({ txKey, external_id, existing, regErr }))
          return new Response(JSON.stringify({ error: 'transaction_reuse' }), { status: 409, headers: corsHeaders })
        }
        console.log('ℹ️ Repeated delivery of same confirmation, continuing idempotently')
      }
    }

    // Route by external_id prefix
    if (external_id.startsWith('regularize:')) {
      return await processRegularizationPayment(supabase, isApproved, isRejected, external_id)
    }

    if (external_id.startsWith('credit:')) {
      return await processCreditRepayment(supabase, isApproved, external_id, transaction_id)
    }


    if (external_id.startsWith('withdrawal:')) {
      return await processWithdrawalCallback(supabase, isApproved, isRejected, external_id, transaction_id)
    }

    if (external_id.startsWith('order:')) {
      return await processOrderPayment(supabase, isApproved, isRejected, external_id)
    }

    if (external_id.startsWith('cotas-upgrade:')) {
      return await processCotasUpgradePayment(supabase, isApproved, isRejected, external_id, transaction_id)
    }

    if (external_id.startsWith('upgrade:')) {
      return await processUpgradePayment(supabase, isApproved, isRejected, external_id, transaction_id)
    }

    // UUID → could be bid_purchase or partner_payment_intent
    // Try partner_payment_intent first
    const { data: intent } = await supabase
      .from('partner_payment_intents')
      .select('*')
      .eq('id', external_id)
      .maybeSingle()

    if (intent) {
      return await processNewContractPayment(supabase, isApproved, isRejected, intent, transaction_id)
    }

    // Try bid_purchase
    const { data: purchase } = await supabase
      .from('bid_purchases')
      .select('*')
      .eq('id', external_id)
      .maybeSingle()

    if (purchase) {
      return await processBidPurchase(supabase, isApproved, isRejected, purchase, transaction_id)
    }

    // Fallback: try by payment_id/transaction_id
    if (transaction_id) {
      const { data: purchaseByTx } = await supabase
        .from('bid_purchases')
        .select('*')
        .eq('payment_id', transaction_id)
        .maybeSingle()

      if (purchaseByTx) {
        return await processBidPurchase(supabase, isApproved, isRejected, purchaseByTx, transaction_id)
      }
    }

    console.log('ℹ️ No matching entity found for external_id:', external_id)
    return new Response('OK', { status: 200, headers: corsHeaders })

  } catch (error) {
    console.error('❌ Webhook error:', error)
    return new Response('Internal error', { status: 500, headers: corsHeaders })
  }
})

// ===== CREDIT REPAYMENT (Caixa de Crédito de Confiança) =====
// externalId: credit:{debtId} (total) OR credit:{debtId}:{amountCents} (parcial)
async function processCreditRepayment(supabase: any, isApproved: boolean, externalId: string, transactionId: string) {
  const rest = externalId.replace('credit:', '')
  const [debtId, centsRaw] = rest.split(':')
  const paidCents = centsRaw ? parseInt(centsRaw, 10) : null
  console.log('🤝 Processing CREDIT repayment for debt:', debtId, 'cents:', paidCents)

  if (!isApproved) {
    return new Response('OK', { status: 200, headers: corsHeaders })
  }

  const { data: debt } = await supabase
    .from('partner_credit_debts')
    .select('*')
    .eq('id', debtId)
    .maybeSingle()

  if (!debt) {
    console.error('❌ Credit debt not found:', debtId)
    return new Response('OK', { status: 200, headers: corsHeaders })
  }

  if (debt.status === 'PAID' || debt.status === 'WRITTEN_OFF') {
    console.log('ℹ️ Debt already settled, ignoring')
    return new Response('OK', { status: 200, headers: corsHeaders })
  }

  const remaining = Math.max(0, Number(debt.amount) - Number(debt.paid_amount || 0))
  const requested = paidCents && paidCents > 0 ? paidCents / 100 : remaining
  const payAmount = Math.min(requested, remaining)

  if (payAmount <= 0) {
    console.log('ℹ️ Nothing remaining to settle')
    return new Response('OK', { status: 200, headers: corsHeaders })
  }

  const newPaid = Number(debt.paid_amount || 0) + payAmount
  const isFull = (Number(debt.amount) - newPaid) <= 0.009

  await supabase
    .from('partner_credit_debts')
    .update({
      paid_amount: newPaid,
      status: isFull ? 'PAID' : debt.status,
      paid_at: isFull ? new Date().toISOString() : debt.paid_at,
      payment_transaction_id: transactionId || debt.payment_transaction_id || null,
      updated_at: new Date().toISOString(),
    })
    .eq('id', debtId)

  const { data: line } = await supabase
    .from('partner_credit_lines')
    .select('id, used_amount')
    .eq('id', debt.credit_line_id)
    .maybeSingle()

  if (line) {
    await supabase
      .from('partner_credit_lines')
      .update({
        used_amount: Math.max(0, Number(line.used_amount) - payAmount),
        updated_at: new Date().toISOString(),
      })
      .eq('id', line.id)
  }

  await supabase
    .from('partner_credit_transactions')
    .insert({
      credit_line_id: debt.credit_line_id,
      user_id: debt.user_id,
      debt_id: debtId,
      tx_type: 'REPAYMENT',
      amount: payAmount,
      description: `Devolução ${isFull ? 'total' : 'parcial'} via PIX${transactionId ? ` (tx ${transactionId})` : ''}`,
    })

  console.log(`✅ Credit debt ${isFull ? 'settled' : 'partially paid'}:`, debtId, payAmount)
  return new Response('OK', { status: 200, headers: corsHeaders })
}



// ===== ORDER PAYMENT =====
async function processOrderPayment(supabase: any, isApproved: boolean, isRejected: boolean, externalId: string) {
  const orderId = externalId.replace('order:', '')
  console.log('🛒 Processing ORDER payment for:', orderId)

  if (isApproved) {
    const { error } = await supabase
      .from('orders')
      .update({ status: 'paid', payment_method: 'PIX' })
      .eq('id', orderId)
      .neq('status', 'paid')

    if (error) {
      console.error('❌ Order update failed:', error)
    } else {
      console.log('✅ Order marked as paid')
    }
  }

  return new Response('OK', { status: 200, headers: corsHeaders })
}

// ===== NEW CONTRACT VIA PAYMENT INTENT =====
async function processNewContractPayment(supabase: any, isApproved: boolean, isRejected: boolean, intent: any, transactionId: string) {
  console.log('📄 Intent found:', intent.id, 'status:', intent.payment_status)

  if (isApproved && intent.payment_status !== 'approved') {
    console.log('✅ Payment approved, creating real contract')

    // Check idempotency
    const { data: existingActive } = await supabase
      .from('partner_contracts')
      .select('id')
      .eq('user_id', intent.user_id)
      .eq('status', 'ACTIVE')
      .maybeSingle()

    if (existingActive) {
      console.log('⚠️ User already has active contract, skipping creation')
      await supabase
        .from('partner_payment_intents')
        .update({ payment_status: 'approved' })
        .eq('id', intent.id)
      return new Response('OK', { status: 200, headers: corsHeaders })
    }

    const newReferralCode = Math.random().toString(36).substring(2, 10).toUpperCase()

    const { data: contractData, error: contractError } = await supabase
      .from('partner_contracts')
      .insert({
        user_id: intent.user_id,
        plan_name: intent.plan_name,
        aporte_value: intent.aporte_value,
        weekly_cap: intent.weekly_cap,
        total_cap: intent.total_cap,
        cotas: intent.cotas || 1,
        status: 'ACTIVE',
        payment_status: 'completed',
        payment_id: transactionId,
        referred_by_user_id: intent.referred_by_user_id,
        referral_code: newReferralCode,
        bonus_bids_received: intent.bonus_bids || 0
      })
      .select()
      .single()

    if (contractError) {
      console.error('❌ Failed to create contract:', contractError)
      return new Response('Contract creation failed', { status: 500, headers: corsHeaders })
    }

    console.log('✅ Contract created (ACTIVE):', contractData.id)

    await supabase
      .from('partner_payment_intents')
      .update({ payment_status: 'approved' })
      .eq('id', intent.id)

    console.log('✅ Partner contract activation completed')

    await tryAttributeConversion(
      supabase,
      'partner_plan_approved',
      contractData.id.toString(),
      intent.user_id,
      { contract_id: contractData.id, plan_name: intent.plan_name, aporte_value: intent.aporte_value },
    )

  } else if (isRejected) {
    console.log('❌ Payment rejected, updating intent')
    await supabase
      .from('partner_payment_intents')
      .update({ payment_status: 'expired' })
      .eq('id', intent.id)
  }

  return new Response('OK', { status: 200, headers: corsHeaders })
}

// ===== BID PURCHASE =====
async function processBidPurchase(supabase: any, isApproved: boolean, isRejected: boolean, purchase: any, transactionId: string) {
  console.log('📦 Bid purchase found:', purchase.id, 'status:', purchase.payment_status)

  if (isApproved && purchase.payment_status !== 'completed') {
    console.log('✅ Bid payment approved, updating purchase and user balance')

    // Timestamp autêntico do gateway (nunca now() como fonte primária)
    const gatewayConfirmedAt: string | null =
      (purchase as any)?.paid_at ?? null // veopag payload não traz confirmed_at aqui; usar null → pending_reconciliation
    const gatewayCreatedAt: string | null = purchase.created_at ?? null
    const payloadHash = await crypto.subtle
      .digest('SHA-256', new TextEncoder().encode(JSON.stringify({ purchase_id: purchase.id, tx: transactionId })))
      .then((b) => Array.from(new Uint8Array(b)).map((x) => x.toString(16).padStart(2, '0')).join(''))

    await supabase
      .from('bid_purchases')
      .update({
        payment_status: 'completed',
        payment_confirmed_at: gatewayConfirmedAt,
        payment_created_at: gatewayCreatedAt,
        webhook_received_at: new Date().toISOString(),
        gateway_event_id: transactionId,
        gateway_payload_hash: payloadHash,
        payment_environment: Deno.env.get('APP_ENV') ?? 'production',
      })
      .eq('id', purchase.id)

    const { data: creditRes, error: creditErr } = await supabase.rpc(
      'credit_paid_bid_purchase',
      {
        p_user_id: purchase.user_id,
        p_bid_purchase_id: purchase.id,
        p_bids_amount: purchase.bids_purchased,
        p_amount_paid: purchase.amount_paid,
        p_payment_environment: Deno.env.get('APP_ENV') ?? 'production',
        p_payment_gateway: 'veopag',
        p_gateway_account_id: Deno.env.get('VEOPAG_ACCOUNT_ID') ?? null,
        p_external_payment_id: transactionId ?? purchase.id,
        p_gateway_event_id: transactionId ?? purchase.id,
        p_gateway_payload_hash: payloadHash,
        p_payment_created_at: gatewayCreatedAt,
        p_payment_confirmed_at: gatewayConfirmedAt,
        p_webhook_received_at: new Date().toISOString(),
      },
    )
    if (creditErr) {
      console.error('❌ credit_paid_bid_purchase failed:', creditErr)
    } else {
      console.log('✅ Canonical credit:', JSON.stringify(creditRes))
    }




    console.log('✅ Bid purchase completed: +' + purchase.bids_purchased + ' lances')

    // Approve affiliate commissions
    const { data: commissions } = await supabase
      .from('affiliate_commissions')
      .select('id, affiliate_id')
      .eq('purchase_id', purchase.id)
      .eq('status', 'pending')

    if (commissions && commissions.length > 0) {
      await supabase
        .from('affiliate_commissions')
        .update({
          status: 'approved',
          approved_at: new Date().toISOString()
        })
        .eq('purchase_id', purchase.id)
        .eq('status', 'pending')

      for (const comm of commissions) {
        await supabase.rpc('increment_affiliate_conversions', {
          affiliate_uuid: comm.affiliate_id
        })
      }
      console.log('✅ Affiliate commissions approved')
    } else {
      // FALLBACK: Create commission if none exists
      console.log('🔍 No commissions found, checking affiliate_referrals for buyer...')
      
      const { data: referral } = await supabase
        .from('affiliate_referrals')
        .select('affiliate_id')
        .eq('referred_user_id', purchase.user_id)
        .eq('converted', true)
        .limit(1)
        .maybeSingle()

      if (referral) {
        const { data: affiliate } = await supabase
          .from('affiliates')
          .select('id, commission_rate, repurchase_commission_rate, status, commission_balance, total_commission_earned, total_conversions')
          .eq('id', referral.affiliate_id)
          .eq('status', 'active')
          .maybeSingle()

        if (affiliate) {
          const { data: existingComm } = await supabase
            .from('affiliate_commissions')
            .select('id')
            .eq('purchase_id', purchase.id)
            .limit(1)

          if (!existingComm || existingComm.length === 0) {
            const { count: prevPurchases } = await supabase
              .from('bid_purchases')
              .select('id', { count: 'exact', head: true })
              .eq('user_id', purchase.user_id)
              .eq('payment_status', 'completed')
              .neq('id', purchase.id)

            const isRepurchase = (prevPurchases || 0) > 0
            const rate = isRepurchase 
              ? (affiliate.repurchase_commission_rate || affiliate.commission_rate) 
              : affiliate.commission_rate
            const commissionAmount = purchase.amount_paid * (rate / 100)

            console.log(`💰 Creating commission: R$${commissionAmount} (${rate}%, repurchase=${isRepurchase})`)

            await supabase.from('affiliate_commissions').insert({
              affiliate_id: affiliate.id,
              purchase_id: purchase.id,
              referred_user_id: purchase.user_id,
              purchase_amount: purchase.amount_paid,
              commission_rate: rate,
              commission_amount: commissionAmount,
              is_repurchase: isRepurchase,
              status: 'approved',
              approved_at: new Date().toISOString()
            })

            await supabase
              .from('affiliates')
              .update({
                commission_balance: (affiliate.commission_balance || 0) + commissionAmount,
                total_commission_earned: (affiliate.total_commission_earned || 0) + commissionAmount,
                total_conversions: (affiliate.total_conversions || 0) + 1
              })
              .eq('id', affiliate.id)

            console.log('✅ Affiliate commission created via webhook fallback')
          }
        }
      }
    }

    await tryAttributeConversion(
      supabase,
      'purchase_approved',
      purchase.id.toString(),
      purchase.user_id,
      { purchase_id: purchase.id, amount_paid: purchase.amount_paid, bids_purchased: purchase.bids_purchased },
    )



  } else if (isRejected) {
    console.log('❌ Bid payment rejected')
    await supabase
      .from('bid_purchases')
      .update({ payment_status: 'failed' })
      .eq('id', purchase.id)

    await supabase
      .from('affiliate_commissions')
      .update({ status: 'cancelled' })
      .eq('purchase_id', purchase.id)
      .in('status', ['pending', 'approved'])

    // Reversão canônica (idempotente por gateway_event_id)
    const { error: revErr } = await supabase.rpc('reverse_paid_bid_purchase', {
      p_bid_purchase_id: purchase.id,
      p_reversal_type: 'cancelled',
      p_gateway_event_id: `${transactionId ?? purchase.id}:rejected`,
      p_amount: purchase.amount_paid,
      p_notes: 'veopag rejection webhook',
    })
    if (revErr) console.error('⚠️ reverse_paid_bid_purchase (non-blocking):', revErr)
  }


  return new Response('OK', { status: 200, headers: corsHeaders })
}

// ===== COTAS UPGRADE =====
async function processCotasUpgradePayment(supabase: any, isApproved: boolean, isRejected: boolean, externalId: string, transactionId: string) {
  const parts = externalId.split(':')
  if (parts.length !== 3) {
    console.error('❌ Invalid cotas upgrade reference:', externalId)
    return new Response('Invalid reference', { status: 400, headers: corsHeaders })
  }

  const contractId = parts[1]
  const newCotas = parseInt(parts[2], 10)

  const { data: contract } = await supabase
    .from('partner_contracts')
    .select('*')
    .eq('id', contractId)
    .single()

  if (!contract) {
    return new Response('Contract not found', { status: 404, headers: corsHeaders })
  }

  const { data: currentPlan } = await supabase
    .from('partner_plans')
    .select('*')
    .eq('name', contract.plan_name)
    .eq('is_active', true)
    .single()

  if (!currentPlan) {
    return new Response('Plan not found', { status: 404, headers: corsHeaders })
  }

  if (isApproved) {
    console.log('✅ Cotas upgrade payment approved:', contract.cotas, '→', newCotas)

    const cotasDiff = newCotas - contract.cotas
    const differencePaid = currentPlan.aporte_value * cotasDiff
    const newAporteValue = currentPlan.aporte_value * newCotas + Number(contract.additional_aporte || 0)
    // Preserva o teto já contratado; só as cotas novas usam o teto atual do plano
    const newTotalCap = Number(contract.total_cap) + Number(currentPlan.total_cap) * cotasDiff
    const newWeeklyCap = currentPlan.weekly_cap * newCotas + Number(contract.additional_weekly_cap || 0)
    const newBonusBids = currentPlan.bonus_bids * newCotas + Math.floor(Number(contract.additional_bonus_bids || 0))

    await supabase.from('partner_upgrades').insert({
      partner_contract_id: contract.id,
      previous_plan_name: contract.plan_name,
      previous_aporte_value: contract.aporte_value,
      previous_weekly_cap: contract.weekly_cap,
      previous_total_cap: contract.total_cap,
      new_plan_name: contract.plan_name,
      new_aporte_value: newAporteValue,
      new_weekly_cap: newWeeklyCap,
      new_total_cap: newTotalCap,
      total_received_at_upgrade: contract.total_received,
      difference_paid: differencePaid,
      notes: `Upgrade de cotas: ${contract.cotas} → ${newCotas}. VeoPag TX: ${transactionId}`
    })

    await supabase
      .from('partner_contracts')
      .update({
        cotas: newCotas,
        aporte_value: newAporteValue,
        weekly_cap: newWeeklyCap,
        total_cap: newTotalCap,
        bonus_bids_received: newBonusBids,
        updated_at: new Date().toISOString()
      })
      .eq('id', contract.id)

    console.log('✅ Contract cotas upgraded:', contract.cotas, '→', newCotas)
  }

  return new Response('OK', { status: 200, headers: corsHeaders })
}

// ===== WITHDRAWAL CALLBACK =====
async function processWithdrawalCallback(supabase: any, isApproved: boolean, isRejected: boolean, externalId: string, transactionId: string) {
  const withdrawalId = externalId.replace('withdrawal:', '')
  console.log('💸 Processing WITHDRAWAL callback for:', withdrawalId)

  const { data: withdrawal } = await supabase
    .from('partner_withdrawals')
    .select('*')
    .eq('id', withdrawalId)
    .single()

  if (!withdrawal) {
    console.log('⚠️ Withdrawal not found:', withdrawalId)
    return new Response('OK', { status: 200, headers: corsHeaders })
  }

  // Idempotency: skip if already PAID
  if (withdrawal.status === 'PAID') {
    console.log('ℹ️ Withdrawal already PAID, skipping')
    return new Response('OK', { status: 200, headers: corsHeaders })
  }

  if (isApproved && withdrawal.status === 'APPROVED') {
    console.log('✅ Withdrawal confirmed by VeoPag webhook')

    const paymentDetails = withdrawal.payment_details as any
    await supabase
      .from('partner_withdrawals')
      .update({
        status: 'PAID',
        paid_at: new Date().toISOString(),
        payment_details: {
          ...paymentDetails,
          paid_via: 'veopag_webhook',
          veopag_transaction_id: transactionId,
          veopag_confirmed_at: new Date().toISOString()
        },
        updated_at: new Date().toISOString()
      })
      .eq('id', withdrawalId)

    // Update contract total_withdrawn
    const { data: contractData } = await supabase
      .from('partner_contracts')
      .select('total_withdrawn')
      .eq('id', withdrawal.partner_contract_id)
      .single()

    if (contractData) {
      await supabase
        .from('partner_contracts')
        .update({
          total_withdrawn: (contractData.total_withdrawn || 0) + withdrawal.amount,
          updated_at: new Date().toISOString()
        })
        .eq('id', withdrawal.partner_contract_id)
    }

    console.log('✅ Withdrawal marked as PAID via webhook')
  } else if (isRejected) {
    console.log('❌ Withdrawal rejected by VeoPag')
    // Don't change status - admin can retry
  }

  return new Response('OK', { status: 200, headers: corsHeaders })
}

// ===== PLAN UPGRADE =====
async function processUpgradePayment(supabase: any, isApproved: boolean, isRejected: boolean, externalId: string, transactionId: string) {
  const parts = externalId.split(':')
  if (parts.length !== 3) {
    console.error('❌ Invalid upgrade reference:', externalId)
    return new Response('Invalid reference', { status: 400, headers: corsHeaders })
  }

  const contractId = parts[1]
  const newPlanId = parts[2]

  const { data: contract } = await supabase
    .from('partner_contracts')
    .select('*')
    .eq('id', contractId)
    .single()

  if (!contract) {
    return new Response('Contract not found', { status: 404, headers: corsHeaders })
  }

  const { data: newPlan } = await supabase
    .from('partner_plans')
    .select('*')
    .eq('id', newPlanId)
    .single()

  if (!newPlan) {
    return new Response('Plan not found', { status: 404, headers: corsHeaders })
  }

  if (isApproved) {
    console.log('✅ Upgrade payment approved')

    const differencePaid = newPlan.aporte_value - (contract.aporte_value - Number(contract.additional_aporte || 0))

    await supabase.from('partner_upgrades').insert({
      partner_contract_id: contract.id,
      previous_plan_name: contract.plan_name,
      previous_aporte_value: contract.aporte_value,
      previous_weekly_cap: contract.weekly_cap,
      previous_total_cap: contract.total_cap,
      new_plan_name: newPlan.name,
      new_aporte_value: newPlan.aporte_value + Number(contract.additional_aporte || 0),
      new_weekly_cap: newPlan.weekly_cap + Number(contract.additional_weekly_cap || 0),
      new_total_cap: newPlan.total_cap + Number(contract.additional_total_cap || 0),
      total_received_at_upgrade: contract.total_received,
      difference_paid: differencePaid,
      notes: `VeoPag TX: ${transactionId}`
    })

    await supabase
      .from('partner_contracts')
      .update({
        plan_name: newPlan.name,
        cotas: 1,
        aporte_value: newPlan.aporte_value + Number(contract.additional_aporte || 0),
        weekly_cap: newPlan.weekly_cap + Number(contract.additional_weekly_cap || 0),
        total_cap: newPlan.total_cap + Number(contract.additional_total_cap || 0),
        updated_at: new Date().toISOString()
      })
      .eq('id', contract.id)

    console.log('✅ Contract upgraded:', contract.plan_name, '→', newPlan.name)
  }

  return new Response('OK', { status: 200, headers: corsHeaders })
}

// ===== REGULARIZATION PAYMENT =====
async function processRegularizationPayment(supabase: any, isApproved: boolean, isRejected: boolean, externalId: string) {
  const contractId = externalId.replace('regularize:', '')
  console.log('🔄 Processing REGULARIZATION payment for contract:', contractId)

  if (isApproved) {
    const { error } = await supabase
      .from('partner_contracts')
      .update({
        financial_status: 'paid',
        financial_status_note: 'Pagamento regularizado via PIX',
        financial_status_updated_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      })
      .eq('id', contractId)
      .neq('financial_status', 'paid')

    if (error) {
      console.error('❌ Regularization update failed:', error)
    } else {
      console.log('✅ Contract regularized successfully')
    }
  }

  return new Response('OK', { status: 200, headers: corsHeaders })
}

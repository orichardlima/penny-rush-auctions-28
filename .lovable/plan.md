# Integração CajuPay (PIX) junto com a MagenPay

## O que muda para você
- Em **Configurações → Gateway de Pagamento PIX** aparece a opção **CajuPay**, ao lado de VeoPag e MagenPay. O ADM escolhe a ativa. A troca vale só para novos pagamentos. Cobranças já abertas na MagenPay continuam sendo confirmadas por ela.
- Com a CajuPay ativa, compra de lances, ativação de plano, upgrade, regularização e pagamento de pedido de leilão geram o QR PIX pela CajuPay. As telas de pagamento continuam iguais.
- O pagamento é confirmado mesmo se a pessoa fechar a tela: a CajuPay avisa o sistema, e uma verificação automática no servidor confere a cada 2 minutos, por até 12 horas.
- Cada pagamento é creditado uma única vez, mesmo que o aviso chegue repetido.
- Saques continuam na VeoPag. A CajuPay fica só para recebimentos nesta etapa.
- A MagenPay, a VeoPag e as travas atuais não mudam.

## O que vou precisar de você
1. Criar no painel da CajuPay uma chave de API com o escopo **payments.write** e colar a chave pública e a secreta no formulário seguro que vou abrir.
2. Cadastrar no painel da CajuPay (API → Webhooks) o endereço que vou passar, com o evento `pix.payment.*`, e colar o segredo de assinatura no mesmo formulário.
3. Fazer um PIX real de R$ 2,00 (o mínimo da CajuPay) para conferir o fluxo completo.

## Detalhes técnicos
- Segredos: `CAJUPAY_API_KEY`, `CAJUPAY_API_SECRET`, `CAJUPAY_WEBHOOK_SECRET`. Ficam só nas funções do servidor e nunca no navegador.
- Nova tabela `cajupay_charges`, só para o servidor (service_role), com tipo/referência interna, valor em centavos, `payment_id` da CajuPay, status, tentativas e `confirmed_at`. Ela segue o modelo de `magenpay_charges`: dono autenticado na criação e confirmação atômica só pelo servidor.
- `_shared/cajupay-charge.ts`: `POST /api/payments/pix` com `Idempotency-Key` por cobrança, `consumer` (nome, CPF/CNPJ, e-mail, telefone E.164) e `partner_checkout_url` (obrigatório, origem pública fixa).
- `_shared/payment-router.ts`: novo ramo `cajupay` quando `active_gateway='cajupay'`. Ele devolve `gateway:'cajupay'`, `chargeId` e o EMV `pix_copy_paste`. O QR continua sendo gerado no navegador.
- Confirmação: `cajupay-confirm` reaproveita o mesmo pipeline por prefixo (`order:`, `upgrade:`, `regularize:` etc.) e registra em `payment_confirmations`, com bloqueio por `confirmed_at IS NULL`.
- Webhook `cajupay-webhook`: valida o HMAC `v1 = HMAC_SHA256(secret, ts + "." + raw_body)` com janela de 5 minutos e o `X-CajuPay-Event-Id`. **Ele não confia no corpo do aviso**: recarrega o status pela API (`GET /api/payments`) antes de confirmar. Assim fica valendo a regra de que avisos de provedor sem verificação não ativam contratos.
- Recuperação `cajupay-recover-payments`: cobranças `pending` com menos de 12 horas, `GET /api/payments?limit=100`, tentativas limitadas. É acionada quando uma cobrança entra na fila e para quando a fila esvazia, como na MagenPay.
- `under_review` deixa a cobrança em análise, sem crédito. `cancelled` encerra a cobrança.
- Telas: a checagem de status nos modais (`PixPaymentModal`, `OrderPixPaymentModal`, `PartnerPixPaymentModal`) ganha o ramo `cajupay-check-status`. A opção também entra no seletor de `SystemSettings.tsx`.
- Testes: assinatura HMAC (válida, inválida, vencida), idempotência da confirmação e roteamento por gateway.
- Regra nova no `AGENTS.md` e memória de integração da CajuPay.

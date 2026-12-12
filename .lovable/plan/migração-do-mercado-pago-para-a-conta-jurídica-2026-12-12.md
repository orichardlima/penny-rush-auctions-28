# Migração do Mercado Pago para a conta jurídica

## Objetivo
Usar a conta SHOW DE LANCES TECNOLOGIA LTDA (CNPJ 26.536.539/0001-53) sem alterar MagenPay, CajuPay, VeoPag, saques ou a estrutura atual de pagamentos.

## Etapas
1. Manter as duas conexões seguras: a antiga para o histórico e pendências; a nova para a conta jurídica. Nenhuma chave será exposta no navegador, código ou registros.
2. Identificar em cada cobrança qual conta a criou. As cobranças existentes ficam marcadas como antigas e continuam sendo consultadas com a conexão antiga até encerrarem.
3. Adicionar um modo de migração com três estados: conta antiga, teste restrito a uma conta de cliente e conta jurídica aprovada. O padrão continua sendo a conta antiga.
4. Fazer a criação do PIX, a consulta manual, o webhook e a recuperação automática usarem a conexão correta da cobrança, mantendo valor, referência, confirmação atômica e proteção contra duplicidade.
5. Confirmar a conta jurídica pela API do Mercado Pago e testar a seleção das conexões e a conciliação de cobranças antigas e novas.
6. Gerar um PIX real controlado somente para a conta de teste escolhida por Richard. Ele conferirá no banco o nome empresarial e o CNPJ antes de pagar.
7. Após o pagamento, verificar recebimento, webhook, confirmação automática, saldo e ausência de crédito duplicado. A liberação geral da conta jurídica só ocorrerá depois da aprovação explícita de Richard.

## Configuração no Mercado Pago
- Usar o Access Token de produção da aplicação vinculada à conta jurídica; a Public Key não é utilizada.
- Cadastrar uma chave PIX na conta jurídica, caso ainda não exista.
- Não é necessário cadastrar um webhook separado nem um segredo de assinatura: cada PIX já envia o endereço de notificação. O aviso é apenas um gatilho; o sistema consulta o pagamento diretamente na API antes de creditar.

## Detalhes técnicos
- Adicionar `connection_slot` a `mercadopago_charges`, com `legacy` como padrão, e configurações server-side para o modo de migração e a conta de teste.
- Selecionar `MERCADOPAGO_CONNECTION_KEY` ou `MERCADOPAGO_CONNECTION_KEY_1` apenas no backend, sem armazenar segredos no banco.
- Manter `mercadopago_apply_paid`, `payment_confirmations`, filas e telas atuais.
- Adicionar testes para roteamento por cobrança, modo de migração, valor/referência e idempotência.

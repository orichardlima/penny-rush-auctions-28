# Incidente de 17/12: dados financeiros adulterados

## O que foi confirmado no banco (somente leitura, nada alterado)

- Entre 10:25 e 18:00 (Brasília) de 17/12 foram criadas 119 contas de teste ("Probe", e-mails `joneltmp+...` e `i1548probe...`), com 117 contratos falsos, vários com data retroativa de 01/01/2025 e tetos de R$ 3 a 60 bilhões.
- 71 contratos de parceiros reais foram alterados hoje: 39 foram encerrados, 12 tiveram o aporte multiplicado (por exemplo R$ 25.000 virou R$ 5.000.000) e um contrato antigo de Josilene Alves dos Anjos ficou com teto e recebido de R$ 6 trilhões. O contrato de Richard Lima ficou com teto de R$ 1 bilhão.
- 4.973 repasses foram lançados hoje, somando R$ 7,4 trilhões. É esse valor que aparece em "Total Pago".
- 185 saques de hoje estão como "Aprovado" (R$ 7,4 trilhões), 68 deles em contas que não são de teste. Nenhum saque foi marcado como pago hoje.
- As contas de teste receberam 7.425.165 lances sem pagamento e deram 653 lances em leilões. Nenhuma arrematou produto.
- Há 120 bônus de indicação pendentes (R$ 25,5 milhões) gerados por esses contratos falsos.
- O registro de auditoria mostra ações feitas em nome da conta Administrador às 12:14–12:17 com justificativas de teste ("i1998 super-admin confirm..."): confirmação manual de compras e troca de e-mail e senha de uma conta.

## O que ainda não está comprovado

- Como o acesso de administrador foi obtido (senha ou sessão da conta Administrador, chave de serviço, ou falha em alguma função).
- Se foi um teste de segurança contratado ou um ataque.
- Se algum PIX saiu de fato pela VeoPag (o banco não mostra pagamento, mas o extrato precisa ser conferido).

## Etapa 1 — Contenção (imediata)

1. Não pagar nenhum saque até a conferência; suspender temporariamente novos saques de parceiros e afiliados.
2. Trocar a senha da conta Administrador e encerrar todas as sessões abertas dela; trocar também a senha do e-mail usado.
3. Bloquear as 119 contas de teste e a conta de Josilene (acessada hoje às 13:59) até confirmação com a titular.
4. Trocar a chave de serviço do backend e as chaves da VeoPag (feito pelo Richard nos painéis; eu indico onde).

## Etapa 2 — Preservar evidências

- Copiar para tabelas de arquivo os contratos, repasses, saques, lotes de lances, bônus e registros de auditoria de 17/12, antes de qualquer correção.
- Coletar os registros de acesso do backend (logins, chamadas de funções, banco) do período.

## Etapa 3 — Achar a porta de entrada

- Cruzar os registros de acesso com os horários das alterações.
- Revisar as funções que alteram contratos e estão abertas a quem não é administrador (`recalc_partner_contract_totals`, `reverse_orphan_binary_points`, `ensure_partner_referral_bonuses`, `partner_request_withdrawal`) e as funções administrativas do servidor.
- Verificar se a checagem de administrador pode ser contornada.

## Etapa 4 — Restaurar os dados

- Restaurar os 71 contratos reais ao estado anterior às 10:00 de 17/12, usando a cópia de segurança do backend como referência, sem sobrescrever pagamentos legítimos feitos depois.
- Cancelar os saques e repasses falsos, os bônus pendentes gerados por eles e zerar os lances criados sem pagamento.
- Conferir os leilões em que as contas de teste deram lances.
- Tudo por correção auditada, com conferência dos totais antes e depois.

## Etapa 5 — Fechar a falha e testar

- Corrigir a causa encontrada na Etapa 3 e restringir as funções expostas.
- Adicionar teste automatizado para a falha e alerta para valores fora do padrão (teto ou aporte acima do plano).

## Detalhes técnicos

- Escritas em `partner_contracts` só passam por RLS com `is_admin_user(auth.uid())` (lê `profiles.is_admin`), por função SECURITY DEFINER ou por chave de serviço.
- Motivo de encerramento gravado em contratos reais: "i2414 reparent prep: free idx_partner_contracts_active_user".
- Perfis Administrador (`c793d66c…`, `a2e6092e…`) com `updated_at` 13:30:48 UTC, cinco minutos após a criação da primeira conta de teste.
- Limites mantidos: nenhuma mudança em regras de leilão, cronômetro ou gateways além da troca de chaves.

# Acesso do Diretor Financeiro

## O que muda para você
- Você continua como administrador-geral e vê tudo. Nada muda no seu acesso.
- Vai existir um novo perfil, **Diretor Financeiro**. Você escolhe quem recebe esse perfil.
- Quando o diretor entra, ele vê um painel só com:
  - **Financeiro**: entradas, receita e consumo de lances.
  - **Saques e repasses**: saques de parceiros e afiliados, repasses semanais e comprovantes. Ele pode **aprovar ou recusar saques**.
  - **Compras e pedidos**: compras de lances e pedidos de leilões.
  - **Contratos (só valores)**: aporte, recebido e teto, apenas para leitura.
- Ele não vê leilões, usuários, bots, configurações, templates, downloads nem auditoria geral. Também não acessa "Acessar como parceiro".
- Ele não pode alterar saldos, contratos, planos, taxas, créditos manuais, nem fazer upgrades ou saques de emergência.
- Cada aprovação ou recusa dele fica registrada na auditoria com o nome dele.

## Como você dá o acesso
1. O diretor cria uma conta normal no site.
2. Na aba **Usuários** do seu painel, você marca o perfil "Diretor Financeiro" na conta dele, ou remove quando quiser.

## Etapas
1. Criar a tabela de perfis de acesso (separada do cadastro) e a verificação de "é diretor financeiro".
2. Liberar ao diretor a leitura só das tabelas financeiras dessas áreas, sem permissão de alteração.
3. Permitir que a aprovação e a recusa de saques aceitem o diretor, registrando quem fez. As demais ações continuam só para administrador.
4. Criar a tela do diretor com as quatro abas, reaproveitando as telas atuais em modo leitura e escondendo os botões de edição.
5. Na aba Usuários, adicionar a opção de dar ou tirar o perfil.
6. Testar com uma conta de diretor: ele vê só as quatro áreas, consegue aprovar um saque e é bloqueado ao tentar editar um contrato ou saldo.

## Detalhes técnicos
- Novo enum `app_role` ('admin','finance_director') e tabela `public.user_roles`, com função SECURITY DEFINER `has_role`. Escrita só pelo admin, via RPC. O `profiles.is_admin` atual continua valendo para o admin-geral.
- `is_finance_reader()` = is_admin OR has_role finance_director. As novas políticas SELECT (to authenticated) ficam em `partner_withdrawals`, `affiliate_withdrawals`, `partner_payouts`, `partner_withdrawal_receipts`, `bid_purchases`, `orders`, `partner_contracts` (somente leitura) e nas views/RPCs financeiras usadas pelo Financeiro. Não há políticas de escrita novas.
- `process-partner-withdrawal` e o fluxo de saque de afiliado passam a aceitar `finance_director` apenas nas ações approve/reject, com auditoria em `admin_audit_log` (actor = diretor). Saque de emergência, ajuste de saldo e as demais RPCs administrativas continuam só com `is_admin`.
- Frontend: hook `useStaffRole`. No `Dashboard`, o diretor cai em `FinanceDirectorDashboard`, com 4 abas e uma prop `readOnly` nas telas reaproveitadas. As rotas `/admin/*` continuam bloqueadas para ele.
- Antes de executar: mapear todas as RPCs e tabelas que essas quatro telas leem, para não liberar nada além disso.

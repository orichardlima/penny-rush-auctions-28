# Comissões dos influencers configuradas pelo gerente

## O que vai mudar
- Na lista **Meus Influencers**, cada influencer terá uma ação **Configurar comissões**.
- O gerente poderá definir separadamente a comissão da **primeira compra** e das **recompras** daquele influencer.
- Enquanto não houver resposta diferente, os limites serão **0% a 80% na primeira compra** e **0% a 20% na recompra**. Novos influencers continuam começando com as taxas gerais atuais de **40% e 10%**.
- A lista e os detalhes mostrarão as taxas vigentes de cada influencer.
- A alteração valerá somente para compras futuras. Comissões, saldos, saques e pagamentos já registrados não serão alterados.
- O override do gerente e as regras dos demais afiliados continuam iguais.

## Segurança e registros
- Uma função segura no banco confirmará que o usuário conectado é um gerente ativo e que o influencer pertence à rede dele.
- Somente essa função poderá fazer a alteração pelo gerente; o influencer não poderá editar a própria taxa.
- Cada alteração registrará taxas anteriores e novas, autor, data e influencer na auditoria já existente.

## Verificação
- Testar limites, rejeição de taxas inválidas e cálculo de primeira compra/recompra.
- Testar que um gerente não consegue alterar influencer de outro gerente e que uma conta comum não consegue usar a função.
- Conferir que os caminhos de pagamento continuam usando as taxas individuais e que nenhum registro financeiro histórico mudou.
- Validar o build e informar caso não seja possível testar a tela com uma sessão real de gerente.

## Detalhes técnicos
- Reutilizar `affiliates.commission_rate` e `affiliates.repurchase_commission_rate`, já consumidos pelas rotinas de comissão.
- Criar uma RPC autenticada para a alteração e ampliar `get_manager_influencer_metrics` com as duas taxas.
- Adicionar um diálogo de edição e a ação correspondente em `ManagerInfluencersTab`.

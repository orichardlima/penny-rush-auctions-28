# Mostrar contas Demo na Rede de Equipe do patrocinador

## O problema
Na aba **Expansão por Equipes**, a lista "Minhas equipes" só mostra as equipes que já geraram pontos. A conta Demo nunca gera pontos, então a equipe dela fica de fora, mesmo estando cadastrada na rede. É o caso da Elvira, que já está no 1º nível da equipe de Oberdan.

## O que vai mudar
- A lista "Minhas equipes" passa a mostrar também as equipes sem pontos, como as de contas Demo, com **0 pts**.
- Ao abrir uma dessas equipes, os membros aparecem normalmente, sem nenhuma mudança na tela.

## O que NÃO muda
- Conta Demo continua sem gerar pontos, repasses ou bônus.
- O card **"Equipes"** do topo, o VQE, o bônus estimado, os fechamentos e a graduação do Plano de Carreira ficam como estão. Esses números contam só equipes com pontos, e as contas Demo continuam fora deles.
- Nenhum saldo, pagamento, contrato ou registro é alterado.

## Detalhes técnicos
- Apenas a função `expansion_get_partner_teams` muda: as equipes de `expansion_team_balances` passam a ser unidas às raízes distintas de `expansion_team_memberships` (com `ancestor_user_id = _user_id` e `effective_to IS NULL`) que não têm saldo, todas com 0 pontos, `share_pct` 0 e `is_largest` false.
- `expansion_team_balances`, `expansion_compute_week` e o fechamento continuam iguais.
- A permissão de execução atual da função é mantida.
- Teste: chamar a função como Oberdan e confirmar que a equipe da Elvira aparece com 0 pts.

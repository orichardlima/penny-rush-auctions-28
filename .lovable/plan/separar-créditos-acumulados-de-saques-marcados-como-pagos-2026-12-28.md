# Separar créditos acumulados de saques marcados como pagos

## Objetivo

Deixar claro, na tela do parceiro, que o acumulado do contrato e os saques marcados como pagos são informações diferentes, sem apresentar nenhum dos dois como comprovação de dinheiro recebido no banco.

## Estado atual confirmado

- O cartão “Total Recebido” de `PartnerDashboard` mostra `displayReceived`, que usa `contract.total_received` nos contratos normais e a soma dos repasses de exibição nos contratos Demo.
- O texto “recebido” também aparece no progresso até o teto, e o histórico de repasses usa “Valor Recebido”.
- O campo `partner_contracts.total_withdrawn` não representa o total bruto de todos os saques pagos: na conta analisada, ele está em R$ 19.285,00, enquanto os nove saques `PAID` somam R$ 20.884,00 brutos e R$ 20.110,25 líquidos. A diferença inclui R$ 1.599,00 de bônus de rede, que não integra esse campo do contrato.

## Alterações propostas

### 1. Cartões do painel do parceiro

Em `src/components/Partner/PartnerDashboard.tsx`:

- Renomear “Total Recebido” para “Créditos Acumulados no Contrato”, mantendo o mesmo valor e o mesmo cálculo de percentual do aporte.
- Acrescentar um cartão “Saques Marcados como Pagos”, ao lado dos cartões financeiros existentes, contendo:
  - valor bruto somado dos saques com status `PAID`;
  - quantidade de saques nesse status;
  - valor líquido registrado após as taxas;
  - aviso curto: “Registro na plataforma; não comprova recebimento bancário.”
- Ajustar apenas a grade desses cartões para acomodar o novo item sem quebrar a leitura em telas menores, preservando cores, tipografia e identidade visual.
- Exibir carregamento ou indisponibilidade quando a consulta dos saques ainda estiver em andamento ou falhar, sem mostrar zero como se fosse um total confirmado.

### 2. Textos dos mesmos valores

- No progresso até o teto, trocar “recebido” por “em créditos acumulados”.
- No histórico de repasses, trocar “Valor Recebido” por “Valor Creditado” e “Pago em” por “Creditado em”.
- No histórico de saques, trocar “Líquido (recebido)” por “Valor Líquido Registrado” e “Pago em” por “Marcado como pago em”.

### 3. Fonte e cálculo dos saques pagos

- Criar `src/lib/partnerWithdrawalTotals.ts` com uma função pura que receba os saques do contrato e devolva quantidade, bruto e líquido somente dos registros `PAID`.
- O líquido usará `net_amount` quando existir; registros antigos sem esse campo usarão `amount`, como já ocorre no histórico.
- Em `PartnerDashboard`, consultar `partner_withdrawals` pelo `partner_contract_id`, selecionando apenas `status`, `amount` e `net_amount`, e usar a função para montar o cartão.
- Não usar `contract.total_withdrawn` para esse novo cartão, pois ele exclui a parte de bônus de rede e não equivale ao total dos saques pagos.
- Manter intacta a lógica de contratos Demo, o acumulado usado no teto, os saldos e todas as consultas já existentes.

## Testes e verificação

- Adicionar `e2e/partner-withdrawal-totals.spec.ts`, seguindo os testes existentes de totais, para comprovar que:
  - apenas saques `PAID` entram no total;
  - `PENDING`, `APPROVED` e `REJECTED` ficam de fora;
  - o líquido usa `net_amount` e tem fallback para `amount`;
  - uma lista vazia resulta em zero.
- Conferir na prévia, com dados simulados e sem escrita no banco, um contrato com créditos acumulados diferentes dos saques pagos, verificando os dois cartões, os textos e a ausência da expressão “recebido no banco”.
- Repetir a verificação em largura de celular e desktop e conferir o resultado da compilação.

## Fora do escopo

- Nenhuma alteração em contratos, repasses, saques, taxas, saldos, tetos, pagamentos PIX, banco de dados, funções do Supabase ou regras financeiras.
- Nenhuma correção retroativa dos valores encontrados e nenhuma afirmação de que um saque marcado como pago foi efetivamente recebido no banco.
- Nenhuma publicação automática.

# Retomada completa: ADM, saques e fechamentos automáticos

## Situação conferida agora (20/12, 02:36 UTC)

- Funções do ADM: já liberadas (trava do incidente desligada), todas exigindo o autenticador.
- Saques gerais: desligados (`withdrawals_enabled = false`). Regra atual: segunda-feira, das 8h às 14h, taxa de 5%, mínimo de R$ 100.
- Fechamentos automáticos: 9 agendamentos pausados (repasses semanais, carreira/expansão e desempenho).
- Contratos: 121 ativos, 15 encerrados, 1 suspenso.
- Saques: 1 aprovado aguardando pagamento (R$ 7.612,00); 108 pagos.
- Administradores: 1, com 1 autenticador verificado.
- Próximo fechamento de repasses, se religado: domingo 20/12 às 23:05 (Brasília), referente à semana de 14 a 20/12. Próxima janela de saques: segunda 21/12, 8h.

## Objetivo

Religar saques e fechamentos com conferência prévia e simulação, sem pagar nada indevido referente à semana do ataque. Nenhuma regra de remuneração muda.

## Etapas

### 1. Conferência antes de religar (somente leitura)
- Repetir as 7 conferências da restauração e as 16 de acesso; qualquer falha interrompe a retomada.
- Reconferir extratos: contrato a contrato (recebido = soma dos repasses pagos) e carteira a carteira de bônus.
- Confirmar que nenhuma semana anterior ficou sem fechamento e que não existe repasse já gravado para a semana de 14 a 20/12.
- Confirmar zero sessões nas contas bloqueadas e nenhuma conta de teste nova desde 18/12.
- Conferir o saque aprovado de R$ 7.612,00 (titular, chave e origem).

### 2. Simulação do fechamento semanal (sem gravar)
- Calcular, por contrato, o repasse da semana de 14 a 20/12 com as mesmas regras do fechamento automático, em transação desfeita.
- Entregar a lista em Arquivos: contrato, parceiro (mascarado), plano, aporte, valor, e marcação dos casos fora do padrão.
- Casos que a simulação deve destacar:
  - 31 contratos encerrados indevidamente em 17/12 e reabertos em 18/12;
  - confirmações de divulgação da semana (as 188 falsas foram removidas; parceiros podem não ter conseguido confirmar em 17 e 18/12);
  - 5 contratos ativos sem titular;
  - contratos de contas bloqueadas.
- Mesma simulação para carreira/expansão e desempenho.

### 3. Tratamento padrão dos casos pendentes (ajustável por você)
- 5 contratos sem titular: ficam fora dos repasses até você decidir o destino (ninguém pode sacar esse valor hoje).
- 1.000 pontos de carreira criados no ataque (contrato `f02ddc7a`): ficam fora do fechamento de carreira até você decidir.
- Contas bloqueadas ou com login impedido: sem repasse e sem saque.
- Dias 17 e 18/12 sem confirmação de divulgação: a simulação mostra o valor com e sem a parcela condicionada, para você escolher.

### 4. Proteções mínimas nos saques antes de reabrir
Do plano de 8 medidas já apresentado, aplicar as que evitam repetir o ataque:
- pedido de saque recusado para conta bloqueada, com login impedido ou carteira suspensa;
- chave PIX e nome do recebedor não podem ser alterados depois do pedido;
- chave PIX já usada por outra conta gera alerta e segura o saque para análise;
- registro de auditoria da marcação "pago" feito no servidor, na mesma operação.
As demais medidas ficam como opcionais.

### 5. Religar em ordem
1. Fechamento de repasses (`partner-weekly-payouts`) — a tempo do domingo 23:05, somente se as etapas 1 e 2 fecharem.
2. Carreira/expansão (6 agendamentos) e desempenho (1) — depois de conferido o resultado do item anterior.
3. Saques gerais (`withdrawals_enabled = true`) — na janela de segunda, depois de conferidos os saldos gerados.
Cada passo fica registrado em auditoria com sua autorização.

### 6. Conferência depois de cada passo
- Um repasse por contrato na semana, sem duplicidade; totais iguais aos da simulação.
- Saldos disponíveis iguais a recebido menos sacado menos reservado.
- Primeiros pedidos de saque acompanhados: valor, taxa, chave e titular.
- Se algo divergir, o passo é pausado de novo e você é avisado; nada é apagado.

### 7. Registro
- Atualizar as pendências e a memória do incidente; relatório curto em Arquivos com a simulação e o resultado.

## O que não muda
- Regras de remuneração, taxas, dias e horários de saque.
- Leilões, lances, pagamentos PIX de entrada.
- Autenticador obrigatório para ADM e diretor financeiro.
- Contas suspeitas continuam bloqueadas; evidências do incidente intactas.
- Nenhum PIX é enviado por mim; pagamentos seguem aprovados e pagos por você.

## Riscos
- Se a conferência ou a simulação não fecharem até domingo 23:05, o fechamento de repasses é feito manualmente depois, para a mesma semana, em vez de rodar sem conferência.
- Os registros de requisições do servidor continuam indisponíveis; a vigilância depende dos dados do banco.

## Detalhes técnicos
- Reativação por `cron.alter_job(active := true)` nos 9 agendamentos; `partner-weekly-payouts` segue chamado com bilhete interno de uso único.
- `withdrawals_enabled` alterado em `system_settings` com auditoria.
- Proteções da etapa 4 em `partner_request_withdrawal` e por gatilho em `partner_withdrawals`; auditoria da marcação manual movida para o banco; testes em `supabase/tests`.
- Simulações via função existente de fechamento em transação com ROLLBACK; sem chamada a provedores de pagamento.
- Exclusões da etapa 3 aplicadas como filtro explícito e auditado, sem alterar contratos.

## Ideias opcionais
- Limite diário de valor por saque e intervalo mínimo entre pedidos.
- Aviso por e-mail ao parceiro a cada pedido de saque.
- Unificar o cálculo de repasse usado pela prévia do painel e pelo fechamento.

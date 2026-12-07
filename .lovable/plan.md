# Converter parceiros ativados sem investimento em conta Demo

## Levantamento (somente leitura)
Encontrei 68 contratos ativos, não Demo, sem nenhuma cobrança PIX de plano confirmada no sistema. Atenção: essa lista também pode incluir quem pagou por outro caminho (ativação com saldo de patrocinador, pagamentos antigos antes do registro de cobranças, ou contas de teste). Por isso, nada será convertido automaticamente: você confirma os nomes.

Destaques da lista: Richard Lima, Administrador, Teste de saldo, Teste de Saldo 2, Operação Rio, SIMARA (Diamond 3), Angelo, Ariane Vaz (3 cotas), Rubem Pacheco (2 cotas), DNGG MARKETING, além de vários START/Legend/Diamond de jan a nov/2026. A lista completa (nome, plano, cotas, aporte, data) será enviada para sua escolha antes da execução.

## O que acontece com cada conta escolhida
1. O contrato passa a ser marcado como Demo (mesma marcação já usada hoje).
2. A partir daí: não gera repasses semanais, não gera pontos na rede, não gera bônus de indicação nem de equipe para ninguém acima dela.
3. Continua posicionada na rede e visível para o patrocinador (como Elvira hoje), com 0 pontos.
4. Registro de auditoria com data, motivo ("ativado sem investimento") e aprovação do ADM.

## O que NÃO muda sem nova aprovação sua
- Saldos já creditados, repasses já pagos, saques e bônus já gerados permanecem como estão.
- Pontos já propagados para a rede acima continuam registrados.
Após a conversão, apresento um relatório por conta com esses valores históricos (repasses recebidos, saldo disponível, pontos enviados à rede, bônus gerados a patrocinadores) para você decidir se algo deve ser estornado.

## Detalhes técnicos
- Atualização `partner_contracts.is_demo = true` apenas nos IDs confirmados, via ação administrativa com registro em `admin_audit_log`.
- Verificar antes que os fluxos de repasse, `expansion_points_ledger`, bônus de indicação/equipe e Cofre Fúria ignoram `is_demo` em eventos futuros; ajustar qualquer caminho que não ignore.
- Pendentes ainda não liberados (bônus PENDING, repasses do fechamento em aberto) ligados a essas contas: listados no relatório, sem cancelamento automático.

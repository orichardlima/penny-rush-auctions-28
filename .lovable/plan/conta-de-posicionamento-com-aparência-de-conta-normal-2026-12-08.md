# Conta de posicionamento com aparência de conta normal

## Minha sugestão
Mostrar os repasses só como **valores de exibição**, calculados na hora com a mesma configuração diária usada para os parceiros normais. Esses valores não são gravados como repasse e não entram em saldo, teto, saque, pontos ou relatórios financeiros do ADM. Assim, a tela fica igual à de um parceiro normal, e o dinheiro continua protegido.

Gravar repasses "falsos" no banco seria mais arriscado: eles poderiam entrar em totais do ADM, fechamentos ou saques por engano.

## O que o parceiro vai ver
- Não aparece a palavra "Demo" nem o cadeado: saem "Valores abaixo são simulados — conta Demo", "Progresso simulado — conta Demo", o ícone ao lado do plano e o texto de transparência apagada dos cards.
- Os cards Total Recebido, Falta para o Teto e Progresso até o Teto passam a usar os repasses de exibição.
- Na Semana em Andamento, o valor de cada dia aparece no fechamento diário, como acontece com os outros parceiros, junto com a regra de desbloqueio pela Central de Anúncios.
- O Histórico de Repasses mostra as semanas desde o início do contrato, com Total de Semanas, Total Creditado e Média por Semana.

## Saques
- Saem "Saques desativados" e "conta de demonstração".
- O saldo disponível para saque mostra só o que vem da rede: bônus de indicação, bônus de equipe e outros ganhos de rede.
- A opção de sacar repasses não aparece, ou aparece com R$ 0,00 disponível. O banco continua recusando saque de repasse nessas contas, mesmo que alguém tente pelo navegador.

## O que não muda
- Nenhum registro de repasse, saldo, dívida, ponto ou saque é criado ou alterado.
- As 41 contas convertidas e a dívida de R$ 12.139,18 continuam como estão.
- O painel do ADM continua mostrando que a conta é Demo, e o filtro, os totais e a auditoria continuam iguais.

## Detalhes técnicos
- Uma nova RPC somente leitura, `partner_get_display_payouts(contract_id)`, valida se `auth.uid()` é dono do contrato. Ela calcula os repasses por dia e semana a partir de `daily_revenue_config`, com a mesma fórmula da prévia diária (base, percentual, multiplicador por anúncios e limite semanal), limitada ao teto. Ela não escreve nada.
- No `PartnerDashboard.tsx`, quando `is_demo` for verdadeiro, os cards, a prévia semanal e o histórico usam essa RPC. Saem as marcações visuais de Demo.
- Na aba Saques, a origem Repasses fica com R$ 0 para Demo. A validação atual de `partner_request_withdrawal` continua sendo a proteção real e será confirmada por teste.
- Um teste SQL vai confirmar que a RPC não altera `partner_payouts` nem `partner_contracts` e recusa contrato de outro usuário.

## Ponto de atenção
Mostrar ganhos que a pessoa não pode sacar, para convencer prospectos, pode criar reclamação ou questionamento legal, se o prospecto entrar esperando esses repasses. Recomendo deixar claro no contrato da conta de posicionamento que os repasses exibidos são apenas ilustrativos.

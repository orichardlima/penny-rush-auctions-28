# Comprar planos adicionais mantendo o plano atual

## Objetivo
Permitir selecionar qualquer plano disponível como compra adicional, inclusive um plano menor, mantendo o plano atual e preservando os créditos anteriores. Exemplo: manter R$ 100 mil e adquirir Diamond de R$ 25 mil, somando R$ 125 mil na carteira. Manter também o upgrade tradicional para um plano maior. O plano adicional define o valor comprado; os ganhos, limites e benefícios seguem as proporções do plano maior atual, conforme confirmado por Richard.

## Situação verificada
- A compra normal em `partner-payment` recusa quem já tem contrato ativo.
- O aumento existente permite trocar para plano de maior valor ou adicionar cotas inteiras; o cálculo usa o valor-base de cada cota.
- Diamond 2 tem cota de R$ 100 mil e Diamond 3 de R$ 150 mil. Ambos têm teto equivalente a duas vezes o aporte e limite semanal de 2,5% nas configurações consultadas.
- O aumento é bloqueado ao atingir 80% do teto de ganhos atual.
- As prévias do parceiro e do administrador consultam o histórico de `partner_upgrades` para identificar valores por data.
- A função de propagação de pontos consultada arredonda o aporte para cotas inteiras. Ela também referencia `binary_points`, coluna que a consulta aos planos recusou. Validar o caminho efetivamente usado antes de adaptar os pontos do acréscimo; não pressupor que esse caminho funciona hoje.

## Experiência do parceiro
1. Acrescentar a opção **Adicionar plano** junto às opções de aumento do contrato, sem remover as existentes.
2. Exibir os planos ativos disponíveis para compra adicional, inclusive os menores que o atual, com seleção de cotas do plano escolhido conforme seus limites. Não oferecer aporte livre nesta proposta.
3. Mostrar antes do pagamento: plano atual, plano adicional escolhido, cotas compradas, aporte atual, valor adicional, novo aporte, aumento do teto, novo teto e novo limite semanal. Explicar que a compra não substitui o plano atual e que seus ganhos seguem o plano atual, não o plano adicional. Créditos anteriores permanecem contabilizados.
4. Cobrar somente o valor adicional por PIX. Atualizar o contrato apenas depois da confirmação autenticada do pagamento.
5. Mostrar o acréscimo no histórico e atualizar os indicadores do mesmo contrato, sem criar outro contrato nem mudar a posição na rede.

## Regras financeiras
- Usar as proporções do plano atual para o novo valor; não aplicar as regras do Diamond de R$ 25 mil a um contrato Diamond 2 ou Diamond 3.
- Valor adicional = preço do plano escolhido × quantidade de cotas desse plano. Não cobrar a diferença entre o plano maior e o menor.
- Novo aporte = aporte anterior + valor adicional.
- O nome e as cotas do plano atual não são substituídos pelas cotas do plano adicional; a compra adicional fica identificada separadamente no histórico.
- Aumento do teto = valor adicional × (teto-base do plano ÷ aporte-base do plano).
- Novo teto = teto anterior + aumento do teto. Preservar tetos históricos, sem recalculá-los retroativamente.
- Novo limite semanal = limite anterior + valor adicional × (limite semanal-base do plano ÷ aporte-base do plano).
- Preservar créditos acumulados, saldos, saques e repasses anteriores. O novo aporte não é saldo disponível para saque.
- Manter a exigência de contrato ativo e a trava de 80%, verificadas sobre o contrato antes do acréscimo. Preservar bloqueios de conta e as exceções Demo existentes.
- Respeitar o máximo financeiro do plano, equivalente ao aporte-base multiplicado pelo máximo de cotas. Não aumentar esse máximo nesta tarefa.
- Bônus de indicação, lances e pontos do novo aporte seguem as proporções do plano e as regras existentes de elegibilidade, apenas sobre o adicional e sem duplicidade. Não aumentar automaticamente o teto especial do Bônus de Equipe do Diamond 3.

### Exemplos com as configurações atuais
Para um Diamond 2 de R$ 100 mil com teto de R$ 200 mil e limite semanal de R$ 2.500, ao comprar um Diamond de R$ 25 mil:
- PIX adicional: R$ 25 mil.
- Novo aporte: R$ 125 mil.
- Novo teto: R$ 250 mil.
- Novo limite semanal: R$ 3.125.
- Plano atual: permanece Diamond 2; o Diamond comprado aparece como adicional.

Para um contrato de R$ 300 mil com teto de R$ 600 mil e limite semanal de R$ 7.500:
- PIX adicional: R$ 50 mil.
- Novo aporte: R$ 350 mil.
- Novo teto: R$ 700 mil.
- Novo limite semanal: R$ 8.750.
- Créditos já acumulados: mantidos integralmente.

Se o contrato tiver teto histórico diferente, somar R$ 100 mil ao teto existente, em vez de substituir por R$ 700 mil. O limite semanal é um limite, não promessa de repasse fixo.

## Implementação, em ordem
1. Verificar os caminhos efetivos de confirmação, pontos, bônus, repasses, documentos contratuais e upgrades posteriores. Consultar os tipos, permissões e rotinas do banco antes de decidir as alterações necessárias.
2. Criar cálculo específico de acréscimo e representação separada do aporte adicional, mantendo as cotas inteiras existentes. Não arredondar R$ 350 mil para três ou quatro cotas. Adaptar apenas os caminhos que precisam reconhecer esse adicional, inclusive um futuro aumento de cotas, para não sobrescrever o aporte já comprado.
3. Persistir a solicitação com contrato, titular, plano adicional escolhido, quantidade comprada, valor adicional, valores anteriores e novos, proporções usadas, referência da cobrança e estado de confirmação. Validar plano ativo e quantidade inteira permitida. Congelar as condições da compra para que mudanças posteriores na configuração não alterem uma cobrança já emitida. Calcular e validar tudo no servidor, identificando o titular pela sessão, nunca por um identificador enviado pelo navegador.
4. Integrar a cobrança ao roteador PIX existente com uma operação própria de acréscimo. Preservar provedores, seleção de contas, recuperação e assinaturas existentes. Confirmar por operação atômica, restrita ao serviço, registrada em `payment_confirmations`: uma cobrança só pode produzir um acréscimo.
5. Registrar o aumento em `partner_upgrades` com os valores antes/depois. Atualizar aporte, limites e benefícios na mesma transação, verificando concorrência com outros aumentos e encerramento. Não reaproveitar o processamento antigo de cotas com números fracionários.
6. Adaptar a propagação dos benefícios do adicional sem arredondá-lo a cotas inteiras. Valores monetários usam centavos; benefícios indivisíveis precisam de cálculo acumulado que não gere crédito extra por dividir compras em várias operações.
7. Incluir a seleção de qualquer plano disponível e a confirmação na tela do parceiro, em opção separada do upgrade tradicional. Listar os adicionais adquiridos e apresentar a soma na carteira do contrato. Adaptar o histórico e os documentos apresentados para refletir o aumento sem refazer contratos antigos. Preservar o upgrade tradicional e impedir que um upgrade posterior apague ou desconte os adicionais já pagos.
8. Conferir prévias do parceiro, do administrador e fechamento semanal para que reconheçam o adicional a partir da confirmação, sem recalcular períodos já fechados. Manter os modos existentes; não centralizar nem reformular o sistema completo de repasses nesta tarefa. Informar diferenças remanescentes entre estimativas e fechamento.

## Segurança e preservação
- Novas tabelas e funções fechadas por padrão, com permissões explícitas; parceiro acessa apenas suas próprias solicitações, e não escreve diretamente em contratos.
- Pagamento pendente, recusado, sem assinatura válida ou de outro titular não altera o contrato.
- Repetir callback, recuperação ou tentativa de confirmação não duplica aporte, bônus ou pontos.
- Preservar MFA da equipe, travas do incidente, evidências, regras de saque e separação entre créditos e saques.
- Não corrigir contratos históricos nem executar pagamentos reais como teste.

## Verificação
- Testar R$ 100 mil + Diamond de R$ 25 mil = R$ 125 mil, com teto de R$ 250 mil e limite semanal de R$ 3.125, sem trocar o plano Diamond 2.
- Testar R$ 100 mil + duas cotas Diamond = R$ 150 mil, cobrando somente R$ 50 mil.
- Testar seleção de planos menores, iguais e maiores como adicionais, respeitando elegibilidade e máximos; o upgrade tradicional continua sendo uma operação distinta.
- Testar R$ 300 mil + R$ 50 mil = R$ 350 mil para Diamond 2 e Diamond 3, com os limites acima e créditos anteriores intactos.
- Testar teto histórico diferente, máximo do plano, valores inválidos, contrato inativo, conta bloqueada e trava exatamente em 80%.
- Testar confirmação duplicada, ausência de pagamento, titular diferente, alteração concorrente e novo aumento após um acréscimo.
- Testar pontos, bônus e lances proporcionais, inclusive compras divididas e exclusão Demo.
- Testar acréscimo no meio da semana sem aumentar repasses anteriores ou semanas fechadas; comparar as três formas de cálculo afetadas.
- Exercitar a tela em navegador com pagamentos simulados, incluindo celular; executar os testes do projeto e conferir a compilação antes da entrega.

## Fora do escopo
Segundo contrato simultâneo, troca de plano automática, mudança de percentuais, aumento dos máximos dos planos, reforma geral de repasses, movimentação de saldos históricos ou liberação de travas financeiras.

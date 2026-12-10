# Painel do Diretor Financeiro — mais didático e com filtros

## O que muda para o diretor

**1. Topo com resumo do dia (sempre visível)**
- Cartões: "A pagar hoje" (saques aprovados ainda não pagos), "Aguardando análise", "Pago no período", "Entradas PIX no período".
- Cada cartão com uma frase curta explicando o que significa e clique que leva à lista já filtrada.

**2. Filtros em todas as abas**
- Período: Hoje, 7 dias, 30 dias, Este mês, Personalizado.
- Busca por nome, e-mail, CPF/CNPJ ou chave PIX.
- Status em português (Pendente, Aprovado, Pago, Recusado, Cancelado) com cores: amarelo, azul, verde, vermelho, cinza.
- Faixa de valor (mínimo/máximo) e botão "Limpar filtros".
- Linha de total no topo de cada lista (quantidade, valor bruto, líquido), respeitando os filtros.

**3. Saques mais claros**
- Status traduzidos (hoje aparece APPROVED/PAID em inglês).
- Separação por abas internas: "Para analisar", "Aprovados a pagar", "Pagos", "Recusados".
- Recusa em janela própria (botão "Recusar" abre caixa com motivo), em vez do campo solto em cada linha.
- Botão "Detalhes" mostrando a origem do valor: repasses, bônus de indicação, bônus de equipe, taxa e líquido.
- Alerta visual quando o titular do PIX não bate com o nome do cadastro (regra dos Termos).
- Paginação (25 por página).

**4. Aba Financeiro com gráficos simples**
- Entradas x saídas por dia/semana no período escolhido.
- Divisão das entradas: compras de lances, ativações de planos, upgrades, pedidos.

**5. Exportar**
- Botão "Exportar planilha (CSV)" em cada lista, com os filtros aplicados.

**6. Ajuda**
- Ícone "?" ao lado de cada título com explicação curta (ex.: "Líquido = valor após a taxa de saque").

## O que não muda
- Permissões do diretor: só vê números e aprova/recusa saques; nada de saldos, contratos ou configurações.
- Nenhum valor, status ou regra financeira é alterado. Auditoria das ações continua igual.

## Detalhes técnicos
- Arquivo principal: `src/components/Finance/FinanceDirectorDashboard.tsx`, dividido em componentes por aba.
- Filtros/totais/tradução de status em funções puras (`src/lib/financeDirectorFilters.ts`) com testes.
- Filtragem no navegador sobre as listas atuais das RPCs `finance_list_*`; se o volume exigir, adicionar parâmetros de período/status às RPCs (mesmas checagens de papel).
- Origem do valor do saque: nova RPC somente leitura `finance_get_withdrawal_breakdown`, rechecando o papel.
- Gráficos com o `recharts` já usado no projeto.

## Ideias opcionais
- Alerta diário por e-mail/WhatsApp com o total a pagar.
- Marcar saque como "pago" pelo diretor (hoje não permitido — exige sua aprovação).

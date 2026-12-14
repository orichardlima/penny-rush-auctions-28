# Acessibilidade: concluir as etapas restantes

## Objetivo
Levar todas as telas do site ao nível WCAG 2.2 AA / ABNT NBR 17225:2025 nos pontos que podem ser corrigidos e verificados aqui, sem mudar lances, cronômetro, encerramento, PIX, saques, valores, regras ou o visual padrão.

Observação honesta: "100% acessível" não pode ser certificado só por ferramentas. As verificações automáticas cobrem parte da norma; a aprovação final depende dos testes da equipe com NVDA, VoiceOver e TalkBack (roteiro já entregue).

## O que já está pronto (etapas 1 e 2)
Avisos do leilão e do PIX, nomes falados nos botões de ícone, "Pular para o conteúdo", foco visível, botão Acessibilidade, dourado dos textos, cadastro/perfil, painel do Diretor Financeiro e telas de saque.

## Etapa 3 — Contraste e cores (todas as telas)
- Corrigir o texto verde dos pacotes na página inicial e qualquer outro texto abaixo de 4,5:1 (3:1 em textos grandes e ícones essenciais), só no tom da letra, mantendo botões e fundos.
- Status (pago, pendente, recusado, líder, encerrado) sempre com palavra além da cor.

## Etapa 4 — Páginas públicas e do jogador
- Início, Leilões, detalhe do leilão, ganhadores, compra de lances, Minha Parceria, painel do usuário, afiliado e parceiro.
- Títulos em ordem (um título principal por página), um único conteúdo principal, imagens de produtos com descrição, imagens decorativas ignoradas pelo leitor.
- Abas, menus, janelas e listas operáveis por teclado, com Esc fechando e o foco voltando ao ponto de origem.
- Tabelas com cabeçalhos lidos; gráficos com resumo em texto.
- Zoom de 200% e celular estreito sem cortar conteúdo nem exigir rolagem lateral.
- Áreas de toque mínimas de 24×24 nos controles pequenos.

## Etapa 5 — Painéis administrativos
- Painel Admin (usuários, leilões, parceiros, afiliados, configurações): rótulos em campos e filtros, nomes em ações de ícone, tabelas e janelas acessíveis por teclado.
- Sem mudar nenhuma ação, permissão ou cálculo.

## Etapa 6 — Animações e tempo
- Respeitar "reduzir movimento" em todas as animações restantes (carrosséis, confetes, transições).
- Nenhum conteúdo piscando mais de 3 vezes por segundo.
- O cronômetro de 15 s continua igual (exceção prevista na norma para leilões em tempo real).

## Etapa 7 — Verificação final
- Verificação automática (axe) em todas as rotas, nos temas claro e escuro, em computador e celular, com dados fictícios e sem chamadas externas reais.
- Teclado de ponta a ponta nos fluxos principais.
- Teste confirmando que cada toque no botão de lance por teclado/leitor gera um único lance.
- Medição de desempenho antes/depois.
- Relatório final em Arquivos com o que passou, o que depende da equipe e a declaração de acessibilidade sugerida.

## Limites (mantidos)
Sem mudanças em banco, APIs, gateways, regras financeiras, botão de lance, cronômetro ou proteções. Sem novas requisições. Nunca anunciar CPF, chave/código PIX ou códigos de autenticação. Opções extras continuam desligadas por padrão.

## Detalhes técnicos
- Ajustes em componentes de página e em `src/components/ui` (tabs, select, tabela, dialog) só com atributos ARIA, rótulos e tokens de cor novos tipo `--primary-text`.
- Ampliar `e2e/a11y-forms-browser.py` para todas as rotas, mantendo todas as requisições externas simuladas e saída em /tmp.
- Entrega por etapas, cada uma com commit próprio e reversível.

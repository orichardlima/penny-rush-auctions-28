# Acessibilidade para pessoas com deficiência visual

Referência: WCAG 2.2 nível AA e ABNT NBR 17225:2025. A acessibilidade básica funciona sempre, sem precisar ativar nenhum modo. O visual, o layout e a experiência atual continuam iguais, exceto pelas correções de contraste e foco que a norma exige.

## Limites (o que não muda)
- Banco de dados, APIs, gateways (VeoPag, MagenPay, CajuPay, Mercado Pago), regras financeiras, processamento de lances, cronômetro, encerramento e proteções dos leilões continuam iguais.
- Nenhuma consulta, conexão em tempo real ou requisição nova: os anúncios usam só os dados que a tela já recebe.
- Nenhuma narração própria nem som automático. O site respeita o leitor de tela e as preferências do aparelho (reduzir movimento, tamanho do texto).

## 1. Leilões (cronômetro de 15 s)
- Anúncios só do leilão aberto ou em foco, nunca de vários ao mesmo tempo.
- Prioridade: confirmação do próprio lance, perda da liderança e encerramento. Os outros lances não são anunciados um a um.
- Cada novo anúncio substitui o anterior, para não formar fila de mensagens atrasadas.
- Área "Resumo do leilão", que pode ser lida quando o usuário quiser: preço atual, tempo restante, líder, custo do lance e saldo.
- O botão de lance não muda: mesma velocidade, mesmas regras e lances seguidos continuam possíveis. A proteção atual (botão em "Processando" só enquanto o lance é enviado) já vale para teclado e leitor de tela. O único item é conferir em teste que Enter, Espaço e o toque duplo do leitor geram exatamente um lance por acionamento.
- Atalho opcional (ex.: tecla L para ouvir o resumo) desligado por padrão e configurável. Nenhum atalho dá lance.
- Nada atrasa nem adianta lances, para não dar vantagem a ninguém.

## 2. Fluxos financeiros
- Cadastro, login, recuperação de senha, compra de lances, PIX, saldo e saques: cada campo com rótulo, erros ligados ao campo e lidos em voz alta, e valores, taxas e confirmações legíveis.
- PIX: anúncio de "QR Code gerado" com o valor, botão "Copiar código PIX" com a confirmação "Código copiado" e anúncio da confirmação do pagamento.
- O leitor não lê sozinho CPF, chave PIX, código PIX ou códigos de verificação: esses dados ficam disponíveis só quando o usuário navega até eles.

## 3. Leitor de tela e teclado em todo o site
- Nomes nos botões que só têm ícone e descrições nas fotos dos produtos (imagens decorativas são ignoradas).
- Títulos em ordem, link "Pular para o conteúdo" e uma área principal por página.
- Tudo funciona pelo teclado, com contorno de foco visível só para quem usa o teclado. As janelas fecham com Esc e devolvem o foco ao ponto de origem.

## 4. Baixa visão
- Contraste AA nos textos cinza, preços, contadores e status.
- Status nunca indicado só pela cor: sempre com texto ou ícone.
- Funciona com zoom de 200% e texto ampliado do navegador, sem cortar conteúdo, e se reorganiza em telas estreitas.
- Botão "Acessibilidade" no rodapé (texto maior, alto contraste, menos animação), desligado por padrão e salvo no aparelho.
- O site respeita a opção "reduzir movimento" do aparelho.

## 5. Implantação e reversão
- Tudo é feito e testado na versão de testes (pré-visualização). Os clientes só recebem as mudanças quando você publicar.
- Entrega em etapas, cada uma salva separadamente: dá para voltar qualquer etapa pelo histórico sem afetar as outras.
- Ordem: (1) leilões, (2) PIX, saldo e saques, (3) cadastro, login e senha, (4) leitor e teclado no restante, (5) contraste e botão Acessibilidade, (6) painéis do parceiro, afiliado e área administrativa.

## 6. Testes e evidências
- Antes e depois de cada etapa, em uma versão de testes, medição de: tempo de carregamento, memória e processamento, quantidade de requisições e conexões, e capturas de tela com as preferências padrão para comparar o layout.
- Testes automáticos de acessibilidade (axe, WCAG 2.2 AA) nas páginas principais, além de testes de teclado, zoom de 200%, tela estreita e redução de movimento.
- Testes que garantem que o teclado não gera lance duplicado e que os anúncios não formam fila.
- Pagamentos, saldos, sincronização e latência dos lances: como esses sistemas não mudam, comparo as requisições e o código antes e depois para mostrar que ficaram idênticos. Não farei pagamentos reais.
- Relatório final: mudanças, arquivos alterados, testes, resultados e limitações.

## 7. Validação com pessoas
- Roteiro passo a passo para pessoas cegas e com baixa visão: cadastrar, entrar, comprar lances via PIX, dar lance, acompanhar o leilão e pedir saque.
- Inclui NVDA (Windows), VoiceOver (iOS e macOS) e TalkBack (Android).
- Limitação: daqui não consigo rodar esses leitores de tela. Esses testes precisam ser feitos por vocês com o roteiro.

## Detalhes técnicos
- Uma região `aria-live="polite"` por página, controlada pelo leilão em foco, com mensagens substituídas (sem fila) e `assertive` só para o próprio lance, a perda de liderança e o encerramento, derivadas do estado já existente (sem novos fetch ou subscriptions).
- Botão de lance intocado: `AuctionCard.handleBid` já bloqueia por `isBidding` durante o `onBid`, com `disabled` e `aria-busy`/`aria-label`. É um `<button>` nativo, então a tecla segurada não repete o clique. Apenas um teste Playwright confirma um lance por tecla. A RPC de lance não muda.
- Preferências em `localStorage` aplicadas como classes no `<html>`, com tokens CSS e `motion-reduce:`.
- `aria-label` nos ~23 arquivos com `size="icon"`, `alt` nas `<img>`, skip link e um `<main>`. `lang="pt-BR"` já existe.
- Testes Playwright com `@axe-core/playwright`, baseline de métricas (Performance API e contagem de requisições) e screenshots antes e depois.
- Sem migrations e sem alterações em edge functions.

## Ideias opcionais
- Página "Acessibilidade" com o compromisso da empresa e um canal de contato.

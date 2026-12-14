# Acessibilidade para pessoas com deficiência visual

Foco nas telas mais usadas por jogadores e parceiros: início, leilões (cartão e detalhe), compra de lances com PIX, cadastro/login, painel do parceiro e saques. O visual e as regras continuam iguais; as mudanças são invisíveis ou opcionais.

## 1. Leitor de tela (cegos)
- Todos os botões só com ícone (lance, fechar, copiar PIX, menu, olho da senha) ganham nome falado, ex.: "Dar lance no iPhone 15".
- Imagens de produtos com descrição ("Foto do produto: iPhone 15"); imagens decorativas ignoradas.
- Leilão ao vivo anunciado com calma: o leitor fala "Faltam 10 segundos", "Novo lance de Ana" e "Leilão encerrado — vencedor X", sem repetir a cada segundo.
- PIX: o leitor anuncia "QR Code gerado", lê o valor e o botão "Copiar código PIX" confirma "Código copiado". Confirmação de pagamento anunciada automaticamente.
- Avisos (erros e sucesso) lidos em voz alta.
- Estrutura de títulos correta em cada página e link "Pular para o conteúdo" no topo.
- Formulários: cada campo com rótulo, erros ligados ao campo ("CPF inválido") e campos obrigatórios informados.

## 2. Teclado
- Tudo utilizável sem mouse: cartões de leilão, menus, abas e janelas, com contorno de foco bem visível.
- Ordem de navegação lógica; janelas fecham com Esc e devolvem o foco.

## 3. Baixa visão
- Contraste revisado nos textos cinza, preços, contadores e status (padrão WCAG AA).
- Status nunca só por cor: "Pago", "Pendente", "Recusado" sempre com texto/ícone.
- Site funciona com zoom de 200% sem cortar conteúdo.
- Botão "Acessibilidade" discreto no rodapé com: texto maior (A+), alto contraste e reduzir animações. A escolha fica salva no aparelho.

## 4. Animações
- Respeitar a opção "reduzir movimento" do celular/computador (confetes, pulsos do cronômetro, carrosséis).

## 5. Verificação
- Auditoria automática (axe) nas páginas principais antes e depois, com relatório de problemas.
- Roteiro de teste com leitor de tela (NVDA/VoiceOver) para dar um lance e pagar um PIX.
- Página "Acessibilidade" com compromisso e canal de contato.

## Ordem de entrega
1. Leitor de tela + teclado no fluxo de leilão e PIX.
2. Formulários de cadastro, login e saque.
3. Contraste e status sem depender de cor.
4. Botão de Acessibilidade (texto maior, alto contraste, menos animação).
5. Painéis do parceiro, afiliado e área administrativa.

## Detalhes técnicos
- `aria-label` em ~23 arquivos com `size="icon"`; `alt` nas `<img>` (AuctionCard, AuctionDetailView, LojaShow, ProdutoShow etc.).
- `aria-live="polite"` em região única por leilão, com throttle (anunciar marcos 30/10/5 s e novos lances), e `role="status"` no modal PIX; Toaster já com live region (conferir).
- Skip link + um único `<main>` no layout; `lang="pt-BR"` já existe.
- Preferências em `localStorage` aplicando classes no `<html>` (`a11y-large-text`, `a11y-high-contrast`, `a11y-reduce-motion`) com tokens CSS; `motion-reduce:` do Tailwind.
- Testes Playwright com `@axe-core/playwright` nas rotas principais.
- Nenhuma mudança em banco, pagamentos ou regras.

## Ideias opcionais
- Leitura do lance atual por atalho de teclado (ex.: tecla L).
- Confirmação sonora opcional ao vencer/perder a liderança.

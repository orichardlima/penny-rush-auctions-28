# Plano: impedir a criação de contas falsas

## O que foi conferido hoje

- O cadastro confirma o e-mail no mesmo segundo da criação: nos últimos 10 dias, todas as contas novas (176) entraram sem precisar abrir nenhum e-mail.
- A proteção contra robôs (Cloudflare Turnstile) já está montada nas telas de entrar, cadastrar e recuperar senha, mas está desligada: a chave do site está vazia.
- O cadastro confere apenas se o CPF/CNPJ é matematicamente válido e não repetido. Um CPF gerado por programa passa.
- O telefone não é verificado nem precisa ser único: 123 contas usam o mesmo número falso (11987654321). Dessas, só as 3 criadas hoje ainda não estão bloqueadas.
- Existe uma lista de domínios de e-mail temporário recusados, mas o domínio usado hoje (`euploading.com`) não está nela, e endereços do Gmail gerados por programa passam.
- Não consegui ver o endereço de origem (IP) das criações de hoje: os registros de requisições estão voltando vazios.

## Medidas propostas, em ordem de efeito

### 1. Bloquear as 3 contas de teste de hoje
Bloqueio de operações e de login, com encerramento dos acessos e registro de auditoria, do mesmo modo que as 121 anteriores. Sem alterar saldos, contratos ou pagamentos.

### 2. Ligar a proteção contra robôs no cadastro, login e recuperação de senha
É a medida de maior efeito contra a automação. Depende de você:
- criar um site no Cloudflare Turnstile (gratuito) para showdelances.com e os demais domínios;
- colar a chave secreta no painel do Supabase (Authentication → Attack Protection) e ligar a opção;
- me passar a chave pública do site, que eu coloco no código e publico.
Depois disso o servidor recusa qualquer cadastro ou login sem a verificação, inclusive os feitos por programa fora do site.

### 3. Exigir confirmação do e-mail antes do primeiro acesso
Ligada no painel do Supabase (Authentication → Sign In / Providers → Confirm email). A conta só passa a valer depois de a pessoa clicar no link recebido. Ajusto a tela de cadastro para avisar "confira seu e-mail" e testo a entrega. Impacto: clientes reais ganham um passo a mais; contas já existentes não são afetadas.

### 4. Recusar no servidor os padrões usados pelo ataque
Na regra que já valida o cadastro (`enforce_complete_signup`):
- telefone já usado por outra conta, com um limite pequeno configurável (por exemplo, até 2 contas por número);
- telefones obviamente falsos (sequências e repetições como 11987654321, 11999999999);
- inclusão de `euploading.com` e dos domínios das contas de teste na lista de e-mails recusados.
As contas reais existentes não são tocadas: a regra vale só para cadastros novos.

### 5. Segurar contas novas até uma prova de identidade
Conta nova pode entrar e ver leilões, mas só pode sacar, resgatar prêmios e ativar-se como afiliado depois de um primeiro pagamento PIX confirmado em seu nome (o pagador do PIX deve bater com o CPF/CNPJ do cadastro). Lances e compras continuam como hoje. Isso tira o valor das contas falsas mesmo que alguma passe pelas barreiras anteriores.

### 6. Alerta de cadastros suspeitos
Aviso por e-mail ao administrador quando houver muitos cadastros em pouco tempo, dados repetidos (telefone, CEP, endereço) ou nome/e-mail no padrão das contas de teste, mais uma lista "Cadastros suspeitos" no painel, somente leitura.

### 7. Ligar a proteção contra senhas vazadas
No painel do Supabase (Authentication → Attack Protection → Leaked password protection). Pendência já registrada na auditoria.

## O que não muda
Leilões, cronômetro, lances, pagamentos, regras de remuneração, saques (continuam desligados) e travas do incidente. Nenhum registro histórico é apagado.

## Detalhes técnicos
- Etapa 2: preencher `TURNSTILE_SITE_KEY` em `src/components/TurnstileWidget.tsx`; `AuthContext` já envia `captchaToken`. Verificar no navegador as três telas e conferir que uma chamada direta à API de cadastro sem token é recusada.
- Etapa 3: revisar `emailRedirectTo` e a mensagem pós-cadastro em `src/pages/Auth.tsx`; conferir a entrega real do e-mail de confirmação.
- Etapa 4: migração alterando `enforce_complete_signup` (contagem por telefone normalizado em `profiles`, limite em `system_settings` não público) e inserindo linhas em `blocked_email_domains`; teste SQL desfeito em `supabase/tests`.
- Etapa 5: verificação nas RPCs `partner_request_withdrawal`, resgate de pontos e ativação de afiliado, com função auxiliar service-only que consulta cobranças confirmadas (VeoPag, MagenPay, CajuPay, Mercado Pago); contas antigas ficam isentas por data de criação. Precisa de levantamento de quais gateways devolvem o documento do pagador antes de implementar a comparação.
- Etapa 6: função agendada reutilizando os bilhetes internos de `send-email`.
- Etapas 2, 3 e 7 dependem de ajustes que só você consegue fazer no painel do Supabase.

## Ordem sugerida
1 e 4 de imediato (não dependem de você); 2 assim que as chaves existirem; 3 e 7 no painel; 5 e 6 em seguida.

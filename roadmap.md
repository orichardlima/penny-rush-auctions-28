# Separação entre créditos e saques — 28/12
- [x] Acumulado renomeado para “Créditos Acumulados no Contrato”; progresso, repasses e histórico usam crédito/registro, sem alterar cálculos.
- [x] Novo cartão “Saques Marcados como Pagos” mostra bruto, quantidade e líquido dos saques PAID, com aviso de que não comprova recebimento bancário; não usa `total_withdrawn`.
- [x] Quatro testes aprovados; compilação OK; tela conferida em computador e celular com dados simulados e sem escrita real. Não publicado.

# Retomada de saques e fechamentos — 20/12
- [x] Conferências antes de religar: 8 da restauração e 12 de acesso/saques, todas ok; nenhuma semana sem fechamento; sem repasse gravado para 14–20/12; zero sessões em contas bloqueadas.
- [x] Simulação da semana 14–20/12 (planilha em Arquivos): 57 contratos, 3 sem titular ficam fora; R$ 21.999,44 a 100%, R$ 8.799,72 a 40%; pela regra atual R$ 11.109,72 se os 6 em dia confirmarem em 20/12.
- [x] Fechamento semanal passa a pular contrato sem cadastro de titular ou de conta bloqueada; teste com bilhete fora de hora recusado (400) e sem autorização 401.
- [x] Agendamento `partner-weekly-payouts` religado (domingo 23:05 Brasília), com auditoria.
- [x] Richard autorizou desconsiderar faltas em 17–19/12 somente na semana 14–20/12; fechamento exige 14, 15, 16 e 20/12, sem criar confirmações fictícias. Testes cobrem a exceção e semanas normais.
- [ ] Depois do fechamento de domingo: conferir um repasse por contrato e totais contra a simulação; se o agendamento falhar por "job startup timeout", rodar o fechamento manual da semana 2026-12-14.
- [ ] Religar carreira/expansão (7 agendamentos) e desempenho (1) depois da conferência; antes, simular e deixar fora os 1.000 pontos de carreira do ataque (contrato `f02ddc7a`).
- [x] Religar saques gerais (`withdrawals_enabled=true`) em 21/12 12:06 Brasília, com autorização do Richard. Teste desfeito: pedido de R$ 100 → taxa R$ 5 → líquido R$ 95, reserva de repasse correta, zero resíduo (0 saques, 0 reservas, 0 movimentos de carteira, 0 alertas); conta bloqueada recusada. Pagamento continua manual e aprovado pelo administrador.
- [ ] Richard confirmar se a conta "Teste de Saldo 2" (Diamond R$ 25.000, R$ 3.905 recebidos, nunca sacou) deve continuar recebendo repasse.
- [ ] Alerta de chave PIX repetida fica só registrado no banco; não há tela nem retenção automática do saque.

# Reabertura das funções administrativas — 19/12
- [x] Richard autorizou todas as funções administrativas travadas pelo incidente; manter MFA, permissões existentes, contas bloqueadas e evidências.
- [x] Sete funções implantadas; sete chamadas com identidade inválida recusadas (401), troca de senha sem autorização também 401. Nenhuma senha de cliente alterada, conta excluída ou transferência enviada nos testes.
- [x] Oito testes de MFA/reabertura aprovados; configuração geral withdrawals_enabled=false confirmada por leitura. Saques gerais e fechamentos automáticos não foram religados.
- [ ] Richard testar a troca de senha no painel com sua sessão MFA; sessão real de administrador não disponível nas ferramentas deste Supabase externo.

# Proteção contra contas falsas — plano aprovado
- [x] Três novas contas Probe: operações e login bloqueados pela API oficial; zero sessões e tokens de renovação; 3 autorizações e 3 resultados auditados; resposta 200 completed=3, failed=0; sem bilhete 401; 4 testes de escopo passaram.
- [x] Barreiras aplicadas ao cadastro: telefone falso, máximo 2 contas por número normalizado (configuração privada, trava contra concorrência), domínio euploading.com (preservado em migração); Gmail permitido. Teste SQL desfeito com tabela temporária passou, incluindo PJ sem nascimento e acesso comum/admin aal1/admin aal2.
- [x] Lista administrativa somente leitura em Usuários, contatos mascarados, só admin com MFA. Teste de navegador com 3 cadastros fictícios passou. Aviso horário (17 * * * *), apenas contagem/link: provedor aceitou o teste real (200, id retornado, 3 eventos marcados); caixa de entrada não confirmada. Dois testes de conteúdo passaram; sem bilhete 401.
- [ ] Turnstile nas três telas e no servidor — aguarda chave pública e configuração secreta por Richard; não publicar antes da verificação conjunta.
- [ ] Confirmação de email — mensagem preparada conforme presença/ausência de sessão; removida promessa falsa de bônus (está desligado). Teste de navegador sem sessão passou. Ativação no Supabase e entrega do link aguardam Richard; tela ainda não publicada.
- [ ] Proteção contra senhas vazadas — aguarda configuração por Richard.
- [ ] Identidade pelo PIX — levantamento encontrou documento informado na cobrança, não prova uniforme de pagador real; aguarda fonte confiável. Não alterar permissões de saques/resgates/afiliados sem isso.

# Origem das 72 sessões de teste — 18/12
- [x] Verificação somente leitura: 72 sessões curl criadas em 25/10 (70) e 21/11 (2), nunca renovadas; zero sessões/renovações restantes; a varredura de 17/12 só cobria sessões Python. Marcação manual de pago: exige admin com MFA (regra do banco), auditoria gravada pela tela (não garantida pelo banco), sem PIX. DNGG e Oberdan: PAID, reservas confirmadas uma vez.
- [x] Autorizado e aplicado: bloqueio de operações da conta suspeita de 07/11; estado anterior/posterior preservado na auditoria.
- [x] Login das 121 contas autorizado e bloqueado pela API oficial de autenticação: 121/121 com banned_until futuro; 121 autorizações e 121 resultados na auditoria; sem alterar saldos/senhas. Endpoint interno com bilhete de uso único; chamada sem bilhete 401; dois testes de escopo aprovados.
- [x] Autorização de Richard às 05:09 UTC executada: senha de Josilene invalidada pela API oficial; zero sessões e zero refresh tokens, login e operações continuam bloqueados. Evidências anteriores e resultado preservados na auditoria, sem senhas/tokens; se desbloqueada no futuro, precisará recuperar a senha. Teste de escopo exclusivo e chamada sem autorização (401) aprovados.

# Auditoria de integridade pós-restauração — 18/12
- [x] Auditoria somente leitura dos 7 pontos pedidos pelo Richard; relatório `Auditoria_Integridade_Pos_Restauracao_18-12-2026.md` e planilha de extratos nos Arquivos. 137/137 contratos e 24/24 carteiras conferem; chave do invasor só nas cópias de evidência.
- [x] Richard confirmou em 18/12 04:50 UTC que marcou os dois saques como pagos e enviou os PIX por fora da plataforma (DNGG R$ 8.041,99; Oberdan R$ 746,00). Confirmação do responsável, sem comprovante verificado.
- [x] Corrigidos os nomes dos 6 saques autorizados; 6 cópias completas antes/depois em admin_audit_log. Conferido: só holder_name mudou, contratos intactos, zero nomes do invasor nos saques atuais.
- [x] Richard decidiu manter liberada a marcação manual de saque como pago; não adicionar trava nesse fluxo.
- [x] Encerradas as 72 sessões das quatro contas de teste; zero sessões e renovações ativas restantes, 72 registros preservados em admin_audit_log; i70692 test bloqueada, demais já bloqueadas. Sessões de terceiros e saldos preservados.
- [ ] Decisão do Richard: anular os 1.000 pontos de carreira criados no ataque para Abraão Resende (contrato `f02ddc7a`), mantidos por engano na restauração.
- [ ] Decisão do Richard: destino dos 5 contratos sem titular (3 são de cadastros antigos de Edjavan Leandro e Abraão Resende); voltam a receber repasse quando os fechamentos semanais forem religados.
- [x] Proteções mínimas dos saques aplicadas em 20/12 (4 das 8): conta bloqueada/sem titular não saca, recebedor fixo após o pedido, alerta de chave PIX repetida, auditoria da marcação manual gravada pelo banco. Demais medidas opcionais.

# Restauração do incidente — 18/12
- [x] Autorização expressa do Richard (18/12 00:50); cópia integral do estado anterior em `restore_20261218`; simulação e aplicação em operação única com conferências.
- [x] Removidos 131 contratos fraudulentos, 5.436 repasses, 220 saques, 120 bônus, 7.425.165 lances e créditos falsos; 71 contratos reais conferidos (15 aportes, 31 reativações, totais recalculados); chave PIX do invasor retirada de 6 saques legítimos.
- [x] Relatório `Relatorio_Restauracao_18-12-2026.md` nos Arquivos; conferências em `supabase/tests/incident-restore-checks.sql` (7 de 7).
- [ ] Richard confirmar a chave PIX com os parceiros antes de pagar os 4 saques ainda aprovados (R$ 12.860,84); 2 dos 6 foram marcados como pagos em 18/12 01:18.
- [ ] Decisão do Richard: devolver ou não os 165.678 lances de 173 clientes expirados em 17/12 10:30:48 (lotes já vencidos desde 16/07; autor da expiração não comprovado).
- [ ] Decisão do Richard: 5 contratos ativos cujo titular não tem mais conta (3 devolvidos na restauração, 2 anteriores).
- [ ] Richard conferir backups/PITR no painel do Supabase e o extrato do gateway para os 2 saques de afiliado do invasor (R$ 146).
- [ ] Conferir o painel administrativo na tela (sem NaN% e sem valores trilionários) — exige o autenticador do Richard; conferido só nos dados.
- [x] Fechamento semanal de repasses religado em 20/12 (plano de retomada aprovado); carreira/expansão e desempenho seguem pausados até a conferência do fechamento.

# Verificação final da contenção — 18/12
- [x] Auditar uma a uma as 24 funções de visitantes e as 114 de contas cadastradas; 3 brechas fechadas (liquidação de pontos, contratos indicados, situação de contrato); tabelas novas fechadas por padrão; testes simulados aprovados.
- [x] Publicação conferida em showdelances.com, www e lovable.app (mesmo pacote, versão b653f44d); testeleilao.site não serve mais o site.
- [x] Causa dos "job startup timeout" comprovada (87 agendamentos por minuto, limite de 32 simultâneos); anterior ao incidente.
- [x] Ciclo do leilão validado em teste desfeito ao final: débito, registro, cronômetro de 15 s, lance automático, encerramento e recusas.
- [x] Sem novas tentativas ou adulterações desde as correções; relatório `Verificacao_Final_Contencao_18-12-2026.md` nos Arquivos.
- [x] Richard autorizou (18/12 00:41): carteira de pontos do invasor suspensa (saldo de 81.416 mantido como prova) e os dois resgates de PS5 cancelados sem devolver pontos nem mexer no estoque; carteira suspensa não reserva mais pontos (teste desfeito aprovado). Não enviar os aparelhos.
- [ ] Decisão do Richard: estoque do PlayStation 5 Slim ficou em 0 após os resgates falsos (era 1); devolver a unidade só com autorização dele.
- [x] Richard decidiu (18/12) manter os agendamentos dos leilões como estão; as falhas "job startup timeout" continuam conhecidas.
- [x] Richard decidiu (18/12) manter a Apresentação e o PlayBook para qualquer conta cadastrada.
- [ ] Richard remover ou renovar o domínio testeleilao.site.
- [x] Restauração dos registros adulterados concluída em 18/12 (ver bloco acima); saques seguem desligados até autorização do Richard.

# Correções da auditoria dos alertas críticos — 18/12
- [x] Auditar os 4 alertas críticos e exposições equivalentes; relatório nos Arquivos.
- [x] Richard autorizou o plano inteiro e confirmou que cadastrou o autenticador (17/12 22:50, iPad).
- [x] Etapa 1: funções do banco fechadas para visitantes e contas comuns; relatórios só para administrador, pedidos/estatísticas só do próprio usuário; testes como visitante, conta comum, parceiro e administrador aprovados.
- [x] Etapas 2–5: configurações públicas x administrativas, lances só do próprio usuário (últimos lances por função pública), legado binário, arquivos de download e leituras amplas; testes simulados aprovados; página inicial como visitante conferida.
- [ ] Publicar o site para o ajuste da tela de últimos lances chegar ao showdelances.com — depende de autorização do Richard.
- [ ] Conferir com sessão real de cliente e parceiro (lance, cronômetro, painel) — sem sessão disponível neste Supabase externo; testado só por simulação no banco.
- [ ] Richard ligar a proteção contra senhas vazadas no painel do Supabase (Authentication → Sign In / Providers → Email).
- [x] Os 2 PDFs de apresentação continuam visíveis a qualquer conta cadastrada, por decisão do Richard (o alerta do verificador é aceito).
- [ ] Não revisadas uma a uma: as demais funções que contas cadastradas executam e já conferem quem chama (~190 avisos do verificador).

# Acessibilidade visual — 14/12
- [x] Encerramento técnico aprovado integralmente em 14/12: Central `/acessibilidade` no menu/rodapé; atalho L desligado/configurável e inerte na digitação; títulos sem saltos; senha/autopreenchimento/colagem; 29 rotas de conteúdo com axe sem violações nos estados simulados; 3 redirecionamentos não avaliados; testes funcionais e 10 testes unitários aprovados; relatório consolidado com desempenho e reversão. Backend inalterado; não publicado.
- [ ] Publicar a versão final somente com autorização expressa de Richard.
- [ ] Após a entrega, equipe inicia validação prática com pessoas com deficiência visual; novas correções somente por necessidades reais identificadas.
- [x] Avisos para leitor de tela no leilão (próprio lance, perda de liderança, encerramento; sem fila, só leilão em foco) e resumo do leilão; 5 testes aprovados.
- [x] Botão de lance sem nenhuma mudança de comportamento (proteção atual mantida).
- [x] Aviso do QR Code PIX nas 3 janelas de PIX, sem ler o código; botões só com ícone com nome falado; link "Pular para o conteúdo" funcionando.
- [x] Botão "Acessibilidade" no rodapé (texto maior, alto contraste, reduzir animações, atalho L), tudo desligado por padrão; respeita "reduzir movimento" do aparelho.
- [x] Roteiro de validação com NVDA/VoiceOver/TalkBack nos Arquivos.
- [x] Contraste do dourado nos textos: tom mais escuro nos fundos claros; botões, ícones e destaques preservados.
- [x] Revisão de campos e erros: cadastro/conclusão PF/PJ, saques e PIX de parceiro/afiliado, perfil, filtros e teclado financeiro; correções só de apresentação. Cenários públicos e financeiro/conclusão com dados fictícios passaram no axe; saques/perfil/admin ainda dependem de sessão real.
- [x] Medição exploratória antes/depois na home e entrada (4 amostras após aquecimento por fase), relatório e roteiro v2 nos Arquivos; sem conclusão de desempenho de produção.
- [x] Etapas 3–7: contraste de verde/âmbar/selos/avisos, filtros e carrinho com nome, carrossel de depoimentos com alvos 24px, área principal em /parceiro e 404, barras de progresso nomeadas; axe sem violações WCAG em 16 rotas públicas (computador e 320px) e 9 telas logadas com dados fictícios; teclado no lance gera 1 lance por toque.
- [ ] Validar painéis com sessões reais de parceiro/afiliado/admin/diretor — sessão indisponível neste Supabase externo.
- [ ] Testes com leitores de tela reais — feitos pela equipe com o roteiro.

# Bônus de Início Rápido duplicados na rede — 21/11
- [x] Cancelar somente os 6 adicionais pendentes (R$ 1.589,94), sem apagar registros e com auditoria da autorização do Richard.
- [x] Corrigir as metas para contar pessoas indicadas distintas; upgrade da mesma pessoa não conta como nova indicação.
- [x] Impedir que adicionais de Início Rápido criem cartões repetidos na rede e validar com 2 testes aprovados.
- [x] Confirmar que os 170 bônus creditados, seus valores e os saldos permaneceram intactos.
- [x] Revisar todas as telas, fluxos, rotinas e funções que contam indicados ou montam a rede; corrigir cartões reutilizados entre eventos, contador filtrado e extrato antigo de compras, sem alterar registros liquidados; 13 testes aprovados.

# Captura independente de cliques — 15/11
- [x] Registrar entradas públicas em eventos independentes; repetir ID deduplica, recarregar gera novo acesso; automação classificada pelo serviço.
- [x] Eventos separados das indicações e nunca consumidos pelo cadastro; painel sinaliza início da medição e histórico incompleto.
- [x] 8 testes aprovados; captura pública real retorna 200, repetição persiste só uma vez, novo acesso persiste separado; testes de navegação até /auth, hash de comissões inalterado e saldo R$12. Acessos da auditoria classificados como automatizados.
- [ ] Validar cadastro real seguido de leitura no painel autenticado — bloqueado pela ausência de sessão de teste no Supabase externo; nenhuma conta ou compra fictícia criada.

# Indicadores do painel de afiliado — 15/11
- [x] Substituir contadores acumulados por registros reais e compradores únicos; filtrar indicadores e gráfico por período. Saldos continuam atuais, sem filtro; históricos e saques mantêm seus próprios controles.
- [x] Testar caso DNGG (R$12, 2 cadastros, 1 comprador, 50%) e preservar todos os registros financeiros: 5 testes aprovados, leitura final confirma R$12/R$12, 1 comprador, 2 cadastros e 0 cliques registrados; build OK.
- [x] Card de Cliques com os textos originais do print do Richard: título "Cliques" e linha "No seu link"; a data de início da contagem continua nos cálculos e no painel administrativo.
- [x] Cliques nunca abaixo dos cadastros do período: cada cadastro comprova pelo menos um acesso, sem criar eventos retroativos nem alterar finanças; caso DNGG validado com 2 cliques e 7 testes aprovados.
- [x] Revisar painel/funil/gráfico do afiliado, rede de influencers, resumo/detalhe administrativo, captura pública, cadastros e rotinas de pagamento; mínimo aplicado também aos contadores administrativos e à rede, gráfico de compras passou a usar cliques; 8 testes aprovados, sem alterar registros liquidados, finanças ou permissões.
- [ ] Validar painel autenticado — depende de sessão disponível no Supabase externo.

# Acesso como parceiro pelo administrador — 15/11
- [x] Conferir destinos no Auth sem sessão: showdelances.com e testeleilao.site caem em localhost; domínio público Lovable é aceito.
- [x] Corrigir apenas o retorno desse acesso para o domínio público aceito, mantendo autenticação e auditoria.
- [x] Validar testes e endereço público: 2 testes aprovados; página pública abre em /auth sem sessão; função implantada.
- [ ] Abrir painel real pelo acesso administrativo — depende de Richard gerar e usar um link novo; sessão autenticada indisponível neste Supabase externo.

# Cadastro CNPJ somente empresarial — 13/11
- [x] Remover CPF, responsável e nascimento do fluxo PJ no cadastro inicial e na conclusão, mantendo PF inalterado.
- [x] Ajustar validações server-side e testar CNPJ sem dados pessoais e CPF com dados obrigatórios, sem persistir testes.

# Auditoria técnica PIX Magen — 15/11 (somente leitura, sem correções sem autorização)
- [x] Mapear fluxo PIX IN (VPS, Edge Functions, webhook, confirmação, liberação de benefícios).
- [x] Levantar evidências das falhas: cron 188 com 451 falhas/24h ("job startup timeout", 107 jobs ativos), ativação de R$ 1.499 pendente 26 min, 6 cobranças não pagas de 14/11, 59 em review; zero completed sem benefício e zero reuso de tx.
- [x] Avaliar recuperação automática e segurança financeira (autenticidade, valor/titular, anti-reuso, idempotência).
- [x] Entregar relatório com arquitetura, falhas, hipóteses, proposta de correção, reconciliação e plano de testes (`/mnt/documents/Auditoria_PIX_Magen_2026-11-15.md` + diagrama).
- [ ] Aguardar autorização para: agendador externo da recuperação, alerta de fila parada e conciliação das 59 cobranças em review com extratos.

# Recuperação automática de PIX — 12/11
- [ ] Validar uma execução automática da recuperação MagenPay — bloqueado pelos timeouts de inicialização: 85 tarefas/minuto para 32 slots; o usuário optou por não reorganizar as tarefas dos leilões. Agendamento isolado recriado com novas tentativas a cada minuto enquanto houver fila.
- [x] Testar dupla confirmação de upgrade pago e comparar integralmente o contrato, histórico e créditos — `already_processed=true`, hash contratual inalterado, um upgrade e uma confirmação de R$ 1.500; 6 testes MagenPay aprovados.

# Investigação Magen

# Correção MagenPay autorizada em 29/10
- [x] Corrigir confirmação dos quatro fluxos e referência de upgrade, sem alterar VeoPag.
- [x] Persistir vínculos PIX, validar titular/valor e garantir processamento atômico sem duplicidade.
- [x] Recuperar novos pagamentos com a tela fechada por fila limitada; testes de validação e duplicidade passaram.
- [ ] Validar pagamento real nos quatro fluxos e recuperação com a tela fechada — depende de sessão autenticada e pagamentos de teste autorizados; sem sessão disponível neste Supabase externo.
- [ ] Recuperar cobranças anteriores sem vínculo PIX confiável — depende de conciliação com códigos e dados retornados pela VPS; não confirmar por suposição.

- [x] Auditar rotas financeiras e controles de autorização sem chamadas bancárias.
- [x] Conferir permissões e funções financeiras em produção por consultas somente de leitura.
- [x] Distinguir evidências históricas, vulnerabilidades comprovadas e hipóteses.
- [x] Entregar relatório técnico e plano de correção sem alterar o sistema.
- [ ] Validar segurança e acessos da VPS — depende de código e registros da VPS.
- [ ] Correlacionar os PIX com registros do Magen — depende de informações técnicas do banco.

# Correção definitiva da fraude de contratos
- [x] Bloquear pedidos de pagamento e contratos gravados direto por usuário comum
- [x] RPC segura para troca de chave PIX + auditoria
- [x] Registro central de confirmações de pagamento (anti-reuso)
- [x] Revisar credit_purchase_bids e require_complete_profile_generic
- [x] Webhooks só confirmam com verificação no provedor
- [x] Varredura histórica classificada (só relatório)
- [x] Testes com conta comum e relatório final
- [ ] Conciliar 50 contratos sem código do provedor com extratos — depende dos extratos

# Auditoria final de segurança (28/10) — somente leitura + testes revertidos
- [x] Cadastro: triggers, validações, testes de criação sem CPF/CPF duplicado
- [x] Contratos/ativação: políticas, triggers, testes de contrato ativo sem pagamento
- [x] Saldos/créditos: grants de funções privilegiadas, credit_purchase_bids
- [x] require_complete_profile_generic: confirmar correção SECURITY DEFINER
- [x] Permissões gerais: RLS, funções SECURITY DEFINER executáveis por usuário comum
- [x] Testes controlados como usuário comum (rollback) + fluxos legítimos
- [x] Relatório final com tabela classificada
- [x] AUTORIZADO em 28/10: conferir dependências e conter as 19 funções dos itens 3.1–3.11 (ampliado para 22 assinaturas)
- [x] Auditar histórico disponível de ciclos, pontos, lances, expansão, Cofre e afiliados sem reversões; registrar limites da evidência
- [x] Testar permissões, ajuste admin e resgate/cancelamento com rollback; provar trigger em INSERT autorizado pela RLS
- [x] Verificar confirmação de e-mail e Turnstile sem alterar acessos: auto-confirmação ligada, Google desligado, widget desativado
- [x] Entregar relatório de contenção, dependências, testes, limites e reversão técnica
- [ ] Verificar jornadas autenticadas completas, compra PIX e automações semanais em ambiente seguro — depende de sessão de teste e ambiente isolado para integração financeira
- [ ] Ativar confirmação de e-mail e Turnstile — depende de configuração administrativa e chaves Cloudflare, sem prejudicar clientes existentes
- [ ] Revisar defaults do owner reservado supabase_admin — depende de caminho administrativo autorizado para configuração gerenciada
- [ ] Completar auditoria histórica e conciliação de métricas — depende de logs históricos externos e extratos; diferenças não provam fraude

# Contas Demo sem investimento — 08/12
- [x] Selecionar os candidatos sem PIX confirmado; 40 parceiros marcados em 18 cartões, abrangendo 41 contratos ativos.
- [x] Cartões 1-8 respondidos: Adailton Mascarenhas, Operação Rio, Luiz Claudio Macedo dos Santos, Luis Paulo Mota de Oliveira, Victor Neiva, Alex de Oliveira Bispo da Cruz, João Batista Sena Nascimento, Ramon miranda dos santos, Tadeu Santos, Ariane Vaz, Jackson Tupinamba de Souza, Antônio Damasceno da Costa, Maria Marta Silva Pacheco, Geane Teixeira de Souza, Priscila Sena, Reinaldo Pereira ds Silva, Javier Santos de Assis, Rodrigo Andrade tosta, Teste de saldo (19 marcados).
- [x] Cartões 9-16 enviados: posições 33-64 da lista (32 nomes), de Teste de Saldo 2 a ABRAÃO SANTOS MACEDO.
- [x] Cartão 9 respondido: Tadeu Araújo da Psnha (20 marcados).
- [x] Cartões 10-11 respondidos: Maria Eduarda Mota de Lima, Maria Augusta Souza de Assis, Angelo silva santiago, SIMARA SERRA DOS SANTOS SANTIAGO, Abraão Resende Silveira, Janssen santos macedo (26 marcados).
- [x] Cartão 12 respondido: Elielson Lobo Sales, Eliel Lopes Pereira, Islã Carlos de Santana (29 marcados).
- [x] Cartão 13 respondido: Carlos Henrique Aguiar da Silva, Edimilson Souza de Oliveira (31 marcados).
- [x] Cartão 14 respondido: Rivaldo Barbosa Oliveira (32 marcados).
- [x] Cartão 15 respondido: Alex Aquino da Silva, DANILO FRANCA DE JESUS DOS SANTOS (34 marcados).
- [x] Cartão 16 respondido: Rosangela Santos de Jesus, Samara de Jesus Santos, Edjavan Leandro Cordeiro Reis, ABRAÃO SANTOS MACEDO (38 marcados).
- [x] Cartões 17-18 enviados: DNGG MARKETING LTDA, Ruan augusto da Silva, Amanda Soares da Silva, Rubem pacheco dos Santos junior, Paulo Vitor Almeida de Araújo (5 nomes).
- [x] Cartão 17 respondido: Amanda Soares da Silva (39 marcados).
- [x] Cartão 18 respondido: Paulo Vitor Almeida de Araújo (40 marcados). Seleção concluída: 18/18 cartões.
- [x] Conversão: 41 contratos dos 40 nomes marcados convertidos; 41 registros de auditoria com autorização de Richard e valores anteriores/posteriores.
- [x] Richard autorizou em 08/12 converter os dois contratos Diamond da Maria Marta (13/05 e 18/08).
- [x] Converter os marcados em conta Demo, sem apagar registros: consulta final confirmou 41 ativos Demo e nenhuma alteração nos demais campos dos contratos, exceto updated_at.
- [x] Conferir exclusões Demo nas rotinas de repasses, origem dos bônus de indicação, pontos e fechamento de expansão; posição e todos os pontos históricos preservados, sem recálculo retroativo.
- [x] Relatório por contrato com saldos, reservas, valores contabilizados no teto, repasses, bônus recebidos e gerados acima, saques e créditos manuais: Relatorio_Contas_Demo_08-12-2026.xlsx, sem estorno automático.
- [x] Comparação integral antes/depois: repasses, bônus de indicação/binários/expansão, saques, créditos manuais, carteiras de rede, memberships, pontos de expansão/binários e demais contratos inalterados.

# Anulação retroativa dos repasses e pontos das contas Demo — 08/12
- [x] Levantar exclusivamente repasses semanais e pontos originados nos 41 contratos convertidos, separando valores sacados/reservados e créditos de outras origens.
- [x] Anulados 698 repasses semanais (R$ 166.307,605) e três créditos manuais de repasse (R$ 16.883); saldos de repasse e total contabilizado no teto zerados nos 41 contratos, com auditoria e histórico real dos pagamentos preservado.
- [x] Dívida bruta da parcela de repasse já sacada registrada em partner_demo_reconciliations: R$ 12.139,18 em cinco contas, sem incluir bônus e sem movimentar dinheiro.
- [x] Levantamento inicial: 698 repasses weekly_aporte/partnership_weekly_repass somam R$ 166.307,605 em créditos; 25 eventos de Expansão CONFIRMED somam 39.450 pontos; 412 registros binários originados nesses contratos somam 692.100 pontos propagados.
- [x] Richard confirmou os créditos manuais João Batista R$ 941 e Geane R$ 15.000 como repasses a anular; incluir também Simara R$ 942, explicitamente repasse retroativo. Tadeu R$ 13.000 é bônus e fica preservado.
- [x] Anulados 39.450 pontos de origem em 25 eventos de Expansão; zeradas 412 contribuições binárias (692.100 pontos propagados), com ajuste de 65 destinatários e sem mover a rede; registros originais preservados na auditoria.
- [x] Reconstruídos cronologicamente os pontos/consumos de 174 fotografias semanais em 15 contas acima; valores financeiros dos bônus de equipe preservados.
- [x] Cancelados nove pedidos ainda não pagos com repasses anulados; R$ 64.998,04 de bônus retornaram às carteiras para nova solicitação. Bônus de R$ 13.000 de Tadeu e seu pedido preservados.
- [x] Dez verificações financeiras SQL passaram (supabase/tests/demo-retroactive-reconciliation.sql); comparação com o relatório anterior confirmou saldo+reserva de bônus preservados nas 41 contas. Correções têm marcadores de lote para evitar reaplicação; teste adicional de permissões do registro de dívida incluído.
- [x] Relatório final: Relatorio_Anulacao_Demo_08-12-2026.xlsx, com resultado por contrato, dívidas e conferências; nenhuma cobrança automática ou alteração de interface.

# Comissões de influencers pelo gerente — 09/12
- [x] Criar configuração segura das taxas individuais de primeira compra e recompra, com limites de 80%/20%, propriedade do vínculo e auditoria; operação privilegiada fora da API exposta.
- [x] Adicionar ação e diálogo na rede de influencers, exibindo as taxas vigentes sem alterar override nem registros históricos; novos influencers mantêm o padrão geral atual de 40%/10%.
- [x] Seis testes de limites aprovados; teste real temporário no banco confirmou salvamento, auditoria, bloqueio de outro gerente/anônimo, primeira compra de R$ 60 e recompra de R$ 15 sobre R$ 100, com rollback integral e histórico preservado.
- [x] Fluxo visual aprovado com sessão simulada: abriu 40%/10%, salvou 65,5%/12,5%, atualizou a lista sem erros; build e verificação de tipos aprovados.
- [ ] Validar com uma conta real de gerente no site publicado — depende de sessão de gerente no Supabase externo e publicação.

## CajuPay
- [x] Integração PIX (código pronto)
- [ ] Chaves de API e segredo do webhook (aguarda Richard)
- [ ] Cadastro do webhook na CajuPay e teste real de R$ 2,00
- [ ] Não ativar CajuPay como gateway principal até Richard concluir os testes

## Migração Mercado Pago para conta jurídica — 12/12
- [x] Conectar com segurança a nova aplicação e confirmar SHOW DE LANCES TECNOLOGIA LTDA, CNPJ 26.536.539/0001-53, pela API.
- [x] Preservar a conexão pessoal e marcar as cobranças existentes como antigas; teste de aviso de cobrança antiga concluída respondeu pago sem novo crédito.
- [x] Manter novas cobranças na conta antiga por padrão; permitir jurídica apenas no teste de um usuário ou após aprovação geral.
- [x] Publicar criação, consulta, aviso e recuperação usando a conta correspondente a cada cobrança; 4 testes aprovados.
- [x] Configurar o teste restrito para richardylima@gmail.com; showdelances9@gmail.com é o e-mail da própria conta jurídica e não foi usado como pagador.
- [x] Ativar a conta jurídica para todos os novos PIX do Mercado Pago por autorização explícita de Richard em 12/12; cobranças antigas continuam na conta que as criou.
- [x] PIX real pago em 12/12/2026: cobrança da conta jurídica (tx 194955567756, R$ 15) concluída e confirmada.
- [x] Conferência: uma única confirmação, lote de 15 lances creditado como mercadopago, saldo atualizado, sem crédito duplicado; PIX abandonado (tx 193819278479) segue pendente sem crédito e para de ser verificado em 13/12 09:19.

## Incidente de 17/12/2026 (conta Administrador comprometida)
- [x] Contenção parcial: funções administrativas sensíveis travadas (`INCIDENT_LOCK`), regras de saque restauradas, contas de teste e conta de Josilene bloqueadas
- [x] Evidências copiadas em `incident_20261217_*`
- [x] Acesso de administrador suspenso em 17/12 19:24 (Brasília) a pedido do Richard: `profiles.is_admin=false` nos cadastros `c793d66c…` e `a2e6092e…`
- [x] Richard confirmou em 17/12 20:01 (Brasília) que trocou a senha do e-mail e da conta; Auth registrou `user_updated_password` às 23:01 UTC
- [x] Reativado somente o administrador `c793d66c…` às 23:04 UTC, após encerrar sessões e tokens; nenhuma outra conta com `is_admin=true`
- [x] Verificação às 23:04 UTC: nenhum login após a troca, nenhuma ação administrativa desde 15:17 UTC, nenhum acesso como cliente desde 18:42 UTC e nenhuma alteração em contratos, saques ou repasses desde a suspensão
- [x] Investigação de origem (23:15 UTC): entrada por login com senha correta, sem falha de código; relatório e registros brutos em Arquivos, pasta `incidente-17-12-2026`
- [x] 23:11 UTC: evidências de sessões e autenticação completadas; 763 sessões do programa externo encerradas em 251 contas
- [x] 23:13 UTC: administrador suspenso de novo porque a credencial emitida ao invasor às 22:40:29 ainda valia
- [x] 23:43 UTC: `c793d66c…` reativado como único administrador após a expiração da credencial do invasor; zero sessões da conta e zero sessões do programa externo, nenhum login com senha dele desde 23:01, contratos e saques sem alteração desde 23:13
- [ ] Reconferir os registros de requisições do programa externo após 23:40 UTC — a consulta de registros voltou vazia na hora da reativação
- [x] Proteger `partner-weekly-payouts` e `send-email` com bilhetes internos de uso único, sem nova chave secreta; fechamento manual só com administrador autenticado. Agendamento `5 2 * * 1` e três gatilhos de e-mail preservados; anônimo 401, bilhete válido aceito e reutilização 401; build OK.
- [x] Senhas das 18 contas de clientes invalidadas em 18/12 00:53 UTC com autorização de Richard; quatro sessões encerradas e verificação confirmou zero sessões/tokens ativos; 18 registros na auditoria; cada cliente deve usar “Esqueci minha senha”
- [ ] Aguardando Richard: conferir extrato VeoPag; dizer se foi teste contratado; confirmar se os acessos de Camaçari (Mac) e Salvador (iPad) são dele; verificar onde as senhas estavam guardadas
- [ ] Restaurar 71 contratos reais, cancelar repasses/saques/bônus falsos, zerar lances sem pagamento (só depois da troca de senha)
- [ ] Avisar os 126 clientes cujas contas foram acessadas e forçar nova senha
- [x] Reativar funções (INCIDENT_LOCK=false em 19/12) e saques (`withdrawals_enabled=true` em 21/12 12:06 Brasília), ambos com autorização expressa do Richard
- [x] Verificação em duas etapas (18/12 01:32 UTC): permissões de administrador e diretor financeiro exigem código do autenticador no banco (ponto central + 19 regras e 5 funções que conferiam por fora) e em 11 funções; tela de configuração/código nas rotas do painel; 6 testes e fluxo no navegador com dados fictícios aprovados
- [ ] Publicar o site para a tela de verificação em duas etapas chegar ao showdelances.com — depende de autorização do Richard (publica junto os ajustes de acessibilidade pendentes)
- [ ] Richard configurar o autenticador na conta Administrador; conferir depois que há um único autenticador confirmado — não foi possível testar a configuração real sem a sessão dele
- [ ] Alerta de valores financeiros fora do padrão
- [x] 18/12 16:44 UTC (somente leitura): 3 novas contas de teste criadas hoje pelo mesmo padrão do ataque — `i7132probe2udf2a1romlg@gmail.com` (07:28:57, novo login 07:49:03), `i7145probe1797579007@euploading.com` (07:30:12), `i7139probexz77bdj2of7j@gmail.com` (07:31:22). Todas com telefone falso 11987654321, CEP 01001000 e nascimento em 1990-05; nenhuma bloqueada, nenhuma banida, 4 tokens de renovação ainda válidos. Zero contratos, lances, saques, carteiras de pontos, resgates, cobranças PIX e notificações. Nenhuma ação administrativa desde 05:10:57 UTC. `INCIDENT_LOCK=true`, `withdrawals_enabled=false`, 135 contas banidas com zero sessões e zero tokens, evidências intactas. Bloqueio autorizado no plano e concluído: zero sessões e tokens nas 3 contas.

# E-mail de confirmação de cadastro — 27/12
- [x] Link de confirmação passa a levar à tela de login com aviso de conta válida (testado na prévia).
- [ ] Richard: verificar showdelances.com na Resend e configurar SMTP no Supabase (host smtp.resend.com, porta 465, usuário resend, senha = chave re_..., remetente no domínio verificado).
- [ ] Richard: adicionar https://showdelances.com/auth em Authentication → URL Configuration → Redirect URLs.
- [ ] Após o domínio verificado: trocar o remetente do e-mail de boas-vindas (hoje noreply@resend.dev) com autorização do Richard.

# Planos adicionais — 31/12
- [x] Solicitação e confirmação atômica seguras, benefícios proporcionais e preservação dos upgrades posteriores; expiração/desistência e pagamentos tardios em conferência.
- [x] Seleção de qualquer plano elegível como adicional, PIX e histórico no painel sem substituir o plano atual; tela validada com dados fictícios em computador e celular.
- [x] Totais e documentos existentes usam o aporte acumulado; histórico preserva datas, fechamento não rende adicionais antes da confirmação. Revisão: dois alertas altos corrigidos; 28 testes e 7 verificações de navegador aprovados; acesso sem sessão recusado (401), dados de clientes intactos.
- [ ] Publicar a tela e validar uma compra PIX real com o parceiro — aguardam publicação e pagamento autorizado por Richard; testes usaram apenas dados fictícios.

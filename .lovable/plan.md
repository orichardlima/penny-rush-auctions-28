# Liberar o Programa de Afiliados para todos os cadastrados

## O que muda para o usuário
- Qualquer pessoa cadastrada pode ativar sua conta de afiliado e divulgar links, sem precisar ser Parceiro de Expansão ou convidado de Gerente.
- Quem não é Parceiro nem convidado entra como **Afiliado** e recebe uma **taxa própria nova** (primeira compra e recompras), que o ADM ajusta no painel.
- Parceiros de Expansão continuam entrando como Gerente (80% / 20%). Convidados de Gerente continuam como Influencer (40% / 10%), com o vínculo e o override do Gerente.
- Afiliados que já existem não mudam: taxas, saldos, comissões e vínculos ficam intactos.
- Tela "Programa de Afiliados": sai o quadro "Acesso restrito". Entra um quadro "Você pode ativar sua conta de Afiliado". Os textos "Programa exclusivo..." e "Dois caminhos exclusivos" passam a citar três caminhos: Afiliado, Influencer e Gerente.
- O cadastro com CPF ou CNPJ completo continua obrigatório, e as contas banidas continuam bloqueadas pelas regras que já existem.

## Painel ADM
- Nas configurações de afiliados, ao lado das taxas de Influencer e Gerente, entram dois campos novos: "Comissão Afiliado (%)" e "Recompra Afiliado (%)".
- Valor inicial sugerido: o mesmo do Influencer (40% / 10%). Você ajusta quando quiser.

## Detalhes técnicos
- Primeiro passo: confirmar se a coluna `affiliates.role` tem restrição de valores e se o valor `affiliate` é aceito (o painel ADM já filtra por ele).
- Nova política de inserção em `affiliates` (substitui a "restricted"): mantém `auth.uid() = user_id`, `status='pending'`, e permite `role='affiliate'` com `source_manager_affiliate_id IS NULL`. As regras para manager e influencer ficam como estão. Taxas definidas pelo cliente seriam um risco, então um trigger BEFORE INSERT força `commission_rate`/`repurchase_commission_rate` a partir de `system_settings` para role `affiliate`, quando quem insere não é admin.
- Novas chaves em `system_settings`: `affiliate_basic_commission_rate`, `affiliate_basic_repurchase_rate` (seed 40/10 via run_sql).
- `checkAffiliateEligibility`: o fallback passa a retornar `{eligible:true, role:'affiliate'}` em vez de `not_eligible`. Em `createAffiliateAccount`, a role `affiliate` lê as novas chaves.
- `AffiliateOnboarding.tsx`: novo estado/quadro para `affiliate`; só os textos de exclusividade mudam.
- `AdminAffiliateManagement.tsx`: os dois campos novos usam o mesmo padrão das taxas existentes.
- O `auto_approve_affiliate` e as comissões, saques e cliques continuam iguais.

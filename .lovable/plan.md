# Indicação discreta de conta de posicionamento (só ícone)

## O que muda para o parceiro
- Some a frase do topo do painel ("Conta de posicionamento: ...").
- Some a etiqueta "DEMO" ao lado do nome do plano e o texto "Valores simulados".
- Na aba Repasses, some a linha "Repasses não se aplicam a esta conta."
- No lugar, fica apenas um pequeno ícone de cadeado cinza ao lado do nome do plano. Ao tocar (celular) ou passar o mouse, abre um balão curto: "Conta de posicionamento: sem repasses semanais. Bônus de indicação e pontos de equipe seguem normais."

## O que não muda
- Regras, valores, repasses, pontos e saldos.
- Etiqueta "DEMO" no painel do ADM continua igual.

## Detalhes técnicos
- Arquivo: `src/components/Partner/PartnerDashboard.tsx` (linhas ~627, ~717, ~732, ~909).
- Ícone `Lock` (lucide, h-3.5 w-3.5, text-muted-foreground) dentro de um `Popover` do shadcn (funciona por toque no celular), com `aria-label`.
- Depois de publicar, a caixa amarela antiga do print deixa de aparecer no site.

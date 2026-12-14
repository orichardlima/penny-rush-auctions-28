import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { PartnerPlan } from '@/hooks/usePartnerContract';
import { usePartnerCredit } from '@/hooks/usePartnerCredit';
import { DollarSign, UserPlus, Loader2, Minus, Plus, HandCoins, AlertTriangle } from 'lucide-react';

interface SponsorActivateDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  plans: PartnerPlan[];
  availableBalance: number;
  onSuccess: () => void;
}

const SponsorActivateDialog: React.FC<SponsorActivateDialogProps> = ({
  open,
  onOpenChange,
  plans,
  availableBalance,
  onSuccess,
}) => {
  const { toast } = useToast();
  const { hasCredit, availableCredit, isBlocked, refetch: refetchCredit } = usePartnerCredit();
  const [email, setEmail] = useState('');
  const [selectedPlanId, setSelectedPlanId] = useState('');
  const [cotas, setCotas] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [paymentSource, setPaymentSource] = useState<'balance' | 'credit'>('balance');
  const [checkingReferrer, setCheckingReferrer] = useState(false);
  const [referrerInfo, setReferrerInfo] = useState<{ userFound: boolean; referrerId: string | null; referrerName: string | null } | null>(null);
  const [referralCode, setReferralCode] = useState('');

  const checkReferrer = async () => {
    const value = email.trim();
    if (!value) { setReferrerInfo(null); return; }
    setCheckingReferrer(true);
    try {
      const { data, error } = await supabase.functions.invoke('sponsor-activate-partner', {
        body: { action: 'preview', referredEmail: value },
      });
      if (error) throw error;
      setReferrerInfo(data);
    } catch {
      setReferrerInfo(null);
    } finally {
      setCheckingReferrer(false);
    }
  };


  const selectedPlan = plans.find(p => p.id === selectedPlanId);
  const maxCotas = selectedPlan?.max_cotas || 1;
  const totalAporte = selectedPlan ? selectedPlan.aporte_value * cotas : 0;
  const sourceBalance = paymentSource === 'credit' ? availableCredit : availableBalance;
  const hasSufficientBalance = selectedPlan
    ? sourceBalance >= totalAporte && !(paymentSource === 'credit' && isBlocked)
    : false;

  const formatPrice = (value: number) =>
    new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);

  // Reset cotas when plan changes
  const handlePlanChange = (planId: string) => {
    setSelectedPlanId(planId);
    setCotas(1);
  };


  const handleSubmit = async () => {
    if (!email.trim() || !selectedPlanId) {
      toast({ variant: 'destructive', title: 'Preencha todos os campos' });
      return;
    }

    setSubmitting(true);
    try {
      const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
      if (sessionError || !sessionData.session) {
        throw new Error('Sua sessão expirou. Entre novamente e tente de novo.');
      }

      // Renova sempre antes desta operação financeira para não reutilizar um JWT
      // antigo que ainda esteja persistido no navegador.
      const { data: refreshed, error: refreshError } = await supabase.auth.refreshSession();
      if (refreshError || !refreshed.session) {
        throw new Error('Sua sessão expirou. Entre novamente e tente de novo.');
      }
      const accessToken = refreshed.session.access_token;

      const { data, error } = await supabase.functions.invoke('sponsor-activate-partner', {
        body: {
          referredEmail: email.trim(),
          planId: selectedPlanId,
          cotas,
          paymentSource,
          ...(referralCode.trim() ? { referralCode: referralCode.trim() } : {}),
        },
        headers: { Authorization: `Bearer ${accessToken}` },
      });


      if (error) {
        // Extrai a mensagem real retornada pela edge function (evita "non-2xx status code")
        let backendMessage = '';
        try {
          const ctx: any = (error as any).context;
          if (ctx && typeof ctx.json === 'function') {
            const body = await ctx.json();
            backendMessage = body?.error || '';
          }
        } catch { /* corpo não é JSON */ }
        throw new Error(backendMessage || error.message);
      }
      if (data?.error) throw new Error(data.error);

      toast({
        title: '✅ Parceiro ativado!',
        description: data.message,
      });

      setEmail('');
      setSelectedPlanId('');
      setCotas(1);
      setReferrerInfo(null);
      setReferralCode('');

      onOpenChange(false);
      refetchCredit();
      onSuccess();
    } catch (err: any) {
      toast({
        variant: 'destructive',
        title: 'Erro ao ativar parceiro',
        description: err.message || 'Tente novamente.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    if (!submitting) {
      setEmail('');
      setSelectedPlanId('');
      setCotas(1);
      setReferrerInfo(null);
      setReferralCode('');

      onOpenChange(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <UserPlus className="h-5 w-5" />
            Ativar Indicado
          </DialogTitle>
          <DialogDescription>
            Use seu saldo disponível{hasCredit ? ' ou o crédito de confiança' : ''} para ativar o plano de um parceiro indicado.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          {/* Fonte de pagamento */}
          {hasCredit && (
            <div className="space-y-2">
              <label className="text-sm font-medium">Fonte do pagamento</label>
              <div className="grid grid-cols-2 gap-2">
                <Button
                  type="button"
                  variant={paymentSource === 'balance' ? 'default' : 'outline'}
                  className="h-auto py-2 flex-col items-start"
                  onClick={() => setPaymentSource('balance')}
                  disabled={submitting}
                >
                  <span className="text-xs">Saldo próprio</span>
                  <span className="text-sm font-bold">{formatPrice(availableBalance)}</span>
                </Button>
                <Button
                  type="button"
                  variant={paymentSource === 'credit' ? 'default' : 'outline'}
                  className="h-auto py-2 flex-col items-start"
                  onClick={() => setPaymentSource('credit')}
                  disabled={submitting || isBlocked}
                >
                  <span className="text-xs flex items-center gap-1"><HandCoins className="h-3 w-3" /> Crédito</span>
                  <span className="text-sm font-bold">{formatPrice(availableCredit)}</span>
                </Button>
              </div>
              {isBlocked && (
                <p className="text-xs text-destructive flex items-center gap-1">
                  <AlertTriangle className="h-3 w-3" />
                  Crédito bloqueado: existe devolução vencida em aberto.
                </p>
              )}
              {paymentSource === 'credit' && !isBlocked && (
                <p className="text-xs text-muted-foreground">
                  O valor usado vira uma devolução a ser paga via PIX no prazo combinado.
                </p>
              )}
            </div>
          )}

          {/* Saldo atual */}
          <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
            <span className="text-sm text-muted-foreground">
              {paymentSource === 'credit' ? 'Crédito disponível:' : 'Seu saldo disponível:'}
            </span>
            <Badge variant="secondary" className="text-base font-bold">
              <DollarSign className="h-4 w-4 mr-1" />
              {formatPrice(sourceBalance)}
            </Badge>
          </div>


          {/* Email */}
          <div className="space-y-2">
            <label className="text-sm font-medium">Email do indicado</label>
            <Input
              type="email"
              placeholder="parceiro@email.com"
              value={email}
              onChange={(e) => { setEmail(e.target.value); setReferrerInfo(null); }}
              onBlur={checkReferrer}
              disabled={submitting}
            />
            {checkingReferrer && (
              <p className="text-xs text-muted-foreground flex items-center gap-1">
                <Loader2 className="h-3 w-3 animate-spin" /> Verificando vínculo de indicação...
              </p>
            )}
            {!checkingReferrer && referrerInfo?.userFound && referrerInfo.referrerId && (
              <p className="text-xs text-green-600">
                Indicador que será registrado: <strong>{referrerInfo.referrerName || 'Parceiro identificado'}</strong>
              </p>
            )}
            {!checkingReferrer && referrerInfo?.userFound === false && (
              <p className="text-xs text-destructive">
                Usuário não encontrado. Ele precisa estar cadastrado na plataforma.
              </p>
            )}
          </div>

          {/* Código de indicação (quando não há vínculo identificado) */}
          {!checkingReferrer && referrerInfo?.userFound && !referrerInfo.referrerId && (
            <div className="space-y-2">
              <div className="flex items-start gap-2 p-3 rounded-lg bg-destructive/10 border border-destructive/30">
                <AlertTriangle className="h-4 w-4 text-destructive mt-0.5" />
                <p className="text-xs text-destructive">
                  Este cadastro não tem indicador vinculado. Informe o código de indicação para que o contrato entre corretamente na rede.
                </p>
              </div>
              <label className="text-sm font-medium">Código de indicação</label>
              <Input
                placeholder="Ex.: A1B2C3D4"
                value={referralCode}
                onChange={(e) => setReferralCode(e.target.value.toUpperCase())}
                disabled={submitting}
              />
            </div>
          )}


          {/* Seletor de plano */}
          <div className="space-y-2">
            <label className="text-sm font-medium">Plano</label>
            <Select value={selectedPlanId} onValueChange={handlePlanChange} disabled={submitting}>
              <SelectTrigger aria-label="Selecione o plano">
                <SelectValue placeholder="Selecione o plano" />
              </SelectTrigger>
              <SelectContent>
                {plans.map((plan) => (
                  <SelectItem key={plan.id} value={plan.id}>
                    {plan.display_name} - {formatPrice(plan.aporte_value)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Seletor de cotas */}
          {selectedPlan && maxCotas > 1 && (
            <div className="space-y-2">
              <label className="text-sm font-medium">Quantidade de cotas</label>
              <div className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg">
                <Button aria-label="Diminuir quantidade"
                  type="button"
                  variant="outline"
                  size="icon"
                  className="h-8 w-8"
                  onClick={() => setCotas(Math.max(1, cotas - 1))}
                  disabled={cotas <= 1 || submitting}
                >
                  <Minus className="h-4 w-4" />
                </Button>
                <span className="text-lg font-bold w-8 text-center">{cotas}</span>
                <Button aria-label="Aumentar quantidade"
                  type="button"
                  variant="outline"
                  size="icon"
                  className="h-8 w-8"
                  onClick={() => setCotas(Math.min(maxCotas, cotas + 1))}
                  disabled={cotas >= maxCotas || submitting}
                >
                  <Plus className="h-4 w-4" />
                </Button>
                <span className="text-xs text-muted-foreground">(máx {maxCotas})</span>
              </div>
            </div>
          )}

          {/* Resumo */}
          {selectedPlan && (
            <div className="border rounded-lg p-3 space-y-1 text-sm">
              {cotas > 1 && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Cotas:</span>
                  <span className="font-medium">{cotas}x {selectedPlan.display_name}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-muted-foreground">Valor total:</span>
                <span className="font-medium">{formatPrice(totalAporte)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">
                  {paymentSource === 'credit' ? 'Crédito após ativação:' : 'Saldo após ativação:'}
                </span>
                <span className={`font-medium ${hasSufficientBalance ? 'text-green-600' : 'text-destructive'}`}>
                  {hasSufficientBalance
                    ? formatPrice(sourceBalance - totalAporte)
                    : paymentSource === 'credit' ? 'Crédito insuficiente' : 'Saldo insuficiente'}
                </span>
              </div>

              {(selectedPlan.bonus_bids || 0) * cotas > 0 && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Bônus de lances:</span>
                  <span className="font-medium text-primary">{(selectedPlan.bonus_bids || 0) * cotas} lances</span>
                </div>
              )}
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={handleClose} disabled={submitting}>
            Cancelar
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={
              submitting ||
              checkingReferrer ||
              !email.trim() ||
              !selectedPlanId ||
              !hasSufficientBalance ||
              (referrerInfo?.userFound === true && !referrerInfo.referrerId && !referralCode.trim())
            }

          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Processando...
              </>
            ) : (
              <>
                <UserPlus className="h-4 w-4" />
                Confirmar Ativação
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default SponsorActivateDialog;

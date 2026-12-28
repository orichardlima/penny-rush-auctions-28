import React, { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { usePartnerWithdrawals, PaymentDetails, WithdrawalSource } from '@/hooks/usePartnerWithdrawals';
import { useWithdrawalSettings } from '@/hooks/useWithdrawalSettings';
import { useWithdrawalBalances } from '@/hooks/useWithdrawalBalances';
import { PartnerContract } from '@/hooks/usePartnerContract';
import PartnerPaymentDetailsForm from './PartnerPaymentDetailsForm';
import PartnerWithdrawalDetailsDialog from './PartnerWithdrawalDetailsDialog';
import WithdrawalBalancesBreakdown from './WithdrawalBalancesBreakdown';
import {
  Wallet,
  ArrowUpRight,
  Clock,
  CheckCircle,
  XCircle,
  AlertCircle,
  CreditCard,
  Ban,
  FileSearch,
  Calculator,
  Percent,
  Handshake,
  Network

} from 'lucide-react';
import type { PartnerWithdrawal } from '@/hooks/usePartnerWithdrawals';

interface PartnerWithdrawalSectionProps {
  contract: PartnerContract & {
    pix_key?: string | null;
    pix_key_type?: string | null;
    bank_details?: any;
  };
  onRefresh?: () => void;
}

const PartnerWithdrawalSection: React.FC<PartnerWithdrawalSectionProps> = ({ contract, onRefresh }) => {
  const {
    withdrawals,
    loading,
    submitting,
    requestWithdrawal,
    updateContractPaymentDetails,
    calculateAvailableBalance,
    hasPendingWithdrawal
  } = usePartnerWithdrawals(contract.id);

  const { settings: wSettings, isWithdrawalWindowOpen, calculateFee, isZeroFeeDay, nextZeroFeeDate } = useWithdrawalSettings();
  const effectiveFeePct = isZeroFeeDay ? 0 : wSettings.feePercentage;
  const nextZeroFeeLabel = nextZeroFeeDate
    ? nextZeroFeeDate.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })
    : null;
  const { balances, loading: balancesLoading, refetch: refetchBalances } = useWithdrawalBalances();

  const [withdrawalAmount, setWithdrawalAmount] = useState('');
  const [withdrawalSource, setWithdrawalSource] = useState<WithdrawalSource>('partnership_repass');
  const [simulatorAmount, setSimulatorAmount] = useState('');
  const [isWithdrawDialogOpen, setIsWithdrawDialogOpen] = useState(false);
  const [isPaymentDialogOpen, setIsPaymentDialogOpen] = useState(false);
  const [detailsWithdrawal, setDetailsWithdrawal] = useState<PartnerWithdrawal | null>(null);
  const isSubmittingRef = useRef(false);

  useEffect(() => {
    refetchBalances();
  }, [withdrawals, refetchBalances]);

  const currentContractBalance = balances.contracts.find((c) => c.contract_id === contract.id);

  // Fonte oficial: saldo de repasse do contrato (partner_get_withdrawal_balances)
  const availableBalance = currentContractBalance?.available ?? 0;

  const windowStatus = isWithdrawalWindowOpen();
  const parsedAmount = parseFloat(withdrawalAmount) || 0;
  const feeInfo = calculateFee(parsedAmount);
  const parsedSimulator = parseFloat(simulatorAmount) || 0;
  const simulatorFee = calculateFee(parsedSimulator);

  const bonusAvailable = balances.bonus_available;
  const sourceMax =
    withdrawalSource === 'partnership_repass'
      ? availableBalance
      : withdrawalSource === 'network_bonus'
        ? bonusAvailable
        : availableBalance + bonusAvailable;
  const totalWithdrawable = availableBalance + bonusAvailable;


  // Ajusta automaticamente a origem selecionada quando só há saldo de bônus
  useEffect(() => {
    if (!isWithdrawDialogOpen) {
      if (availableBalance <= 0 && bonusAvailable > 0) {
        setWithdrawalSource('network_bonus');
      } else if (availableBalance > 0 && bonusAvailable <= 0) {
        setWithdrawalSource('partnership_repass');
      }
    }
  }, [availableBalance, bonusAvailable, isWithdrawDialogOpen]);

  const formatPrice = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(value);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'APPROVED':
        return <Badge className="bg-yellow-500/10 text-yellow-600 border-yellow-500/20"><Clock className="h-3 w-3 mr-1" />Aguardando Pagamento</Badge>;
      case 'PAID':
        return <Badge className="bg-green-500/10 text-green-600 border-green-500/20"><CheckCircle className="h-3 w-3 mr-1" />Pago</Badge>;
      case 'REJECTED':
        return <Badge className="bg-red-500/10 text-red-600 border-red-500/20"><XCircle className="h-3 w-3 mr-1" />Rejeitado</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const getSourceBadge = (w: PartnerWithdrawal) => {
    const src = w.balance_source || 'partnership_repass';
    if (src === 'network_bonus') {
      return <Badge variant="outline" className="text-blue-600 border-blue-500/30"><Network className="h-3 w-3 mr-1" />Bônus de Rede</Badge>;
    }
    if (src === 'mixed') {
      return (
        <Badge variant="outline" className="text-purple-600 border-purple-500/30">
          Misto
        </Badge>
      );
    }
    return <Badge variant="outline" className="text-primary border-primary/30"><Handshake className="h-3 w-3 mr-1" />Repasse</Badge>;
  };

  const hasPaymentDetails = !!contract.pix_key;
  const isButtonDisabled = totalWithdrawable <= 0 || hasPendingWithdrawal || contract.status !== 'ACTIVE' || (contract as any).financial_status !== 'paid' || !windowStatus.open || totalWithdrawable < wSettings.partnerMinWithdrawal;

  const handleRequestWithdrawal = async () => {
    // Trava sincrônica imediata contra duplo-clique (antes de qualquer await/setState async)
    if (isSubmittingRef.current) return;
    isSubmittingRef.current = true;

    try {
      const amount = parseFloat(withdrawalAmount);
      if (isNaN(amount) || amount <= 0) return;

      if (amount < wSettings.partnerMinWithdrawal) return;

      if (!hasPaymentDetails) {
        setIsWithdrawDialogOpen(false);
        setIsPaymentDialogOpen(true);
        return;
      }

      const fee = calculateFee(amount);
      const paymentDetails: PaymentDetails = {
        pix_key: contract.pix_key!,
        pix_key_type: (contract.pix_key_type as PaymentDetails['pix_key_type']) || 'cpf',
        holder_name: contract.bank_details?.holder_name
      };

      const result = await requestWithdrawal(
        amount,
        paymentDetails,
        {
          feePercentage: fee.feePercentage,
          feeAmount: fee.feeAmount,
          netAmount: fee.netAmount
        },
        withdrawalSource
      );
      if (result.success) {
        setWithdrawalAmount('');
        setIsWithdrawDialogOpen(false);
        await refetchBalances();
        onRefresh?.();
      }
    } finally {
      isSubmittingRef.current = false;
    }
  };


  const handleSavePaymentDetails = async (data: PaymentDetails) => {
    const result = await updateContractPaymentDetails(data);
    if (result.success) {
      setIsPaymentDialogOpen(false);
      onRefresh?.();
    }
    return result;
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="py-8 flex justify-center">
          <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary"></div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Alert explicativo sobre Saques */}
      <Alert className="bg-purple-50 border-purple-200 dark:bg-purple-950/50 dark:border-purple-800">
        <Wallet className="h-4 w-4 text-purple-600" />
        <AlertDescription className="text-sm">
          <strong>O que são Saques?</strong> Após seus repasses serem creditados pelo admin, 
          o valor fica disponível aqui para você transferir para sua conta PIX. 
          Saques aprovados são processados em até 48h úteis.
          <br />
          <strong>Titularidade:</strong> solicite saques apenas para conta ou chave PIX em seu nome.
          Pessoa física recebe só em conta de pessoa física (mesmo CPF); empresa, só em conta de empresa
          (mesmo CNPJ). O banco não aprova contas de terceiros.
        </AlertDescription>
      </Alert>

      {/* Regras de saque */}
      {!windowStatus.open && (
        <Alert className="bg-amber-50 border-amber-200 dark:bg-amber-950/50 dark:border-amber-800">
          <Ban className="h-4 w-4 text-amber-600" />
          <AlertDescription className="text-sm text-amber-700">
            <strong>Fora do horário de saque.</strong> {windowStatus.reason}
          </AlertDescription>
        </Alert>
      )}

      {/* Segunda Taxa Zero */}
      {isZeroFeeDay && (
        <Alert className="bg-green-50 border-green-200 dark:bg-green-950/40 dark:border-green-800">
          <AlertDescription className="text-sm text-green-700 dark:text-green-400">
            <strong>Hoje é Segunda Taxa Zero!</strong> Saques solicitados hoje não têm taxa.
          </AlertDescription>
        </Alert>
      )}
      {!isZeroFeeDay && nextZeroFeeLabel && wSettings.feePercentage > 0 && (
        <p className="text-xs text-muted-foreground text-center">
          Próxima Segunda Taxa Zero: <strong>{nextZeroFeeLabel}</strong> — saques nesse dia ficam sem taxa.
        </p>
      )}



      {/* Fluxo Visual */}
      <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground py-3 px-4 bg-muted/50 rounded-lg border border-dashed">
        <div className="flex items-center gap-1.5">
          <div className="w-2.5 h-2.5 rounded-full bg-green-500"></div>
          <span>Repasse Creditado</span>
        </div>
        <span className="text-muted-foreground/60">→</span>
        <div className="flex items-center gap-1.5">
          <div className="w-2.5 h-2.5 rounded-full bg-blue-500"></div>
          <span>Saldo Disponível</span>
        </div>
        <span className="text-muted-foreground/60">→</span>
        <div className="flex items-center gap-1.5">
          <div className="w-2.5 h-2.5 rounded-full bg-purple-500"></div>
          <span>Saque PIX</span>
        </div>
      </div>

      {/* Saldos separados por origem */}
      <WithdrawalBalancesBreakdown
        balances={balances}
        loading={balancesLoading}
        highlightContractId={contract.id}
      />

      {/* Saldo e Ações */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="border-l-4 border-l-primary">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Wallet className="h-4 w-4" />
              Disponível neste contrato (repasses)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-primary">{formatPrice(availableBalance)}</div>
            <p className="text-xs text-muted-foreground mt-1">
              Contrato #{contract.id.slice(0, 8).toUpperCase()} • Mínimo para saque: {formatPrice(wSettings.partnerMinWithdrawal)}
              {effectiveFeePct > 0 && ` • Taxa: ${effectiveFeePct}%`}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <CreditCard className="h-4 w-4" />
              Dados de Pagamento
            </CardTitle>
          </CardHeader>
          <CardContent>
            {hasPaymentDetails ? (
              <div className="space-y-1">
                <p className="font-medium">PIX: {contract.pix_key}</p>
                <p className="text-xs text-muted-foreground capitalize">Tipo: {contract.pix_key_type}</p>
                <Button variant="link" size="sm" className="p-0 h-auto" onClick={() => setIsPaymentDialogOpen(true)}>
                  Alterar dados
                </Button>
              </div>
            ) : (
              <div className="space-y-2">
                <p className="text-muted-foreground text-sm">Nenhum dado cadastrado</p>
                <Button variant="outline" size="sm" onClick={() => setIsPaymentDialogOpen(true)}>
                  <CreditCard className="h-4 w-4 mr-2" />
                  Cadastrar PIX
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Visualizador / Simulador de Taxa */}
      {effectiveFeePct > 0 && (
        <Card className="border-l-4 border-l-amber-500 bg-gradient-to-br from-amber-50/50 to-transparent dark:from-amber-950/20">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Calculator className="h-4 w-4 text-amber-600" />
              Simulador de Taxa de Saque
            </CardTitle>
            <CardDescription className="flex items-center gap-1.5">
              <Percent className="h-3 w-3" />
              Taxa atual: <strong>{effectiveFeePct}%</strong> sobre o valor solicitado
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-2">
              <Label htmlFor="simulator">Simule um valor de saque</Label>
              <div className="flex gap-2">
                <Input
                  id="simulator"
                  type="number"
                  step="0.01"
                  min={0}
                  value={simulatorAmount}
                  onChange={(e) => setSimulatorAmount(e.target.value)}
                  placeholder="Ex: 500.00"
                />
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setSimulatorAmount((Math.round(availableBalance * 100) / 100).toFixed(2))}
                  disabled={availableBalance <= 0}
                >
                  Usar saldo
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 pt-2">
              <div className="p-3 rounded-lg bg-background border text-center">
                <p className="text-[10px] uppercase tracking-wide text-muted-foreground">Solicitado</p>
                <p className="font-bold text-foreground mt-1">{formatPrice(parsedSimulator)}</p>
              </div>
              <div className="p-3 rounded-lg bg-amber-100/60 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-center">
                <p className="text-[10px] uppercase tracking-wide text-amber-700 dark:text-amber-400">Taxa ({effectiveFeePct}%)</p>
                <p className="font-bold text-amber-700 dark:text-amber-400 mt-1">-{formatPrice(simulatorFee.feeAmount)}</p>
              </div>
              <div className="p-3 rounded-lg bg-green-100/60 dark:bg-green-950/40 border border-green-200 dark:border-green-800 text-center">
                <p className="text-[10px] uppercase tracking-wide text-green-700 dark:text-green-400">Você recebe</p>
                <p className="font-bold text-green-700 dark:text-green-400 mt-1">{formatPrice(simulatorFee.netAmount)}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Botão de Solicitar Saque */}
      <Card>
        <CardContent className="py-4">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="font-medium">Solicitar Saque</h4>
              <p className="text-sm text-muted-foreground">
                {!windowStatus.open
                  ? `⏰ ${windowStatus.reason}`
                  : (contract as any).financial_status && (contract as any).financial_status !== 'paid'
                    ? '⚠️ Saques bloqueados por pendência financeira. Regularize seu pagamento.'
                    : hasPendingWithdrawal 
                      ? 'Você já possui uma solicitação aguardando pagamento'
                      : availableBalance < wSettings.partnerMinWithdrawal
                        ? `Saldo mínimo para saque: ${formatPrice(wSettings.partnerMinWithdrawal)}`
                        : availableBalance > 0 
                          ? 'Solicite a transferência do seu saldo disponível'
                          : 'Sem saldo disponível para saque'
                }
              </p>
            </div>
            
            <Dialog open={isWithdrawDialogOpen} onOpenChange={setIsWithdrawDialogOpen}>
              <DialogTrigger asChild>
                <Button disabled={isButtonDisabled}>
                  <ArrowUpRight className="h-4 w-4 mr-2" />
                  Solicitar Saque
                </Button>
              </DialogTrigger>
              <DialogContent className="max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>Solicitar Saque</DialogTitle>
                  <DialogDescription>
                    Escolha a origem do saldo e confirme a solicitação.
                  </DialogDescription>
                </DialogHeader>

                {/* Origens de saldo — seleção */}
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    aria-pressed={withdrawalSource === 'partnership_repass'}
                    onClick={() => setWithdrawalSource('partnership_repass')}
                    disabled={availableBalance <= 0}
                    className={`text-left rounded-lg border px-3 py-2 transition ${
                      withdrawalSource === 'partnership_repass'
                        ? 'border-primary bg-primary/10 ring-1 ring-primary'
                        : 'border-border bg-muted/30'
                    } disabled:opacity-50`}
                  >
                    <p className="text-[10px] uppercase tracking-wide text-muted-foreground flex items-center gap-1">
                      <Handshake className="h-3 w-3" /> Repasses da Parceria
                    </p>
                    <p className="text-lg font-bold text-primary mt-0.5">{formatPrice(availableBalance)}</p>
                    <p className="text-[10px] text-muted-foreground">
                      Contrato #{contract.id.slice(0, 8).toUpperCase()}
                      {currentContractBalance && currentContractBalance.repass_reserved > 0 &&
                        ` • ${formatPrice(currentContractBalance.repass_reserved)} reservado`}
                    </p>
                  </button>
                  <button
                    type="button"
                    aria-pressed={withdrawalSource === 'network_bonus'}
                    onClick={() => setWithdrawalSource('network_bonus')}
                    disabled={bonusAvailable <= 0}
                    className={`text-left rounded-lg border px-3 py-2 transition ${
                      withdrawalSource === 'network_bonus'
                        ? 'border-blue-500 bg-blue-500/10 ring-1 ring-blue-500'
                        : 'border-border bg-muted/30'
                    } disabled:opacity-50`}
                  >
                    <p className="text-[10px] uppercase tracking-wide text-muted-foreground flex items-center gap-1">
                      <Network className="h-3 w-3" /> Bônus de Rede
                    </p>
                    <p className="text-lg font-bold text-blue-600 dark:text-blue-400 mt-0.5">
                      {formatPrice(bonusAvailable)}
                    </p>
                    <p className="text-[10px] text-muted-foreground">
                      Carteira independente (não consome teto)
                      {balances.bonus_reserved > 0 && ` • ${formatPrice(balances.bonus_reserved)} reservado`}
                    </p>
                  </button>
                </div>

                {availableBalance > 0 && bonusAvailable > 0 && (
                  <button
                    type="button"
                    aria-pressed={withdrawalSource === 'mixed'}
                    onClick={() => setWithdrawalSource('mixed')}
                    className={`w-full text-left rounded-lg border px-3 py-2 transition ${
                      withdrawalSource === 'mixed'
                        ? 'border-purple-500 bg-purple-500/10 ring-1 ring-purple-500'
                        : 'border-border bg-muted/30'
                    }`}
                  >
                    <p className="text-xs font-medium">Usar as duas origens (misto)</p>
                    <p className="text-[10px] text-muted-foreground">
                      Total disponível: {formatPrice(totalWithdrawable)} — consome primeiro os repasses.
                    </p>
                  </button>
                )}

                {!hasPaymentDetails && (
                  <Alert>
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription>
                      Você precisa cadastrar seus dados de pagamento (PIX) antes de solicitar um saque.
                    </AlertDescription>
                  </Alert>
                )}

                <div className="space-y-4 py-4">
                  <div className="space-y-2">
                    <Label htmlFor="amount">Valor do Saque</Label>
                    <Input
                      id="amount"
                      aria-invalid={parsedAmount > sourceMax}
                      aria-describedby={parsedAmount > sourceMax ? "partner-withdrawal-limit partner-withdrawal-error" : "partner-withdrawal-limit"}
                      type="number"
                      step="0.01"
                      min={wSettings.partnerMinWithdrawal}
                      max={sourceMax}
                      value={withdrawalAmount}
                      onChange={(e) => setWithdrawalAmount(e.target.value)}
                      placeholder={`Mínimo ${wSettings.partnerMinWithdrawal.toFixed(2)}`}
                    />
                    <p id="partner-withdrawal-limit" className="text-[11px] text-muted-foreground">
                      Disponível nesta origem: {formatPrice(sourceMax)}
                    </p>
                    {parsedAmount > sourceMax && (
                      <p id="partner-withdrawal-error" className="text-[11px] text-destructive">
                        Valor acima do saldo disponível na origem selecionada.
                      </p>
                    )}
                  </div>


                  {/* Fee preview */}
                  {parsedAmount > 0 && effectiveFeePct > 0 && (
                    <div className="space-y-2">
                      <p className="text-sm font-medium text-amber-700 dark:text-amber-400 flex items-center gap-1.5">
                        <Calculator className="h-3.5 w-3.5" />
                        Detalhamento da taxa ({effectiveFeePct}%)
                      </p>
                      <div className="grid grid-cols-3 gap-2">
                        <div className="p-2.5 rounded-lg bg-muted border text-center">
                          <p className="text-[10px] uppercase text-muted-foreground">Solicitado</p>
                          <p className="font-semibold text-sm mt-0.5">{formatPrice(parsedAmount)}</p>
                        </div>
                        <div className="p-2.5 rounded-lg bg-amber-100/60 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-center">
                          <p className="text-[10px] uppercase text-amber-700 dark:text-amber-400">Taxa</p>
                          <p className="font-semibold text-sm text-amber-700 dark:text-amber-400 mt-0.5">-{formatPrice(feeInfo.feeAmount)}</p>
                        </div>
                        <div className="p-2.5 rounded-lg bg-green-100/60 dark:bg-green-950/40 border border-green-200 dark:border-green-800 text-center">
                          <p className="text-[10px] uppercase text-green-700 dark:text-green-400">Líquido</p>
                          <p className="font-bold text-sm text-green-700 dark:text-green-400 mt-0.5">{formatPrice(feeInfo.netAmount)}</p>
                        </div>
                      </div>
                    </div>
                  )}

                  {hasPaymentDetails && (
                    <div className="p-3 bg-muted rounded-lg text-sm">
                      <p className="font-medium">Dados de recebimento:</p>
                      <p>PIX: {contract.pix_key}</p>
                      <p className="text-muted-foreground capitalize">Tipo: {contract.pix_key_type}</p>
                    </div>
                  )}

                  <Button 
                    variant="link" 
                    size="sm" 
                    className="p-0"
                    onClick={() => setWithdrawalAmount((Math.round(sourceMax * 100) / 100).toFixed(2))}
                  >
                    Usar saldo total
                  </Button>
                </div>

                <DialogFooter>
                  <Button variant="outline" onClick={() => setIsWithdrawDialogOpen(false)}>
                    Cancelar
                  </Button>
                  <Button 
                    onClick={handleRequestWithdrawal}
                    disabled={submitting || !withdrawalAmount || parsedAmount < wSettings.partnerMinWithdrawal || Math.round(parsedAmount * 100) > Math.round(sourceMax * 100)}
                  >

                    {submitting ? 'Enviando...' : hasPaymentDetails ? 'Confirmar Saque' : 'Cadastrar PIX'}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        </CardContent>
      </Card>

      {/* Histórico de Saques */}
      <Card>
        <CardHeader>
          <CardTitle>Histórico de Saques</CardTitle>
          <CardDescription>Todas as suas solicitações de saque</CardDescription>
        </CardHeader>
        <CardContent>
          {withdrawals.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Data</TableHead>
                  <TableHead>Origem</TableHead>
                  <TableHead>Valor Bruto</TableHead>

                  <TableHead>Taxa</TableHead>
                  <TableHead>Valor Líquido Registrado</TableHead>
                  <TableHead>PIX</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Observação</TableHead>
                  <TableHead className="text-right">Detalhes</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {withdrawals.map((withdrawal, idx) => {
                  // Saques estão ordenados desc por created_at — o "anterior" é o próximo no array
                  const previous = withdrawals[idx + 1];
                  const feePct = Number(withdrawal.fee_percentage || 0);
                  const feeAmt = Number(withdrawal.fee_amount || 0);
                  const netAmt = Number(withdrawal.net_amount || withdrawal.amount);
                  return (
                    <TableRow key={withdrawal.id}>
                      <TableCell className="text-sm">{formatDate(withdrawal.requested_at)}</TableCell>
                      <TableCell>{getSourceBadge(withdrawal)}</TableCell>
                      <TableCell className="font-medium">{formatPrice(withdrawal.amount)}</TableCell>

                      <TableCell className="text-sm">
                        {feeAmt > 0 ? (
                          <span className="text-amber-600 dark:text-amber-400">
                            -{formatPrice(feeAmt)} <span className="text-xs text-muted-foreground">({feePct}%)</span>
                          </span>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </TableCell>
                      <TableCell className="font-semibold text-green-600 dark:text-green-400">
                        {formatPrice(netAmt)}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {withdrawal.payment_details?.pix_key || '-'}
                      </TableCell>
                      <TableCell>{getStatusBadge(withdrawal.status)}</TableCell>
                      <TableCell className="text-sm">
                        {withdrawal.status === 'PAID' && withdrawal.paid_at && (
                          <span className="text-green-600">Marcado como pago em {formatDate(withdrawal.paid_at)}</span>
                        )}
                        {withdrawal.status === 'REJECTED' && withdrawal.rejection_reason && (
                          <span className="text-red-600">{withdrawal.rejection_reason}</span>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setDetailsWithdrawal({ ...withdrawal, _previousDate: previous?.requested_at ?? null } as any)}
                        >
                          <FileSearch className="h-4 w-4 mr-1" />
                          Ver
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              <Wallet className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>Nenhum saque solicitado</p>
              <p className="text-sm">Solicite seu primeiro saque quando tiver saldo disponível</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Dialog para Dados de Pagamento */}
      <Dialog open={isPaymentDialogOpen} onOpenChange={setIsPaymentDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Dados de Pagamento</DialogTitle>
            <DialogDescription>
              Configure sua chave PIX para receber os saques
            </DialogDescription>
          </DialogHeader>
          <PartnerPaymentDetailsForm
            initialData={{
              pix_key: contract.pix_key || undefined,
              pix_key_type: (contract.pix_key_type as PaymentDetails['pix_key_type']) || undefined,
              holder_name: contract.bank_details?.holder_name
            }}
            onSave={handleSavePaymentDetails}
            loading={submitting}
            compact
          />
        </DialogContent>
      </Dialog>

      {/* Dialog de Detalhes do Saque */}
      <PartnerWithdrawalDetailsDialog
        open={!!detailsWithdrawal}
        onOpenChange={(open) => !open && setDetailsWithdrawal(null)}
        withdrawal={detailsWithdrawal}
        previousWithdrawalDate={(detailsWithdrawal as any)?._previousDate ?? null}
        contractId={contract.id}
      />
    </div>
  );
};

export default PartnerWithdrawalSection;

import { useQuery } from '@tanstack/react-query';
import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { usePartnerContract, PartnerPaymentData, PartnerUpgradePaymentData } from '@/hooks/usePartnerContract';
import { supabase } from '@/integrations/supabase/client';
import { usePartnerEarlyTermination } from '@/hooks/usePartnerEarlyTermination';
import { useSystemSettings } from '@/hooks/useSystemSettings';
import { useCurrentWeekRevenue } from '@/hooks/useCurrentWeekRevenue';
import { getPartnerReferralCodeFromUrlOrStorage, clearPartnerReferralTracking } from '@/hooks/usePartnerReferralTracking';
import { parseLocalDate, formatWeekRange } from '@/hooks/useAdminPartners';
import { 
  Wallet, 
  TrendingUp, 
  Target, 
  Calendar, 
  DollarSign,
  CheckCircle,
  CheckCircle2,
  Clock,
  AlertCircle,
  AlertTriangle,
  RefreshCw,
  ArrowUpRight,
  Users,
  CalendarDays,
  BanknoteIcon,
  Timer,
  Zap,
  Lock,
  Info
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { PartnerPlanCard } from './PartnerPlanCard';
import PartnerReferralSection from './PartnerReferralSection';
import PartnerEarlyTerminationDialog from './PartnerEarlyTerminationDialog';
import PartnerWithdrawalSection from './PartnerWithdrawalSection';
import PartnerUpgradeDialog from './PartnerUpgradeDialog';
import PartnerAddPlanDialog from './PartnerAddPlanDialog';
import { PartnerBadge } from './PartnerBadge';
import { PartnerCareerRankBadge } from './PartnerCareerRankBadge';
import { usePartnerReferrals } from '@/hooks/usePartnerReferrals';
import { useExpansionCareer } from '@/hooks/useExpansionCareer';
import { FileText, GraduationCap, GitBranch, HelpCircle, Megaphone } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { HoverCard, HoverCardContent, HoverCardTrigger } from '@/components/ui/hover-card';
import ExpansionProgramSection from './Expansion/ExpansionProgramSection';

import DailyRevenueBars from './DailyRevenueBars';
import AdCenterDashboard from './AdCenterDashboard';
import { useAdCenter } from '@/hooks/useAdCenter';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';
import { sumPaidWithdrawals } from '@/lib/partnerWithdrawalTotals';
import { PartnerPixPaymentModal } from './PartnerPixPaymentModal';
import { PartnerContractTermsDialog } from './PartnerContractTermsDialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface PartnerDashboardProps {
  preselectedPlanId?: string | null;
}

const PartnerDashboard: React.FC<PartnerDashboardProps> = ({ preselectedPlanId }) => {
  const { user, profile } = useAuth();
  const { 
    contract, 
    payouts: rawPayouts, 
    plans, 
    loading, 
    submitting,
    createContract,
    upgradeContract,
    upgradeCotasContract,
    getProgress,
    getLastPayout,
    canUpgrade,
    refreshData 
  } = usePartnerContract();
  
  const additionsQuery = useQuery({
    queryKey: ['partner-plan-additions', contract?.id],
    enabled: !!contract?.id,
    queryFn: async () => {
      const { data, error } = await supabase.from('partner_plan_additions')
        .select('id,selected_plan_name,selected_cotas,amount,status,confirmed_at')
        .eq('partner_contract_id', contract!.id).eq('status','completed').order('confirmed_at', {ascending:false});
      if (error) throw error;
      return data || [];
    }
  });
  const { getSettingValue } = useSystemSettings();
  const { fetchPendingRequest } = usePartnerEarlyTermination();
  const { totalPoints, loading: referralLoading } = usePartnerReferrals();
  const { career, loading: careerLoading } = useExpansionCareer();
  
  // Pontos para graduação = volume qualificado oficial
  const graduationPoints = career?.next_rank_qualified_points ?? 0;
  const graduationRequired = career?.next_rank_required_points ?? 0;
  const levelProgress = graduationRequired > 0 ? (graduationPoints / graduationRequired) * 100 : 0;
  
  // Current week revenue for animated bars
  const currentWeekRevenue = useCurrentWeekRevenue(contract);
  const { weekProgress } = useAdCenter(contract?.id);

  // Contas de posicionamento: repasses apenas para exibição (não creditados, não sacáveis)
  const isDisplayOnly = contract?.is_demo === true;
  const { data: displayPayouts } = useQuery({
    queryKey: ['partner-display-payouts', contract?.id],
    enabled: !!contract?.id && isDisplayOnly,
    queryFn: async () => {
      const { data, error } = await (supabase.rpc as any)('partner_get_display_payouts', { p_contract_id: contract!.id });
      if (error) throw error;
      return (data || []) as any[];
    },
  });
  const {
    data: paidWithdrawalTotals,
    isLoading: paidWithdrawalsLoading,
    isError: paidWithdrawalsError,
  } = useQuery({
    queryKey: ['partner-paid-withdrawal-totals', contract?.id],
    enabled: !!contract?.id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('partner_withdrawals')
        .select('status, amount, net_amount')
        .eq('partner_contract_id', contract!.id)
        .eq('status', 'PAID');
      if (error) throw error;
      return sumPaidWithdrawals(data || []);
    },
  });

  const payouts = useMemo(
    () => (isDisplayOnly ? ([...(displayPayouts || [])].reverse() as typeof rawPayouts) : rawPayouts),
    [isDisplayOnly, displayPayouts, rawPayouts]
  );
  const displayReceived = isDisplayOnly
    ? (displayPayouts || []).reduce((sum, p) => sum + Number(p.amount || 0), 0)
    : contract?.total_received ?? 0;

  // Buscar pontos de carreira por plano
  const [planCareerPoints, setPlanCareerPoints] = useState<Record<string, number>>({});
  useEffect(() => {
    const fetchCareerPoints = async () => {
      const { data } = await supabase
        .from('partner_level_points')
        .select('plan_name, points');
      if (data) {
        const map: Record<string, number> = {};
        data.forEach((row: any) => { map[row.plan_name] = row.points; });
        setPlanCareerPoints(map);
      }
    };
    fetchCareerPoints();
  }, []);
  
  const weeklyPaymentDay = getSettingValue('partner_weekly_payment_day', 5);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [activeTab, setActiveTab] = useState('payouts');

  // Abertura direta por URL (?tab=expansion&secao=historico)
  // "binary" permanece aceito apenas como compatibilidade de links históricos
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const rawTab = params.get('tab');
    if (!rawTab) return;
    const tab = rawTab === 'binary' ? 'expansion' : rawTab;
    const valid = ['payouts', 'ads', 'withdrawals', 'referrals', 'expansion'];
    if (!valid.includes(tab)) return;
    setActiveTab(tab);
    const secao = params.get('secao');
    if (tab === 'expansion' && secao === 'historico') {
      setTimeout(() => {
        document.getElementById('expansao-historico')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 600);
    }
  }, []);
  const [creatingContract, setCreatingContract] = useState(false);
  
  // Estado para modal de pagamento PIX
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [paymentData, setPaymentData] = useState<PartnerPaymentData | null>(null);
  
  // Estado para modal de pagamento PIX de upgrade
  const [upgradePaymentModalOpen, setUpgradePaymentModalOpen] = useState(false);
  const [upgradePaymentData, setUpgradePaymentData] = useState<PartnerUpgradePaymentData | null>(null);

  // Estado para dialog de contrato de participação
  const [contractTermsOpen, setContractTermsOpen] = useState(false);
  const [pendingPlanId, setPendingPlanId] = useState<string | null>(null);
  const [pendingReferralCode, setPendingReferralCode] = useState<string | undefined>(undefined);
  const [pendingCotas, setPendingCotas] = useState<number>(1);

  // Estado para regularização de pagamento
  const [regularizationLoading, setRegularizationLoading] = useState(false);
  const [regularizationPaymentData, setRegularizationPaymentData] = useState<any>(null);
  const [regularizationModalOpen, setRegularizationModalOpen] = useState(false);

  // Estado para código de indicação manual
  const [manualReferralCode, setManualReferralCode] = useState<string>(() => {
    return getPartnerReferralCodeFromUrlOrStorage() || '';
  });

  // Helper to get the effective referral code (manual field > fallback)
  const getEffectiveReferralCode = (): string | undefined => {
    const trimmed = manualReferralCode.trim().toUpperCase();
    if (trimmed) return trimmed;
    const fallback = getPartnerReferralCodeFromUrlOrStorage();
    return fallback || undefined;
  };

  // Abre o dialog de termos antes de gerar o PIX
  const handlePlanSelectWithTerms = (planId: string, cotas: number = 1, referralCode?: string) => {
    setPendingPlanId(planId);
    setPendingReferralCode(referralCode);
    setPendingCotas(cotas);
    setContractTermsOpen(true);
  };

  // Chamado após aceitar os termos
  const handleContractAccepted = () => {
    setContractTermsOpen(false);
    if (pendingPlanId) {
      handlePlanSelect(pendingPlanId, pendingCotas, pendingReferralCode);
    }
    setPendingPlanId(null);
    setPendingReferralCode(undefined);
    setPendingCotas(1);
  };
  const handlePlanSelect = async (planId: string, cotas: number = 1, referralCode?: string) => {
    console.log('[PartnerDashboard] Selecionando plano:', planId, 'cotas:', cotas, 'referral:', referralCode);
    
    const result = await createContract(planId, referralCode, cotas);
    
    if (result.success && result.paymentData) {
      // Abrir modal de pagamento PIX
      setPaymentData(result.paymentData);
      setPaymentModalOpen(true);
      // Limpar código de indicação após criar pagamento
      clearPartnerReferralTracking();
    }
  };

  // Callback quando pagamento é confirmado
  const handlePaymentSuccess = () => {
    setPaymentModalOpen(false);
    setPaymentData(null);
    refreshData();
  };

  // Callback para upgrade com pagamento PIX
  const handleUpgradePaymentData = (data: PartnerUpgradePaymentData) => {
    console.log('[PartnerDashboard] Recebeu dados de pagamento de upgrade:', data);
    setUpgradePaymentData(data);
    setUpgradePaymentModalOpen(true);
  };

  // Callback quando pagamento de upgrade é confirmado
  const handleUpgradePaymentSuccess = () => {
    setUpgradePaymentModalOpen(false);
    setUpgradePaymentData(null);
    refreshData();
    additionsQuery.refetch();
  };

  // Regularização de pagamento
  const handleRegularize = async () => {
    if (!contract || !user || !profile) return;
    setRegularizationLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('partner-regularize-payment', {
        body: {
          contractId: contract.id,
          userId: user.id,
          userEmail: user.email || '',
          userName: profile.full_name || '',
          userCpf: profile.cpf || ''
        }
      });

      if (error || data?.error) {
        console.error('Regularization payment error:', data?.error || error);
        return;
      }

      setRegularizationPaymentData(data);
      setRegularizationModalOpen(true);
    } catch (err) {
      console.error('Regularization error:', err);
    } finally {
      setRegularizationLoading(false);
    }
  };

  const handleRegularizationSuccess = () => {
    setRegularizationModalOpen(false);
    setRegularizationPaymentData(null);
    refreshData();
  };

  // Scroll para o plano pré-selecionado (apenas destaque visual, sem auto-abrir contrato)
  
  const getDayName = (day: number) => {
    const days = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'];
    return days[day] || 'Sexta-feira';
  };

  // Generate dynamic example for tooltip based on weeklyPaymentDay
  const getDynamicPayoutExample = React.useMemo(() => {
    // Example week: Monday 06/01 to Sunday 12/01
    const exampleWeekStart = new Date(2025, 0, 6);  // 06/01 (Monday)
    const exampleWeekEnd = new Date(2025, 0, 12);   // 12/01 (Sunday)
    
    // Payment is on weeklyPaymentDay of the SAME week
    const paymentDate = new Date(exampleWeekStart);
    
    // Advance to the payment day within the same week
    let daysToAdd = weeklyPaymentDay - 1; // 1 = Monday
    if (daysToAdd < 0) daysToAdd += 7;
    paymentDate.setDate(paymentDate.getDate() + daysToAdd);
    
    const dayNames = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
    
    return {
      weekStart: '06/01',
      weekEnd: '12/01',
      paymentDate: paymentDate.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }),
      paymentDayName: dayNames[weeklyPaymentDay]
    };
  }, [weeklyPaymentDay]);

  // Calculate next payment day (within the CURRENT week)
  const getNextPaymentInfo = React.useMemo(() => {
    const today = new Date();
    const currentDay = today.getDay();
    let daysUntil = weeklyPaymentDay - currentDay;
    
    // If the payment day has passed this week, go to next week
    // If it's today (daysUntil === 0), payment is today
    if (daysUntil < 0) daysUntil += 7;
    
    const nextPaymentDate = new Date(today);
    nextPaymentDate.setDate(today.getDate() + daysUntil);
    
    return {
      date: nextPaymentDate,
      daysUntil,
      formatted: nextPaymentDate.toLocaleDateString('pt-BR', { 
        weekday: 'long', 
        day: '2-digit', 
        month: '2-digit' 
      })
    };
  }, [weeklyPaymentDay]);

  // Get current week period (Monday to Sunday)
  const getCurrentWeekPeriod = React.useMemo(() => {
    const today = new Date();
    const dayOfWeek = today.getDay();
    const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
    
    const monday = new Date(today);
    monday.setDate(today.getDate() + diffToMonday);
    
    const sunday = new Date(monday);
    sunday.setDate(monday.getDate() + 6);
    
    return {
      start: monday,
      end: sunday,
      formatted: `${monday.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })} - ${sunday.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' })}`
    };
  }, []);

  // Get the reference period for the next payout (the CURRENT week - paid on Sunday of same week)
  const getPayoutReferencePeriod = React.useMemo(() => {
    const today = new Date();
    const currentDay = today.getDay();
    
    // Calculate days until next payment day
    let daysUntilPayment = weeklyPaymentDay - currentDay;
    if (daysUntilPayment < 0) daysUntilPayment += 7;
    
    // The next payment date
    const nextPaymentDate = new Date(today);
    nextPaymentDate.setDate(today.getDate() + daysUntilPayment);
    
    // The reference period is the SAME week as the payment
    // Find the Monday of the payment week
    const paymentDayOfWeek = nextPaymentDate.getDay();
    const daysToMonday = paymentDayOfWeek === 0 ? 6 : paymentDayOfWeek - 1;
    
    const periodStart = new Date(nextPaymentDate);
    periodStart.setDate(nextPaymentDate.getDate() - daysToMonday);
    
    // Period ends on Sunday of that same week
    const periodEnd = new Date(periodStart);
    periodEnd.setDate(periodStart.getDate() + 6);
    
    return {
      start: periodStart,
      end: periodEnd,
      formatted: `${periodStart.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })} - ${periodEnd.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })}`
    };
  }, [weeklyPaymentDay]);

  // Get when the current week will be paid (payment is on the SAME week)
  const getCurrentWeekPaymentDate = React.useMemo(() => {
    const today = new Date();
    const currentDay = today.getDay();
    
    // Find the Monday of current week
    const diffToMonday = currentDay === 0 ? -6 : 1 - currentDay;
    const monday = new Date(today);
    monday.setDate(today.getDate() + diffToMonday);
    monday.setHours(0, 0, 0, 0);
    
    // Payment is on weeklyPaymentDay of the SAME week
    // weeklyPaymentDay: 0 = Sunday, 1 = Monday, etc.
    const paymentDate = new Date(monday);
    let daysToAdd = weeklyPaymentDay - 1; // Monday is day 1
    if (daysToAdd < 0) daysToAdd += 7; // If Sunday (0), add 6 days from Monday
    paymentDate.setDate(monday.getDate() + daysToAdd);
    
    return {
      date: paymentDate,
      formatted: paymentDate.toLocaleDateString('pt-BR', { 
        weekday: 'long', 
        day: '2-digit', 
        month: '2-digit' 
      })
    };
  }, [weeklyPaymentDay]);
  
  React.useEffect(() => {
    if (contract?.id) {
      fetchPendingRequest(contract.id);
    }
  }, [contract?.id, fetchPendingRequest]);
  
  // Prepare chart data from payouts
  const chartData = React.useMemo(() => {
    return payouts
      .slice(0, 10)
      .reverse()
      .map((p) => {
        const start = parseLocalDate(p.period_start);
        return {
          semana: `${start.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })}`,
          valor: p.amount,
          status: p.status
        };
      });
  }, [payouts]);
  
  // Calculate totals for summary
  const payoutTotals = React.useMemo(() => {
    const paidPayouts = payouts.filter(p => p.status === 'PAID');
    const totalPaid = paidPayouts.reduce((sum, p) => sum + p.amount, 0);
    const averagePayout = paidPayouts.length > 0 ? totalPaid / paidPayouts.length : 0;
    return { totalPaid, totalWeeks: payouts.length, averagePayout, paidCount: paidPayouts.length };
  }, [payouts]);

  // Filter payouts based on status
  const filteredPayouts = React.useMemo(() => {
    if (statusFilter === 'all') return payouts;
    return payouts.filter(p => p.status === statusFilter);
  }, [payouts, statusFilter]);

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
      year: 'numeric'
    });
  };

  // Use formatWeekRange from useAdminPartners to avoid timezone issues
  const formatPeriod = formatWeekRange;

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'ACTIVE':
        return <Badge className="bg-green-500/10 text-green-600 border-green-500/20">Ativo</Badge>;
      case 'CLOSED':
        return <Badge className="bg-gray-500/10 text-gray-600 border-gray-500/20">Encerrado</Badge>;
      case 'SUSPENDED':
        return <Badge className="bg-red-500/10 text-red-600 border-red-500/20">Suspenso</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const getPayoutStatusBadge = (status: string) => {
    switch (status) {
      case 'PAID':
        return <Badge className="bg-green-500/10 text-green-600 border-green-500/20">Creditado</Badge>;
      case 'CANCELLED':
        return <Badge className="bg-red-500/10 text-red-600 border-red-500/20">Cancelado</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  // Se não tem contrato, mostrar planos disponíveis
  if (!contract) {
    return (
      <div className="space-y-6">
        <div className="text-center space-y-2">
          <h1 className="text-2xl font-bold">Seja um Parceiro de Expansão</h1>
          <p className="text-muted-foreground">
            Escolha um plano de participação e participe de repasses semanais, proporcionais ao faturamento da plataforma
          </p>
        </div>

        {/* Campo de código de indicação */}
        <Card className="border-dashed">
          <CardContent className="p-4">
            <div className="flex flex-col sm:flex-row sm:items-end gap-3">
              <div className="flex-1 space-y-1.5">
                <Label htmlFor="referral-code" className="text-sm font-medium">
                  Código de Indicação (opcional)
                </Label>
                <div className="relative">
                  <Input
                    id="referral-code"
                    placeholder="Ex: MARIANO123"
                    value={manualReferralCode}
                    onChange={(e) => setManualReferralCode(e.target.value.toUpperCase())}
                    maxLength={30}
                    className="uppercase"
                  />
                  {manualReferralCode.trim() && (
                    <CheckCircle2 className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-green-600" />
                  )}
                </div>
                <p className="text-xs text-muted-foreground">
                  Se você recebeu um link de indicação de um parceiro, insira o código aqui para ser vinculado à rede dele.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {plans.map((plan) => (
            <PartnerPlanCard
              key={plan.id}
              plan={plan}
              binaryPoints={planCareerPoints[plan.name] || 0}
              onSelect={(planId, cotas) => {
                const referralCode = getEffectiveReferralCode();
                console.log('[PartnerDashboard] Selecionando plano manualmente com referral:', referralCode, 'cotas:', cotas);
                handlePlanSelectWithTerms(planId, cotas, referralCode);
              }}
              loading={submitting}
              highlighted={plan.id === preselectedPlanId}
            />
          ))}
        </div>

        <Card className="bg-muted/50">
          <CardContent className="p-6">
            <h2 className="font-semibold mb-4">Como funciona o modelo?</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
              <div className="flex items-start gap-3">
                <div className="p-2 bg-primary/10 rounded-full">
                  <DollarSign className="h-4 w-4 text-primary" />
                </div>
                <div>
                  <p className="font-medium">Seu Aporte</p>
                  <p className="text-muted-foreground">Contribui para operação e crescimento da plataforma</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="p-2 bg-green-500/10 rounded-full">
                  <TrendingUp className="h-4 w-4 text-green-600" />
                </div>
                <div>
                  <p className="font-medium">Origem dos Repasses</p>
                  <p className="text-muted-foreground">Parcela do faturamento real da plataforma</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="p-2 bg-amber-500/10 rounded-full">
                  <Target className="h-4 w-4 text-amber-600" />
                </div>
                <div>
                  <p className="font-medium">Limites Claros</p>
                  <p className="text-muted-foreground">Teto e limite semanal definidos em contrato</p>
                </div>
              </div>
            </div>
            <p className="text-xs text-muted-foreground text-center mt-4">
              Os repasses são proporcionais ao desempenho da plataforma. Não há garantia de valor mínimo ou prazo.
            </p>
          </CardContent>
        </Card>

        {/* Dialog de Contrato de Participação */}
        {pendingPlanId && (() => {
          const selectedPlan = plans.find(p => p.id === pendingPlanId);
          return selectedPlan ? (
            <PartnerContractTermsDialog
              open={contractTermsOpen}
              onClose={() => {
                setContractTermsOpen(false);
                setPendingPlanId(null);
                setPendingReferralCode(undefined);
              }}
              onAccept={handleContractAccepted}
              plan={selectedPlan}
              loading={submitting}
            />
          ) : null;
        })()}

        {/* Modal de Pagamento PIX */}
        {paymentData && (
          <PartnerPixPaymentModal
            open={paymentModalOpen}
            onClose={() => {
              setPaymentModalOpen(false);
              setPaymentData(null);
            }}
            paymentData={{
              paymentId: paymentData.paymentId,
            gateway: paymentData.gateway, chargeId: paymentData.chargeId, externalReference: paymentData.externalReference,
              qrCode: paymentData.qrCode,
              qrCodeBase64: paymentData.qrCodeBase64,
              pixCopyPaste: paymentData.pixCopyPaste
            }}
            planInfo={{
              name: paymentData.planName,
              aporteValue: paymentData.aporteValue,
              bonusBids: paymentData.bonusBids
            }}
            intentId={paymentData.intentId}
            onSuccess={handlePaymentSuccess}
          />
        )}
      </div>
    );
  }

  const progress = isDisplayOnly && contract
    ? {
        percentage: Math.min((displayReceived / contract.total_cap) * 100, 100),
        remaining: Math.max(contract.total_cap - displayReceived, 0),
      }
    : getProgress();
  const lastPayout = getLastPayout();
  const isDemo = contract?.is_demo === true;


  return (
    <div className="space-y-6">
      {/* Financial Status Banner */}
      {contract.financial_status && contract.financial_status !== 'paid' && (
        <Alert className={cn(
          "border",
          contract.financial_status === 'pending_payment' 
            ? "border-yellow-400 bg-yellow-50 dark:bg-yellow-950 dark:border-yellow-700"
            : "border-red-400 bg-red-50 dark:bg-red-950 dark:border-red-700"
        )}>
          <AlertTriangle className={cn("h-5 w-5", contract.financial_status === 'pending_payment' ? "text-yellow-600" : "text-red-600")} />
          <AlertDescription className={cn(contract.financial_status === 'pending_payment' ? "text-yellow-800 dark:text-yellow-200" : "text-red-800 dark:text-red-200")}>
            {contract.financial_status === 'pending_payment' ? (
              <>
                <strong className="text-base">⏳ Pagamento Pendente</strong>
                <br />
                Identificamos uma pendência financeira no seu contrato. Algumas funções estão temporariamente limitadas até a regularização.
              </>
            ) : (
              <>
                <strong className="text-base">🚫 Contrato Inadimplente</strong>
                <br />
                Seu contrato está em atraso. Repasses semanais, saques e ativação de indicados estão temporariamente bloqueados até a regularização do pagamento.
              </>
            )}
            <div className="mt-3">
              <Button
                size="sm"
                onClick={handleRegularize}
                disabled={regularizationLoading}
                className="bg-primary hover:bg-primary/90"
              >
                {regularizationLoading ? (
                  <>
                    <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                    Gerando PIX...
                  </>
                ) : (
                  <>
                    <DollarSign className="h-4 w-4 mr-2" />
                    Pagar agora ({new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(contract.aporte_value)})
                  </>
                )}
              </Button>
            </div>
          </AlertDescription>
        </Alert>
      )}
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div className="flex items-center gap-3">
          <div>
            <h1 className="text-2xl font-bold mb-1">Painel do Parceiro</h1>
            <p className="text-muted-foreground">Acompanhe sua participação e repasses</p>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <PartnerAddPlanDialog contract={contract} plans={plans} onPaymentData={handleUpgradePaymentData} />
          {canUpgrade() && contract.financial_status === 'paid' && (
            <PartnerUpgradeDialog
              contract={contract}
              plans={plans}
              onUpgrade={upgradeContract}
              onUpgradeCotas={upgradeCotasContract}
              onPaymentData={handleUpgradePaymentData}
              submitting={submitting}
            />
          )}
          <Button variant="outline" onClick={() => { refreshData(); additionsQuery.refetch(); }}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Atualizar
          </Button>
        </div>
      </div>

      {/* Card de Resumo: Plano + Nível + Indicador */}
      <Card className="bg-gradient-to-r from-muted/50 to-muted/30">
        <CardContent className="p-4">
          <div className={`grid grid-cols-1 gap-4 ${contract.referred_by_user_id ? 'md:grid-cols-3' : 'md:grid-cols-2'}`}>
            {/* Plano Contratado */}
            <div className="flex items-start gap-4 p-4 rounded-lg border bg-background">
              <div className="p-3 bg-amber-500/10 rounded-full">
                <FileText className="h-6 w-6 text-amber-600" />
              </div>
              <div className="flex-1">
                <p className="text-sm text-muted-foreground mb-1">Plano Contratado</p>
                <div className="flex items-center gap-2 mb-2 flex-wrap">
                  <PartnerBadge planName={contract.plan_name} size="md" />
                  {contract.bonus_bids_received > 0 && (
                    <Badge variant="outline" className="gap-1 text-yellow-600 border-yellow-500/30">
                      <Zap className="h-3 w-3" />
                      +{contract.bonus_bids_received} lances
                    </Badge>
                  )}
                </div>
                <div className="text-sm text-muted-foreground space-y-0.5">
                  <p>Aporte: <span className="font-medium text-foreground">{formatPrice(contract.aporte_value)}</span></p>
                  <p>Teto: <span className="font-medium text-foreground">{formatPrice(contract.total_cap)}</span></p>
                  {contract.cotas > 1 && (
                    <p>Cotas: <span className="font-medium text-foreground">{contract.cotas}x {contract.plan_name}</span></p>
                  )}
                </div>
              </div>
            </div>

            {/* Nível de parceria */}
            <div className="flex items-start gap-4 p-4 rounded-lg border bg-background">
              <div className="p-3 bg-purple-500/10 rounded-full">
                <GraduationCap className="h-6 w-6 text-purple-600" />
              </div>
              <div className="flex-1">
                <p className="text-sm text-muted-foreground mb-1">Seu Nível de Parceria</p>
                <div className="flex items-center gap-2 mb-2">
                  <PartnerCareerRankBadge size="md" />
                </div>
                <div className="text-sm text-muted-foreground">
                  <p><span className="font-medium text-foreground">{graduationPoints.toLocaleString('pt-BR')}</span> pontos de volume qualificado</p>

                  {career?.next_rank && (
                    <p className="mt-1">
                      <span className="font-medium text-primary">
                        {(graduationRequired - graduationPoints).toLocaleString('pt-BR')} pts
                      </span> para {career.next_rank_label}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Quem te indicou - só exibe se tiver referred_by_user_id */}
            {contract.referred_by_user_id && (
              <div className="flex items-start gap-4 p-4 rounded-lg border bg-background">
                <div className="p-3 bg-blue-500/10 rounded-full">
                  <Users className="h-6 w-6 text-blue-600" />
                </div>
                <div className="flex-1">
                  <p className="text-sm text-muted-foreground mb-1">Quem te indicou</p>
                  <p className="font-semibold text-lg mb-2">
                    {contract.sponsor_name || 'Indicador'}
                  </p>
                  {contract.sponsor_plan_name && (
                    <div className="flex items-center gap-2">
                      <PartnerBadge planName={contract.sponsor_plan_name} size="sm" />
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          <p className="text-xs text-muted-foreground text-center mt-4">
            ℹ️ O <strong>plano</strong> define seu aporte e teto. O <strong>nível de parceria</strong> aumenta com indicações e dá bônus extras.
          </p>
        </CardContent>
      </Card>

      {/* Cards de Estatísticas */}
      <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-5 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Valor Aportado</CardTitle>
            <Wallet className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatPrice(contract.aporte_value)}</div>
            <p className="text-xs text-muted-foreground">Plano {contract.plan_name}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Créditos Acumulados no Contrato</CardTitle>
            <TrendingUp className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{formatPrice(displayReceived)}</div>
            <p className="text-xs text-muted-foreground">
              {((displayReceived / contract.aporte_value) * 100).toFixed(1)}% do aporte
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Saques Marcados como Pagos</CardTitle>
            <ArrowUpRight className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {paidWithdrawalsLoading
                ? 'Carregando...'
                : paidWithdrawalsError
                  ? 'Indisponível'
                  : formatPrice(paidWithdrawalTotals?.gross ?? 0)}
            </div>
            <p className="text-xs text-muted-foreground">
              {paidWithdrawalsLoading
                ? 'Consultando os registros de saque.'
                : paidWithdrawalsError
                  ? 'Não foi possível carregar os saques.'
                  : `${paidWithdrawalTotals?.count ?? 0} ${(paidWithdrawalTotals?.count ?? 0) === 1 ? 'saque' : 'saques'} • líquido registrado ${formatPrice(paidWithdrawalTotals?.net ?? 0)}`}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Falta para o Teto</CardTitle>
            <Target className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatPrice(progress.remaining)}</div>
            <p className="text-xs text-muted-foreground">de {formatPrice(contract.total_cap)}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Status</CardTitle>
            {contract.status === 'ACTIVE' ? (
              <CheckCircle className="h-4 w-4 text-green-600" />
            ) : contract.status === 'SUSPENDED' ? (
              <AlertCircle className="h-4 w-4 text-red-600" />
            ) : (
              <Clock className="h-4 w-4 text-gray-600" />
            )}
          </CardHeader>
          <CardContent>
            {getStatusBadge(contract.status)}
            <p className="text-xs text-muted-foreground mt-1">
              Desde {formatDate(contract.created_at)}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Progresso do Contrato */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Target className="h-5 w-5" />
            Progresso até o Teto
          </CardTitle>
          <CardDescription>
            Limite semanal: {formatPrice(contract.weekly_cap)} | Teto total: {formatPrice(contract.total_cap)}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Progress value={progress.percentage} className="h-4" />
          <div className="flex justify-between text-sm">
            <span>{formatPrice(displayReceived)} em créditos acumulados</span>
            <span className="font-medium">{progress.percentage.toFixed(1)}%</span>
            <span>{formatPrice(contract.total_cap)} teto</span>
          </div>
        </CardContent>
      </Card>

      {/* Tabs de Conteúdo */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="w-full overflow-x-auto flex flex-nowrap h-auto p-1">
          <TabsTrigger value="payouts" className="flex items-center gap-1 md:gap-2 text-xs md:text-sm px-2 md:px-3 whitespace-nowrap">
            <Calendar className="h-3.5 w-3.5 md:h-4 md:w-4" />
            Repasses
          </TabsTrigger>
          <TabsTrigger value="ads" className="flex items-center gap-1 md:gap-2 text-xs md:text-sm px-2 md:px-3 whitespace-nowrap">
            <Megaphone className="h-3.5 w-3.5 md:h-4 md:w-4" />
            Central de Anúncios
          </TabsTrigger>
          <TabsTrigger value="withdrawals" className="flex items-center gap-1 md:gap-2 text-xs md:text-sm px-2 md:px-3 whitespace-nowrap">
            <ArrowUpRight className="h-3.5 w-3.5 md:h-4 md:w-4" />
            Saques
          </TabsTrigger>
          <TabsTrigger value="referrals" className="flex items-center gap-1 md:gap-2 text-xs md:text-sm px-2 md:px-3 whitespace-nowrap">
            <Users className="h-3.5 w-3.5 md:h-4 md:w-4" />
            Indicações
          </TabsTrigger>
          <TabsTrigger value="expansion" className="flex items-center gap-1 md:gap-2 text-xs md:text-sm px-2 md:px-3 whitespace-nowrap">
            <GitBranch className="h-3.5 w-3.5 md:h-4 md:w-4" />
            <span className="hidden sm:inline">Expansão por Equipes</span>
            <span className="sm:hidden">Expansão</span>
          </TabsTrigger>

        </TabsList>

        {/* Tab de Repasses */}
        <TabsContent value="payouts" className="space-y-4">
          {/* Alert explicativo sobre Repasses */}
          <Alert className="bg-blue-50 border-blue-200 dark:bg-blue-950/50 dark:border-blue-800">
            <DollarSign className="h-4 w-4 text-blue-600" />
            <AlertDescription className="text-sm">
              <strong>O que são Repasses?</strong> São valores creditados automaticamente em sua conta 
              com base no faturamento semanal da plataforma. Esses valores ficam disponíveis para 
              saque via PIX na aba "Saques".
            </AlertDescription>
          </Alert>

          {/* Card de Semana Atual em Andamento - com barras animadas */}
          <Card className="border-dashed border-2 border-primary/30 bg-primary/5">
            <CardContent className="p-4 space-y-4">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-3">
                  <div className="relative">
                    <Timer className="h-5 w-5 text-primary animate-pulse" />
                  </div>
                  <div>
                    <p className="font-medium">Semana em Andamento</p>
                    <p className="text-sm text-muted-foreground">
                      {getCurrentWeekPeriod.formatted}
                    </p>
                  </div>
                </div>
                <Badge variant="outline" className="bg-primary/10 text-primary border-primary/20">
                  Contabilizando...
                </Badge>
              </div>

              {/* Lista de dias com barras animadas */}
              {currentWeekRevenue.loading ? (
                <div className="space-y-2">
                  {[...Array(7)].map((_, i) => (
                    <div key={i} className="flex items-center gap-2 animate-pulse">
                      <div className="w-14 h-4 bg-muted rounded" />
                      <div className="flex-1 h-5 bg-muted rounded-full" />
                      <div className="w-16 h-4 bg-muted rounded" />
                    </div>
                  ))}
                </div>
              ) : (
                <DailyRevenueBars 
                  days={currentWeekRevenue.days}
                  closingHour={currentWeekRevenue.closingHour}
                  isAnimating={currentWeekRevenue.isAnimating}
                  formatPrice={formatPrice}
                />
              )}
              
              {/* Legenda de Horário de Fechamento - Dinâmica */}
              {(() => {
                const todayData = currentWeekRevenue.days.find(d => d.isToday);
                const currentHour = new Date().getHours();
                const hoursRemaining = todayData && !todayData.isClosed 
                  ? Math.max(0, currentWeekRevenue.closingHour - currentHour)
                  : 0;
                const todayLabel = todayData 
                  ? `${todayData.dayName} ${todayData.dayNumber}`
                  : '';
                const isTodayPending = todayData && !todayData.isClosed;
                
                if (isTodayPending) {
                  return (
                    <div className="flex items-start gap-3 text-sm bg-blue-50 dark:bg-blue-950/30 rounded-lg p-3 border border-blue-200 dark:border-blue-800">
                      <div className="relative">
                        <Clock className="h-5 w-5 text-blue-600 dark:text-blue-400 animate-pulse" />
                      </div>
                      <div className="space-y-0.5">
                        <p className="font-medium text-blue-800 dark:text-blue-300">
                          Aguardando fechamento do dia
                        </p>
                        <p className="text-xs text-blue-700 dark:text-blue-400">
                          O valor de <strong>{todayLabel}</strong> ficará visível às{' '}
                          <strong>{currentWeekRevenue.closingHour}:00h</strong>
                        </p>
                        {hoursRemaining > 0 && (
                          <p className="text-xs text-blue-600/80 dark:text-blue-500">
                            ≈ {hoursRemaining} hora{hoursRemaining !== 1 ? 's' : ''} restante{hoursRemaining !== 1 ? 's' : ''}
                          </p>
                        )}
                      </div>
                    </div>
                  );
                }
                
                return (
                  <div className="flex items-start gap-3 text-sm bg-emerald-50 dark:bg-emerald-950/30 rounded-lg p-3 border border-emerald-200 dark:border-emerald-800">
                    <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                    <div className="space-y-0.5">
                      <p className="font-medium text-emerald-800 dark:text-emerald-300">
                        Dia encerrado
                      </p>
                      <p className="text-xs text-emerald-700 dark:text-emerald-400">
                        Todos os valores até hoje estão visíveis. 
                        Fechamento diário às <strong>{currentWeekRevenue.closingHour}:00h</strong>
                      </p>
                    </div>
                  </div>
                );
              })()}

              {/* Legenda Pro Rata */}
              {currentWeekRevenue.hasProRata && (
                <div className="flex items-start gap-2 text-xs text-amber-700 bg-amber-50 dark:bg-amber-950/30 dark:text-amber-400 rounded-md p-2 border border-amber-200 dark:border-amber-800">
                  <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
                  <span>
                    <strong>Pro Rata:</strong> Seu contrato iniciou em{' '}
                    <strong>
                      {currentWeekRevenue.contractStartDate?.toLocaleDateString('pt-BR', { 
                        day: '2-digit', 
                        month: '2-digit' 
                      })}
                    </strong>
                    {' '}— dias anteriores não contam ganhos.
                  </span>
                </div>
              )}

              {/* Separador e Totalizador */}
              <Separator className="bg-primary/20" />
              
              <div className="flex justify-between items-center">
                <div>
                  <p className="text-sm font-medium">
                    💰 Acumulado: <span className="text-primary font-semibold">
                      {formatPrice(currentWeekRevenue.totalPartnerShare)}
                    </span>
                  </p>
                  <p className="text-xs text-muted-foreground">
                    <span className="text-primary font-medium">
                      {currentWeekRevenue.percentageOfAporte.toFixed(2)}%
                    </span>
                    {' '}do aporte
                    {currentWeekRevenue.hasProRata && (
                      <span className="text-amber-600 dark:text-amber-400">
                        {' '}({currentWeekRevenue.eligibleDaysCount} dia{currentWeekRevenue.eligibleDaysCount !== 1 ? 's' : ''} elegível{currentWeekRevenue.eligibleDaysCount !== 1 ? 'eis' : ''})
                      </span>
                    )}
                  </p>
                </div>
              </div>

              {/* Mini-resumo do impacto da Central de Anúncios */}
              {weekProgress.unlockPercentage >= 100 ? (
                <div className="flex items-center gap-2 text-xs bg-green-50 dark:bg-green-950/30 text-green-700 dark:text-green-400 rounded-md p-2.5 border border-green-200 dark:border-green-800">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span><strong>100% desbloqueado</strong> — Você receberá o valor integral!</span>
                </div>
              ) : (
                <div className="rounded-md p-2.5 border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-amber-700 dark:text-amber-400 flex items-center gap-1.5">
                      <Lock className="h-3.5 w-3.5 shrink-0" />
                      <strong>Desbloqueio: {weekProgress.unlockPercentage.toFixed(0)}%</strong>
                      <span className="text-muted-foreground">({weekProgress.completedDays} de {weekProgress.requiredDays} dias)</span>
                    </span>
                  </div>
                  <p className="text-xs text-amber-700 dark:text-amber-400">
                    Repasse estimado: <strong>{formatPrice(currentWeekRevenue.totalPartnerShare * (weekProgress.unlockPercentage / 100))}</strong>
                  </p>
                  <button
                    onClick={() => setActiveTab('ads')}
                    className="text-xs font-medium text-primary hover:underline flex items-center gap-1"
                  >
                    Completar na Central de Anúncios <ArrowUpRight className="h-3 w-3" />
                  </button>
                </div>
              )}
              
              <p className="text-xs text-muted-foreground">
                💵 Será pago em: <span className="capitalize font-medium">{getCurrentWeekPaymentDate.formatted}</span>
              </p>
            </CardContent>
          </Card>

          {/* Card de Resumo */}
          <Card className="bg-gradient-to-r from-green-500/10 to-emerald-500/10 border-green-500/20">
            <CardContent className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3 md:p-4">
              <div className="flex items-center justify-between sm:flex-col sm:text-center py-2 border-b sm:border-b-0 sm:py-0">
                <p className="text-xs sm:text-sm text-muted-foreground">Total de Semanas</p>
                <p className="text-lg sm:text-2xl font-bold">{payoutTotals.totalWeeks}</p>
              </div>
              <div className="flex items-center justify-between sm:flex-col sm:text-center py-2 border-b sm:border-b-0 sm:py-0">
                <p className="text-xs sm:text-sm text-muted-foreground">Total Creditado</p>
                <p className="text-lg sm:text-2xl font-bold text-green-600">{formatPrice(payoutTotals.totalPaid)}</p>
              </div>
              <div className="flex items-center justify-between sm:flex-col sm:text-center py-2 sm:py-0">
                <p className="text-xs sm:text-sm text-muted-foreground">Média por Semana</p>
                <p className="text-lg sm:text-2xl font-bold">{formatPrice(payoutTotals.averagePayout)}</p>
              </div>
            </CardContent>
          </Card>

          {/* Gráfico de Evolução */}
          {chartData.length > 0 && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-lg flex items-center gap-2">
                  <TrendingUp className="h-5 w-5" />
                  Evolução dos Ganhos Semanais
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={200}>
                  <BarChart data={chartData}>
                    <XAxis dataKey="semana" tick={{ fontSize: 10 }} />
                    <YAxis tick={{ fontSize: 10 }} tickFormatter={(v) => `R$${v}`} />
                    <Tooltip 
                      formatter={(value: number) => [formatPrice(value), 'Valor']}
                      labelFormatter={(label) => `Semana de ${label}`}
                    />
                     <Bar dataKey="valor" radius={[4, 4, 0, 0]} fill="#22c55e" />
                   </BarChart>
                 </ResponsiveContainer>
              </CardContent>
            </Card>
          )}

          {/* Histórico de Repasses em Cards */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between flex-wrap gap-4">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <BanknoteIcon className="h-5 w-5" />
                    Histórico de Repasses Creditados
                  </CardTitle>
                  <CardDescription>
                    Valores calculados e adicionados ao seu saldo com base no faturamento semanal.
                    Estes valores ficam disponíveis para saque na aba "Saques".
                  </CardDescription>
                </div>
                {payouts.length > 0 && (
                  <Badge variant="outline" className="text-sm">
                    {payoutTotals.paidCount} repasses creditados
                  </Badge>
                )}
              </div>
            </CardHeader>
            <CardContent>
              {payouts.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {filteredPayouts.map((payout) => {
                    const start = parseLocalDate(payout.period_start);
                    const end = payout.period_end ? parseLocalDate(payout.period_end) : new Date(start.getTime() + 6 * 24 * 60 * 60 * 1000);
                    const isPaid = payout.status === 'PAID';
                    const isPending = payout.status === 'PENDING';
                    
                    return (
                      <Card 
                        key={payout.id} 
                        className={`border-l-4 ${isPaid ? 'border-l-green-500 bg-green-500/5' : isPending ? 'border-l-yellow-500 bg-yellow-500/5' : 'border-l-gray-500 bg-gray-500/5'}`}
                      >
                        <CardContent className="p-4">
                          <div className="flex items-start justify-between mb-2">
                            <div className="flex items-center gap-2">
                              <Calendar className="h-4 w-4 text-muted-foreground" />
                              <span className="font-medium">
                                {start.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })} - {end.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' })}
                              </span>
                            </div>
                            {getPayoutStatusBadge(payout.status)}
                          </div>
                          
                          <div className="space-y-1">
                            <div className="flex justify-between text-sm">
                              <span className="text-muted-foreground">Valor Calculado:</span>
                              <span>{formatPrice(payout.calculated_amount)}</span>
                            </div>
                            <div className="flex justify-between text-sm font-medium">
                              <span className="text-muted-foreground">Valor Creditado:</span>
                              <span className={isPaid ? 'text-green-600' : isPending ? 'text-yellow-600' : ''}>
                                {formatPrice(payout.amount)}
                              </span>
                            </div>
                          </div>
                          
                          {(payout.weekly_cap_applied || payout.total_cap_applied) && (
                            <div className="flex gap-1 mt-2">
                              {payout.weekly_cap_applied && (
                                <Badge variant="outline" className="text-xs bg-yellow-500/10 text-yellow-700 border-yellow-500/30">
                                  Limite semanal
                                </Badge>
                              )}
                              {payout.total_cap_applied && (
                                <Badge variant="outline" className="text-xs bg-orange-500/10 text-orange-700 border-orange-500/30">
                                  Limite teto
                                </Badge>
                              )}
                            </div>
                          )}
                          
                          {isPaid && payout.paid_at && (
                            <p className="text-xs text-muted-foreground mt-2">
                              Creditado em {new Date(payout.paid_at).toLocaleDateString('pt-BR')}
                            </p>
                          )}
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              ) : (
                <div className="space-y-6">
                  {/* Explicação Visual do Ciclo */}
                  <Card className="bg-muted/30">
                    <CardContent className="p-6">
                      <h3 className="font-semibold mb-4 flex items-center gap-2">
                        <AlertCircle className="h-5 w-5 text-blue-500" />
                        Como funciona o ciclo de repasses?
                      </h3>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        <div className="text-center p-3 bg-background rounded-lg">
                          <div className="p-2 bg-blue-500/10 rounded-full inline-flex mb-2">
                            <Calendar className="h-5 w-5 text-blue-500" />
                          </div>
                          <p className="text-sm font-medium">Segunda-feira</p>
                          <p className="text-xs text-muted-foreground">Início do período</p>
                        </div>
                        <div className="text-center p-3 bg-background rounded-lg">
                          <div className="p-2 bg-purple-500/10 rounded-full inline-flex mb-2">
                            <TrendingUp className="h-5 w-5 text-purple-500" />
                          </div>
                          <p className="text-sm font-medium">Durante a Semana</p>
                          <p className="text-xs text-muted-foreground">Faturamento contabilizado</p>
                        </div>
                        <div className="text-center p-3 bg-background rounded-lg">
                          <div className="p-2 bg-orange-500/10 rounded-full inline-flex mb-2">
                            <Target className="h-5 w-5 text-orange-500" />
                          </div>
                          <p className="text-sm font-medium">Domingo</p>
                          <p className="text-xs text-muted-foreground">Fechamento do período</p>
                        </div>
                        <div className="text-center p-3 bg-background rounded-lg">
                          <div className="p-2 bg-green-500/10 rounded-full inline-flex mb-2">
                            <DollarSign className="h-5 w-5 text-green-500" />
                          </div>
                          <p className="text-sm font-medium">{getDayName(weeklyPaymentDay)}</p>
                          <p className="text-xs text-muted-foreground">Processamento do repasse</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                  
                  <div className="text-center py-4 text-muted-foreground">
                    <Clock className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>Nenhum repasse processado ainda</p>
                    <p className="text-sm">Seu primeiro repasse será creditado na próxima {getDayName(weeklyPaymentDay)}</p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab de Anúncios */}
        <TabsContent value="ads">
          <AdCenterDashboard partnerContractId={contract.id} isDefaulting={contract.financial_status !== 'paid'} />
        </TabsContent>

        {/* Tab de Saques */}
        <TabsContent value="withdrawals" className="space-y-4">
          <PartnerWithdrawalSection contract={contract} onRefresh={refreshData} />
        </TabsContent>

        {/* Tab de Indicações */}
        <TabsContent value="referrals">
          <PartnerReferralSection planName={contract.plan_name} isDefaulting={contract.financial_status !== 'paid'} />
        </TabsContent>

        {/* Tab do Programa de Expansão por Equipes */}
        <TabsContent value="expansion" className="space-y-6">
          <ExpansionProgramSection />
        </TabsContent>

      </Tabs>

      {/* Encerramento Antecipado */}
      {contract.status === 'ACTIVE' && contract.financial_status === 'paid' && (
        <Card className="border-orange-500/20">
          <CardHeader>
            <CardTitle className="text-lg">Opções do Contrato</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <PartnerEarlyTerminationDialog 
              contract={contract} 
              onSuccess={refreshData}
            />
            <p className="text-xs text-muted-foreground">
              O encerramento antecipado é uma liquidação condicionada, sujeita à liquidez da plataforma.
              Não representa devolução garantida do aporte.
            </p>
          </CardContent>
        </Card>
      )}

      {/* Saída/migração de equipe: exclusivo do administrador (autoatendimento desativado) */}


      {/* Aviso Legal */}
      <Alert className="border-yellow-500/20 bg-yellow-500/5">
        <AlertTriangle className="h-4 w-4 text-yellow-600" />
        <AlertDescription className="text-sm text-yellow-700">
          Os valores dependem exclusivamente do desempenho da plataforma. 
          Não há garantia de retorno, valor mínimo ou prazo.
        </AlertDescription>
      </Alert>

      {(additionsQuery.data?.length > 0 || additionsQuery.isError) && <Card>
        <CardHeader><CardTitle>Planos adicionais na carteira</CardTitle><CardDescription>Compras somadas ao aporte, mantendo seu plano atual.</CardDescription></CardHeader>
        <CardContent>{additionsQuery.isError ? <p role="alert">Não foi possível carregar os adicionais. Atualize para tentar novamente.</p> : <ul className="space-y-2">{additionsQuery.data?.map(a=><li key={a.id} className="flex flex-wrap justify-between gap-2 border-b pb-2"><span>{a.selected_plan_name} — {a.selected_cotas} cota{a.selected_cotas>1?'s':''}</span><span>{new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(Number(a.amount))} · {a.confirmed_at ? new Date(a.confirmed_at).toLocaleDateString('pt-BR') : ''}</span></li>)}</ul>}</CardContent>
      </Card>}

      {/* Modal de Pagamento PIX para Upgrade */}
      {upgradePaymentData && (
        <PartnerPixPaymentModal
          open={upgradePaymentModalOpen}
          onClose={() => {
            setUpgradePaymentModalOpen(false);
            setUpgradePaymentData(null);
          }}
          paymentData={{
            paymentId: upgradePaymentData.paymentId,
            gateway: upgradePaymentData.gateway, chargeId: upgradePaymentData.chargeId, externalReference: upgradePaymentData.externalReference,
            qrCode: upgradePaymentData.qrCode,
            qrCodeBase64: upgradePaymentData.qrCodeBase64,
            pixCopyPaste: upgradePaymentData.pixCopyPaste
          }}
          planInfo={{
            name: upgradePaymentData.isAddition ? `Adicional: ${upgradePaymentData.selectedPlanName}` : `Upgrade: ${upgradePaymentData.previousPlanName} → ${upgradePaymentData.newPlanName}`,
            aporteValue: upgradePaymentData.differenceToPay,
            bonusBids: 0
          }}
          contractId={upgradePaymentData.contractId}
          onSuccess={handleUpgradePaymentSuccess}
          isUpgrade={true}
          additionId={upgradePaymentData.additionId}
          previousPlanName={upgradePaymentData.previousPlanName}
        />
      )}

      {/* Modal de Pagamento PIX para Regularização */}
      {regularizationPaymentData && (
        <PartnerPixPaymentModal
          open={regularizationModalOpen}
          onClose={() => {
            setRegularizationModalOpen(false);
            setRegularizationPaymentData(null);
          }}
          paymentData={{
            paymentId: regularizationPaymentData.paymentId,
            gateway: regularizationPaymentData.gateway, chargeId: regularizationPaymentData.chargeId, externalReference: regularizationPaymentData.externalReference,
            qrCodeBase64: regularizationPaymentData.qrCodeBase64,
            pixCopyPaste: regularizationPaymentData.pixCopyPaste
          }}
          planInfo={{
            name: `Regularização - ${regularizationPaymentData.planName}`,
            aporteValue: regularizationPaymentData.amount,
            bonusBids: 0
          }}
          contractId={contract?.id}
          onSuccess={handleRegularizationSuccess}
        />
      )}
    </div>
  );
};

export default PartnerDashboard;
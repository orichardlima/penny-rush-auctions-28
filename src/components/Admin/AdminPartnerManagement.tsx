import React, { useState, useMemo, useEffect } from 'react';
import { WithdrawalReceiptDialog } from "./WithdrawalReceiptDialog";
import { useSearchParams } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue, SelectGroup, SelectLabel } from '@/components/ui/select';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Switch } from '@/components/ui/switch';
import { useAdminPartners, ManualPayoutOptions, getWeeksGroupedByMonth, formatWeekRange, getContractEligibleDays, formatLocalDate } from '@/hooks/useAdminPartners';
import { filterPartnerContracts } from '@/lib/partnerContractFilters';
import { sumPartnerContractValues } from '@/lib/partnerContractTotals';
import { useSystemSettings } from '@/hooks/useSystemSettings';
import { PartnerAnalyticsCharts } from './PartnerAnalyticsCharts';
import ReferralLevelConfigManager from './ReferralLevelConfigManager';

import ExpansionCareerRankBadge from '@/components/Partner/ExpansionCareerRankBadge';

import DailyRevenueConfigManager from './DailyRevenueConfigManager';
import DailyPayoutPreview from './DailyPayoutPreview';
import { RevenueProjectionDashboard } from './RevenueProjectionDashboard';
import { PartnerCashflowDashboard } from './PartnerCashflowDashboard';
import AdminImpersonationLogTab from './AdminImpersonationLogTab';
import ImpersonateActions from './ImpersonateActions';
import { Textarea } from '@/components/ui/textarea';
import { 
  Users, 
  DollarSign, 
  TrendingUp, 
  Settings,
  RefreshCw,
  CheckCircle,
  XCircle,
  Clock,
  Play,
  Edit,
  AlertTriangle,
  Wallet,
  Calendar,
  Plus,
  Trash2,
  Download,
  BarChart3,
  Calculator,
  Trophy,
  Receipt,
  GitBranch,
  Eye,
  Coins,
  Megaphone,
  Rocket,
  Copy,
  ClipboardCopy,
  Zap,
  Gift,
  Search,
  X,
  ArrowUpDown,
  ArrowUp,
  ArrowDown
  , UserMinus, Shield, History as HistoryIcon,
  HandCoins,
} from 'lucide-react';
import PartnerCreditManagement from './PartnerCreditManagement';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { toast } from '@/hooks/use-toast';
import ExpansionAdminPanel from './Expansion/ExpansionAdminPanel';


import PartnerDetailModal from './PartnerDetailModal';
import AdCenterMaterialsManager from './AdCenterMaterialsManager';
import AdminWeeklyAdsTab from './AdminWeeklyAdsTab';
import FastStartTiersManager from './FastStartTiersManager';
import AdminReferralBonusesTab from './AdminReferralBonusesTab';
import { supabase } from '@/integrations/supabase/client';

const AdminPartnerManagement = ({ titleAs: Title = "h2" }: { titleAs?: "h1" | "h2" }) => {
  const { 
    contracts, 
    plans, 
    payouts, 
    snapshots,
    terminations,
    withdrawals,
    stats,
    loading, 
    processing,
    updateContractStatus,
    updatePlan,
    createPlan,
    deletePlan,
    cancelPayout,
    processWeeklyPayouts,
    markPayoutAsPaid,
    processTermination,
    markTerminationPaid,
    rejectWithdrawal,
    markWithdrawalAsPaid,
    markWithdrawalAsPaidManually,
    correctBonusBids,
    addManualCredit,
    upgradeContractCotas,
    upgradeContractPlan,
    updateFinancialStatus,
    refreshData 
  } = useAdminPartners();

  const { getSettingValue, updateSetting } = useSystemSettings();

  const weeksGroupedByMonth = getWeeksGroupedByMonth(12);
  const allWeeks = weeksGroupedByMonth.flatMap(m => m.weeks);
  const [selectedWeek, setSelectedWeek] = useState(() => allWeeks[0]?.value || '');
  const [fundPercentage, setFundPercentage] = useState(getSettingValue('partner_fund_percentage', 20));
  const paymentDay = getSettingValue('partner_payment_day', 20);
  const [terminationSlaDays, setTerminationSlaDays] = useState<number>(getSettingValue('termination_refund_sla_days', 7));
  const [payTermDialog, setPayTermDialog] = useState<any>(null);
  const [payTermReference, setPayTermReference] = useState('');

  // Sync SLA setting when system_settings load
  useEffect(() => {
    const v = getSettingValue('termination_refund_sla_days', 7);
    if (v) setTerminationSlaDays(Number(v));
  }, [getSettingValue]);
  const [editingPlan, setEditingPlan] = useState<any>(null);
  const [suspendReason, setSuspendReason] = useState('');
  const [cancelReason, setCancelReason] = useState('');

  // Contract filters
  const [contractSearch, setContractSearch] = useState('');
  const [contractStatusFilter, setContractStatusFilter] = useState('all');
  const [contractPlanFilter, setContractPlanFilter] = useState('all');
  const [financialStatusFilter, setFinancialStatusFilter] = useState('all');
  const [contractDemoFilter, setContractDemoFilter] = useState('all');
  
  // Financial status dialog state
  const [financialStatusDialogOpen, setFinancialStatusDialogOpen] = useState(false);
  const [selectedContractForFinancial, setSelectedContractForFinancial] = useState<any>(null);
  const [newFinancialStatus, setNewFinancialStatus] = useState('paid');
  const [financialStatusNote, setFinancialStatusNote] = useState('');
  
  // Manual mode state
  const [calculationMode, setCalculationMode] = useState<'automatic' | 'manual' | 'daily'>('automatic');
  const [manualBase, setManualBase] = useState<'aporte' | 'weekly_cap'>('aporte');
  const [manualPercentage, setManualPercentage] = useState(5);
  const [manualDescription, setManualDescription] = useState('');
  
  // Create Plan State
  const [isCreatingPlan, setIsCreatingPlan] = useState(false);
  const [showInactivePlans, setShowInactivePlans] = useState(false);
  const [planBinaryPoints, setPlanBinaryPoints] = useState<Record<string, number>>({});

  useEffect(() => {
    if (!plans || plans.length === 0) return;
    (async () => {
      const { data } = await supabase
        .from('partner_level_points')
        .select('plan_name, points');
      if (data) {
        const map: Record<string, number> = {};
        data.forEach((row: any) => { map[row.plan_name] = row.points; });
        setPlanBinaryPoints(map);
      }
    })();
  }, [plans]);
  const [newPlan, setNewPlan] = useState({
    name: '',
    display_name: '',
    aporte_value: 0,
    weekly_cap: 0,
    total_cap: 0,
    is_active: true,
    sort_order: 0,
    referral_bonus_percentage: 10,
    bonus_bids: 0,
    binary_points: 0,
    max_cotas: 1,
    monthly_return_cap: 0.10,
    total_return_cap: 2.0
  });

  // Manual Credit State
  const [isCreditDialogOpen, setIsCreditDialogOpen] = useState(false);
  const [selectedContractForCredit, setSelectedContractForCredit] = useState<any>(null);
  const [creditAmount, setCreditAmount] = useState<string>('');
  const [creditType, setCreditType] = useState<'bonus' | 'correction' | 'compensation' | 'other'>('bonus');
  const [creditDescription, setCreditDescription] = useState('');
  const [creditConsumesCap, setCreditConsumesCap] = useState(true);

  // Partner Detail Modal State
  const [selectedPartnerForDetail, setSelectedPartnerForDetail] = useState<any>(null);

  // PIX Payment Confirmation Dialog State
  const [pixConfirmWithdrawal, setPixConfirmWithdrawal] = useState<any>(null);

  // Withdrawals filters (URL-persisted)
  const [searchParams, setSearchParams] = useSearchParams();
  const [wSearch, setWSearch] = useState(() => searchParams.get('wq') || '');
  const [wStatus, setWStatus] = useState(() => searchParams.get('wstatus') || 'all');
  const [wPlan, setWPlan] = useState(() => searchParams.get('wplan') || 'all');
  const [wPixType, setWPixType] = useState(() => searchParams.get('wpix') || 'all');
  const [wMinAmount, setWMinAmount] = useState(() => searchParams.get('wmin') || '');
  const [wMaxAmount, setWMaxAmount] = useState(() => searchParams.get('wmax') || '');
  const [wDateFrom, setWDateFrom] = useState(() => searchParams.get('wfrom') || '');
  const [wDateTo, setWDateTo] = useState(() => searchParams.get('wto') || '');
  const [wSortBy, setWSortBy] = useState<'date' | 'amount'>(() => (searchParams.get('wsort') as any) || 'date');
  const [wSortDir, setWSortDir] = useState<'asc' | 'desc'>(() => (searchParams.get('wdir') as any) || 'desc');

  // Sync withdrawal filters to URL
  useEffect(() => {
    const params = new URLSearchParams(searchParams);
    const set = (k: string, v: string, def: string) => {
      if (v && v !== def) params.set(k, v);
      else params.delete(k);
    };
    set('wq', wSearch, '');
    set('wstatus', wStatus, 'all');
    set('wplan', wPlan, 'all');
    set('wpix', wPixType, 'all');
    set('wmin', wMinAmount, '');
    set('wmax', wMaxAmount, '');
    set('wfrom', wDateFrom, '');
    set('wto', wDateTo, '');
    set('wsort', wSortBy, 'date');
    set('wdir', wSortDir, 'desc');
    setSearchParams(params, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wSearch, wStatus, wPlan, wPixType, wMinAmount, wMaxAmount, wDateFrom, wDateTo, wSortBy, wSortDir]);

  const clearWithdrawalFilters = () => {
    setWSearch('');
    setWStatus('all');
    setWPlan('all');
    setWPixType('all');
    setWMinAmount('');
    setWMaxAmount('');
    setWDateFrom('');
    setWDateTo('');
    setWSortBy('date');
    setWSortDir('desc');
  };

  // Distinct plans present in withdrawals
  const withdrawalPlanOptions = useMemo(() => {
    const set = new Set<string>();
    (withdrawals || []).forEach((w: any) => { if (w.plan_name) set.add(w.plan_name); });
    return Array.from(set).sort();
  }, [withdrawals]);

  const filteredWithdrawals = useMemo(() => {
    const term = wSearch.trim().toLowerCase();
    const min = wMinAmount === '' ? null : parseFloat(wMinAmount);
    const max = wMaxAmount === '' ? null : parseFloat(wMaxAmount);
    const from = wDateFrom ? new Date(wDateFrom + 'T00:00:00').getTime() : null;
    const to = wDateTo ? new Date(wDateTo + 'T23:59:59').getTime() : null;

    let list = (withdrawals || []).filter((w: any) => {
      if (wStatus !== 'all' && w.status !== wStatus) return false;
      if (wPlan !== 'all' && w.plan_name !== wPlan) return false;
      if (wPixType !== 'all') {
        const t = (w.payment_details?.pix_key_type || '').toLowerCase();
        if (t !== wPixType.toLowerCase()) return false;
      }
      if (min !== null && Number(w.amount) < min) return false;
      if (max !== null && Number(w.amount) > max) return false;
      if (from !== null || to !== null) {
        const ts = new Date(w.requested_at).getTime();
        if (from !== null && ts < from) return false;
        if (to !== null && ts > to) return false;
      }
      if (term) {
        const hay = [
          w.user_name,
          w.user_email,
          w.payment_details?.pix_key,
          (w.id || '').slice(0, 8),
        ].filter(Boolean).join(' ').toLowerCase();
        if (!hay.includes(term)) return false;
      }
      return true;
    });

    list = [...list].sort((a: any, b: any) => {
      const dir = wSortDir === 'asc' ? 1 : -1;
      if (wSortBy === 'amount') return (Number(a.amount) - Number(b.amount)) * dir;
      return (new Date(a.requested_at).getTime() - new Date(b.requested_at).getTime()) * dir;
    });
    return list;
  }, [withdrawals, wSearch, wStatus, wPlan, wPixType, wMinAmount, wMaxAmount, wDateFrom, wDateTo, wSortBy, wSortDir]);

  const withdrawalSummary = useMemo(() => {
    const total = filteredWithdrawals.reduce((s: number, w: any) => s + Number(w.amount || 0), 0);
    const netApproved = filteredWithdrawals
      .filter((w: any) => w.status === 'APPROVED')
      .reduce((s: number, w: any) => s + Number(w.net_amount ?? w.amount ?? 0), 0);
    return { total, netApproved, count: filteredWithdrawals.length };
  }, [filteredWithdrawals]);

  const toggleWithdrawalSort = (key: 'date' | 'amount') => {
    if (wSortBy === key) setWSortDir(wSortDir === 'asc' ? 'desc' : 'asc');
    else { setWSortBy(key); setWSortDir('desc'); }
  };


  // Upgrade Cotas State
  const [isUpgradeCotasOpen, setIsUpgradeCotasOpen] = useState(false);
  const [selectedContractForUpgrade, setSelectedContractForUpgrade] = useState<any>(null);
  const [newCotasValue, setNewCotasValue] = useState(2);

  // Upgrade Plan State
  const [isUpgradePlanOpen, setIsUpgradePlanOpen] = useState(false);
  const [selectedContractForPlanUpgrade, setSelectedContractForPlanUpgrade] = useState<any>(null);
  const [selectedNewPlanId, setSelectedNewPlanId] = useState('');

  const copyToClipboard = (text: string, label: string = 'Texto') => {
    navigator.clipboard.writeText(text).then(() => {
      toast({ title: `${label} copiado!`, description: text });
    });
  };

  const copyAllPixData = (withdrawal: any) => {
    const pixKey = withdrawal.payment_details?.pix_key || '';
    const pixType = withdrawal.payment_details?.pix_key_type || '';
    const holderName = withdrawal.payment_details?.holder_name || withdrawal.user_name || '';
    const payable = Number(withdrawal.net_amount ?? withdrawal.amount) || 0;
    const amount = formatPrice(payable);
    const text = `PIX: ${pixKey} (${pixType}) | Valor: ${amount} | Nome: ${holderName}`;
    copyToClipboard(text, 'Dados PIX');
  };

  // Calculate preview for manual mode with Pro Rata eligibility
  const activeContracts = contracts.filter(c => c.status === 'ACTIVE');
  const manualPreview = useMemo(() => {
    if (activeContracts.length === 0) return [];
    
    // Calculate week end from selected week
    const weekStartDate = new Date(selectedWeek + 'T00:00:00');
    const weekEndDate = new Date(weekStartDate);
    weekEndDate.setDate(weekEndDate.getDate() + 6);
    const weekEnd = formatLocalDate(weekEndDate);
    
    return activeContracts.map(contract => {
      const eligibility = getContractEligibleDays(contract.created_at, selectedWeek, weekEnd);
      const baseValue = manualBase === 'aporte' ? contract.aporte_value : contract.weekly_cap;
      let calculatedAmount = 0;
      
      if (eligibility.eligible && calculationMode === 'manual') {
        // Apply Pro Rata: multiply by eligible days / 7
        const fullWeekAmount = baseValue * (manualPercentage / 100);
        calculatedAmount = fullWeekAmount * (eligibility.eligibleDays / 7);
        
        // Apply weekly cap if base is aporte
        const weeklyCap = contract.weekly_cap * (eligibility.eligibleDays / 7);
        if (manualBase === 'aporte' && calculatedAmount > weeklyCap) {
          calculatedAmount = weeklyCap;
        }
        
        // Apply total cap
        const remaining = contract.total_cap - contract.total_received;
        if (calculatedAmount > remaining) {
          calculatedAmount = Math.max(0, remaining);
        }
      }
      
      return {
        ...contract,
        baseValue,
        calculatedAmount,
        eligible: eligibility.eligible,
        eligibilityReason: eligibility.reason,
        isProRata: eligibility.isProRata,
        eligibleDays: eligibility.eligibleDays
      };
    });
  }, [calculationMode, manualBase, manualPercentage, activeContracts, selectedWeek]);

  const eligibleContracts = manualPreview.filter(p => p.eligible);
  const proRataContracts = eligibleContracts.filter(p => p.isProRata);
  const totalManualDistribution = eligibleContracts.reduce((sum, p) => sum + p.calculatedAmount, 0);

  // Simulação por plano para visão didática
  const planSimulation = useMemo(() => {
    const activePlans = plans.filter(p => p.is_active);
    
    const planStats = activePlans.map(plan => {
      const contractsForPlan = eligibleContracts.filter(c => c.plan_name === plan.name);
      const baseValue = manualBase === 'aporte' ? plan.aporte_value : plan.weekly_cap;
      const rawCalculated = baseValue * (manualPercentage / 100);
      
      // Verifica se ultrapassa o cap semanal
      const isCapped = manualBase === 'aporte' && rawCalculated > plan.weekly_cap;
      const finalValuePerContract = isCapped ? plan.weekly_cap : rawCalculated;
      
      const totalForPlan = finalValuePerContract * contractsForPlan.length;
      
      return {
        id: plan.id,
        name: plan.name,
        displayName: plan.display_name,
        aporteValue: plan.aporte_value,
        weeklyCap: plan.weekly_cap,
        totalCap: plan.total_cap,
        contractCount: contractsForPlan.length,
        baseValue,
        rawCalculated,
        isCapped,
        finalValuePerContract,
        totalForPlan
      };
    });
    
    const grandTotal = planStats.reduce((sum, p) => sum + p.totalForPlan, 0);
    const totalContracts = planStats.reduce((sum, p) => sum + p.contractCount, 0);
    const hasAnyCapped = planStats.some(p => p.isCapped && p.contractCount > 0);
    
    return { planStats, grandTotal, totalContracts, hasAnyCapped };
  }, [plans, eligibleContracts, manualBase, manualPercentage]);

  // Filtered contracts
  const filteredContracts = useMemo(() => {
    return filterPartnerContracts(contracts, {
      search: contractSearch,
      status: contractStatusFilter,
      plan: contractPlanFilter,
      financial: financialStatusFilter,
      demo: contractDemoFilter,
    });
  }, [contracts, contractSearch, contractStatusFilter, contractPlanFilter, financialStatusFilter, contractDemoFilter]);

  const filteredTotals = useMemo(
    () => sumPartnerContractValues(filteredContracts),
    [filteredContracts],
  );

  const hasActiveFilters = contractSearch !== '' || contractStatusFilter !== 'all' || contractPlanFilter !== 'all' || financialStatusFilter !== 'all' || contractDemoFilter !== 'all';

  const uniquePlanNames = useMemo(() => {
    return [...new Set(contracts.map(c => c.plan_name))].sort();
  }, [contracts]);

  const formatPrice = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(value);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('pt-BR');
  };

  const formatPeriod = (periodStart: string, periodEnd?: string | null) => {
    return formatWeekRange(periodStart, periodEnd);
  };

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

  const handleProcessPayouts = async () => {
    if (!selectedWeek) return;
    
    if (calculationMode === 'daily') {
      const options: ManualPayoutOptions = {
        manualMode: false,
        manualBase: 'aporte',
        manualPercentage: 0,
        useDailyConfig: true
      };
      await processWeeklyPayouts(selectedWeek, fundPercentage, options);
    } else if (calculationMode === 'manual') {
      const options: ManualPayoutOptions = {
        manualMode: true,
        manualBase,
        manualPercentage,
        manualDescription: manualDescription || undefined
      };
      await processWeeklyPayouts(selectedWeek, fundPercentage, options);
    } else {
      await processWeeklyPayouts(selectedWeek, fundPercentage, { 
        manualMode: false, 
        manualBase: 'aporte', 
        manualPercentage: 0
      });
    }
  };

  const handleSaveFundPercentage = async () => {
    await updateSetting('partner_fund_percentage', fundPercentage.toString());
  };

  const handleSaveTerminationSla = async () => {
    const v = Math.max(1, Math.floor(Number(terminationSlaDays) || 7));
    await updateSetting('termination_refund_sla_days', String(v));
    try {
      const { data: { user } } = await supabase.auth.getUser();
      const { data: prof } = await supabase.from('profiles').select('full_name').eq('user_id', user?.id).maybeSingle();
      await supabase.from('admin_audit_log').insert({
        admin_user_id: user?.id,
        admin_name: prof?.full_name || 'Admin',
        action_type: 'UPDATE_TERMINATION_SLA',
        target_type: 'system_setting',
        target_id: 'termination_refund_sla_days',
        description: `Prazo de estorno alterado para ${v} dias corridos`,
        new_values: { termination_refund_sla_days: v },
      });
    } catch (e) {
      console.warn('audit log falhou:', e);
    }
  };

  const handleCreatePlan = async () => {
    if (!newPlan.name || !newPlan.display_name || newPlan.aporte_value <= 0) return;
    
    const { binary_points, ...planData } = newPlan;
    await createPlan(planData);
    
    // Upsert binary points in partner_level_points
    if (binary_points >= 0) {
      const { data: existing } = await supabase
        .from('partner_level_points')
        .select('id')
        .eq('plan_name', newPlan.name)
        .maybeSingle();
      
      if (existing) {
        await supabase.from('partner_level_points').update({ points: binary_points }).eq('id', existing.id);
      } else {
        await supabase.from('partner_level_points').insert({ plan_name: newPlan.name, points: binary_points });
      }
    }
    
    setIsCreatingPlan(false);
    setNewPlan({
      name: '',
      display_name: '',
      aporte_value: 0,
      weekly_cap: 0,
      total_cap: 0,
      is_active: true,
      sort_order: plans.length,
      referral_bonus_percentage: 10,
      bonus_bids: 0,
      binary_points: 0,
      max_cotas: 1,
      monthly_return_cap: 0.10,
      total_return_cap: 2.0
    });
  };

  const handleDeletePlan = async (planId: string) => {
    await deletePlan(planId);
  };

  const handleCancelPayout = async (payoutId: string) => {
    if (!cancelReason.trim()) return;
    await cancelPayout(payoutId, cancelReason);
    setCancelReason('');
  };

  // Export to CSV function
  const exportToCSV = (data: any[], filename: string, headers: string[]) => {
    const csvContent = [
      headers.join(','),
      ...data.map(row => headers.map(h => {
        const key = h.toLowerCase().replace(/ /g, '_');
        const value = row[key] ?? '';
        return typeof value === 'string' && value.includes(',') ? `"${value}"` : value;
      }).join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `${filename}_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
  };

  const exportContracts = () => {
    const data = filteredContracts.map(c => ({
      parceiro: c.user_name,
      email: c.user_email,
      plano: c.plan_name,
      aporte: c.aporte_value,
      recebido: c.total_received,
      teto: c.total_cap,
      status: c.status,
      criado_em: formatDate(c.created_at)
    }));
    exportToCSV(data, 'contratos_parceiros', ['Parceiro', 'Email', 'Plano', 'Aporte', 'Recebido', 'Teto', 'Status', 'Criado_em']);
  };

  const exportPayouts = () => {
    const data = payouts.map(p => {
      const contract = contracts.find(c => c.id === p.partner_contract_id);
      return {
        semana: formatPeriod(p.period_start, p.period_end),
        parceiro: contract?.user_name || 'N/A',
        plano: contract?.plan_name || 'N/A',
        calculado: p.calculated_amount,
        valor_final: p.amount,
        status: p.status,
        pago_em: p.paid_at ? formatDate(p.paid_at) : 'N/A'
      };
    });
    exportToCSV(data, 'repasses_parceiros', ['Semana', 'Parceiro', 'Plano', 'Calculado', 'Valor_final', 'Status', 'Pago_em']);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <Title className="text-2xl font-bold">Gerenciamento de Parceiros</Title>
          <p className="text-muted-foreground">Controle de contratos, planos e repasses</p>
        </div>
        <Button variant="outline" onClick={refreshData} disabled={processing}>
          <RefreshCw className={`h-4 w-4 mr-2 ${processing ? 'animate-spin' : ''}`} />
          Atualizar
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle as="h2" className="text-sm font-medium">Contratos Totais</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalContracts}</div>
            <p className="text-xs text-muted-foreground">{stats.activeContracts} ativos</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle as="h2" className="text-sm font-medium">Total em Aportes</CardTitle>
            <Wallet className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatPrice(stats.totalAportes)}</div>
            <p className="text-xs text-muted-foreground">Contratos ativos</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle as="h2" className="text-sm font-medium">Total Pago</CardTitle>
            <TrendingUp className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{formatPrice(stats.totalPaid)}</div>
            <p className="text-xs text-muted-foreground">Em repasses</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle as="h2" className="text-sm font-medium">Repasses Processados</CardTitle>
            <CheckCircle className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{payouts.length}</div>
            <p className="text-xs text-muted-foreground">Creditados automaticamente</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle as="h2" className="text-sm font-medium">Fundo de Parceiros</CardTitle>
            <Settings className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{fundPercentage}%</div>
            <p className="text-xs text-muted-foreground">do faturamento</p>
          </CardContent>
        </Card>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="contracts" className="space-y-4">
        <TabsList className="h-auto flex flex-wrap gap-1 p-2">
          <TabsTrigger value="contracts" className="shrink-0">Contratos</TabsTrigger>
          <TabsTrigger value="plans" className="shrink-0">Planos</TabsTrigger>
          <TabsTrigger value="payouts" className="shrink-0">Repasses</TabsTrigger>
          <TabsTrigger value="withdrawals" className="shrink-0">
            Saques
            {stats.pendingWithdrawals > 0 && (
              <Badge variant="destructive" className="ml-2 h-5 w-5 p-0 text-xs flex items-center justify-center">
                {stats.pendingWithdrawals}
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="terminations" className="shrink-0">
            Encerramentos
            {stats.pendingTerminations > 0 && (
              <Badge variant="destructive" className="ml-2 h-5 w-5 p-0 text-xs flex items-center justify-center">
                {stats.pendingTerminations}
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="levels" className="shrink-0">Níveis</TabsTrigger>
          <TabsTrigger value="expansion" className="shrink-0">
            <TrendingUp className="h-4 w-4 mr-1" />
            Carreira
          </TabsTrigger>
          <TabsTrigger value="projections" className="shrink-0">
            <BarChart3 className="h-4 w-4 mr-1" />
            Projeções
          </TabsTrigger>
          <TabsTrigger value="cashflow" className="shrink-0">
            <Receipt className="h-4 w-4 mr-1" />
            Caixa
          </TabsTrigger>
          <TabsTrigger value="reports" className="shrink-0">Relatórios</TabsTrigger>
          <TabsTrigger value="process" className="shrink-0">Processar</TabsTrigger>
          <TabsTrigger value="binary" className="shrink-0">
            <GitBranch className="h-4 w-4 mr-1" />
            Histórico legado
          </TabsTrigger>

          <TabsTrigger value="adcenter" className="shrink-0">
            <Megaphone className="h-4 w-4 mr-1" />
            Anúncios
          </TabsTrigger>
          <TabsTrigger value="faststart" className="shrink-0">
            <Rocket className="h-4 w-4 mr-1" />
            Início Rápido
          </TabsTrigger>
          <TabsTrigger value="bonuses" className="shrink-0">
            <Gift className="h-4 w-4 mr-1" />
            Bônus
          </TabsTrigger>
          <TabsTrigger value="credit" className="shrink-0">
            <HandCoins className="h-4 w-4 mr-1" />
            Crédito de Confiança
          </TabsTrigger>
          <TabsTrigger value="impersonation-log" className="shrink-0">
            <Shield className="h-4 w-4 mr-1" />
            Auditoria de Acessos
          </TabsTrigger>
        </TabsList>

        {/* Crédito de Confiança Tab */}
        <TabsContent value="credit">
          <PartnerCreditManagement />
        </TabsContent>





        {/* Níveis de Indicação Tab */}
        <TabsContent value="levels">
          <ReferralLevelConfigManager />
        </TabsContent>


        {/* Bônus de Expansão Tab */}
        <TabsContent value="expansion">
          <ExpansionAdminPanel />
        </TabsContent>

        {/* Histórico legado (estrutura antiga, somente auditoria) */}
        <TabsContent value="binary" className="space-y-3">
          <Alert>
            <HistoryIcon className="h-4 w-4" />
            <AlertDescription className="text-sm">
              Área histórica: estrutura antiga mantida apenas para consulta e auditoria. A operação ativa acontece
              na aba <strong>Bônus de Expansão</strong>.
            </AlertDescription>
          </Alert>
          <p className="text-xs text-muted-foreground">Sistema binário desativado em favor do Programa de Expansão.</p>
        </TabsContent>


        {/* Central de Anúncios Tab */}
        <TabsContent value="adcenter">
          <Tabs defaultValue="materials" className="w-full">
            <TabsList>
              <TabsTrigger value="materials">Materiais</TabsTrigger>
              <TabsTrigger value="weekly">Divulgação Semanal</TabsTrigger>
            </TabsList>
            <TabsContent value="materials" className="mt-4">
              <AdCenterMaterialsManager />
            </TabsContent>
            <TabsContent value="weekly" className="mt-4">
              <AdminWeeklyAdsTab />
            </TabsContent>
          </Tabs>
        </TabsContent>

        {/* Início Rápido Tab */}
        <TabsContent value="faststart">
          <FastStartTiersManager />
        </TabsContent>

        {/* Bônus de Indicação Tab */}
        <TabsContent value="bonuses">
          <AdminReferralBonusesTab />
        </TabsContent>

        {/* Auditoria de Acessos Tab */}
        <TabsContent value="impersonation-log">
          <AdminImpersonationLogTab />
        </TabsContent>



        {/* Projeções Tab */}
        <TabsContent value="projections">
          <RevenueProjectionDashboard />
        </TabsContent>

        {/* Caixa Financeiro Tab */}
        <TabsContent value="cashflow">
          <PartnerCashflowDashboard />
        </TabsContent>

        {/* Contratos Tab */}
        <TabsContent value="contracts" className="space-y-4">
          <Card>
            <CardHeader className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <CardTitle as="h2">Todos os Contratos</CardTitle>
                <CardDescription>Lista de todos os contratos de parceiros</CardDescription>
              </div>
              <Button variant="outline" size="sm" onClick={exportContracts}>
                <Download className="h-4 w-4 mr-2" />
                Exportar CSV
              </Button>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              {/* Filters */}
              <div className="flex flex-col sm:flex-row gap-3 mb-4">
                <div className="relative flex-1">
                  <Input
                    placeholder="Buscar por nome ou email..."
                    value={contractSearch}
                    onChange={(e) => setContractSearch(e.target.value)}
                    className="pl-9"
                  />
                  <Eye className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                </div>
                <Select value={contractStatusFilter} onValueChange={setContractStatusFilter}>
                  <SelectTrigger className="w-full sm:w-[160px]" aria-label="Status">
                    <SelectValue placeholder="Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos os Status</SelectItem>
                    <SelectItem value="ACTIVE">Ativo</SelectItem>
                    <SelectItem value="SUSPENDED">Suspenso</SelectItem>
                    <SelectItem value="CLOSED">Encerrado</SelectItem>
                    <SelectItem value="PENDING">Pendente</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={contractPlanFilter} onValueChange={setContractPlanFilter}>
                  <SelectTrigger className="w-full sm:w-[160px]" aria-label="Plano">
                    <SelectValue placeholder="Plano" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos os Planos</SelectItem>
                    {uniquePlanNames.map(plan => (
                      <SelectItem key={plan} value={plan}>{plan}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select value={financialStatusFilter} onValueChange={setFinancialStatusFilter}>
                  <SelectTrigger className="w-full sm:w-[160px]" aria-label="Financeiro">
                    <SelectValue placeholder="Financeiro" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos (Financeiro)</SelectItem>
                    <SelectItem value="paid">Pago</SelectItem>
                    <SelectItem value="pending_payment">Pgto Pendente</SelectItem>
                    <SelectItem value="overdue">Inadimplente</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={contractDemoFilter} onValueChange={setContractDemoFilter}>
                  <SelectTrigger className="w-full sm:w-[160px]" aria-label="Conta">
                    <SelectValue placeholder="Conta" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todas as Contas</SelectItem>
                    <SelectItem value="demo">Só Demo</SelectItem>
                    <SelectItem value="real">Só com Investimento</SelectItem>
                  </SelectContent>
                </Select>
                {hasActiveFilters && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setContractSearch('');
                      setContractStatusFilter('all');
                      setContractPlanFilter('all');
                      setFinancialStatusFilter('all');
                      setContractDemoFilter('all');
                    }}
                    className="shrink-0"
                  >
                    <XCircle className="h-4 w-4 mr-1" />
                    Limpar
                  </Button>
                )}
              </div>
              {hasActiveFilters && (
                <p className="text-sm text-muted-foreground mb-3">
                  Exibindo {filteredContracts.length} de {contracts.length} contratos
                </p>
              )}
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Parceiro</TableHead>
                    <TableHead className="hidden md:table-cell">Plano</TableHead>
                    <TableHead>Aporte</TableHead>
                    <TableHead className="hidden sm:table-cell">Recebido</TableHead>
                    <TableHead className="hidden lg:table-cell">Teto</TableHead>
                    <TableHead className="hidden lg:table-cell">Progresso</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredContracts.length > 0 && (
                    <TableRow className="bg-muted/40">
                      <TableCell className="font-semibold align-top">
                        Total
                        <span className="block text-xs font-normal text-muted-foreground">
                          {filteredTotals.count} {filteredTotals.count === 1 ? 'contrato' : 'contratos'}
                        </span>
                        <span className="block text-xs font-normal text-muted-foreground sm:hidden">
                          Aporte {formatPrice(filteredTotals.aporte)} · Recebido {formatPrice(filteredTotals.received)} · Teto {formatPrice(filteredTotals.cap)}
                        </span>
                      </TableCell>
                      <TableCell className="hidden md:table-cell" />
                      <TableCell className="font-semibold">{formatPrice(filteredTotals.aporte)}</TableCell>
                      <TableCell className="text-green-700 font-semibold hidden sm:table-cell">{formatPrice(filteredTotals.received)}</TableCell>
                      <TableCell className="font-semibold hidden lg:table-cell">{formatPrice(filteredTotals.cap)}</TableCell>
                      <TableCell className="hidden lg:table-cell" />
                      <TableCell />
                      <TableCell />
                    </TableRow>
                  )}
                  {filteredContracts.map((contract) => {
                    const progress = (contract.total_received / contract.total_cap) * 100;
                    return (
                      <TableRow key={contract.id}>
                        <TableCell>
                          <div>
                            <p className="font-medium">{contract.user_name}</p>
                            <p className="text-xs text-muted-foreground">{contract.user_email}</p>
                          </div>
                        </TableCell>
                        <TableCell className="hidden md:table-cell">
                          {contract.plan_name}
                          {(contract as any).cotas > 1 && (
                            <Badge variant="outline" className="ml-1 text-[10px]">{(contract as any).cotas}x</Badge>
                          )}
                        </TableCell>
                        <TableCell>{formatPrice(contract.aporte_value)}</TableCell>
                        <TableCell className="text-green-600 font-medium hidden sm:table-cell">{formatPrice(contract.total_received)}</TableCell>
                        <TableCell className="hidden lg:table-cell">{formatPrice(contract.total_cap)}</TableCell>
                        <TableCell className="hidden lg:table-cell">
                          <div className="flex items-center gap-2">
                            <div className="w-20 h-2 bg-muted rounded-full overflow-hidden">
                              <div 
                                className="h-full bg-primary rounded-full transition-all"
                                style={{ width: `${Math.min(progress, 100)}%` }}
                              />
                            </div>
                            <span className="text-xs">{progress.toFixed(1)}%</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            {getStatusBadge(contract.status)}
                            {(contract as any).is_demo && (
                              <Badge className="bg-purple-500/10 text-purple-600 border-purple-500/20 text-[10px] px-1.5">DEMO</Badge>
                            )}
                            {contract.financial_status === 'pending_payment' && (
                              <Badge className="bg-yellow-500/10 text-yellow-600 border-yellow-500/20 text-[10px] px-1.5">Pgto Pendente</Badge>
                            )}
                            {contract.financial_status === 'overdue' && (
                              <Badge className="bg-red-500/10 text-red-600 border-red-500/20 text-[10px] px-1.5">Inadimplente</Badge>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-2 flex-wrap">
                            {/* Detail View Button */}
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setSelectedPartnerForDetail(contract)}
                              title="Ver detalhes do parceiro"
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                            {/* Super-admin impersonation actions */}
                            <ImpersonateActions targetUserId={contract.user_id} targetName={contract.user_name} />

                            {/* Financial Status Button */}
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setSelectedContractForFinancial(contract);
                                setNewFinancialStatus(contract.financial_status || 'paid');
                                setFinancialStatusNote(contract.financial_status_note || '');
                                setFinancialStatusDialogOpen(true);
                              }}
                              title="Alterar status financeiro"
                              className={contract.financial_status !== 'paid' ? 'text-red-600 border-red-300 hover:bg-red-50' : ''}
                            >
                              <DollarSign className="h-4 w-4" />
                            </Button>
                            {/* Manual Credit Button - Only for ACTIVE contracts */}
                            {contract.status === 'ACTIVE' && (
                              <Button 
                                variant="outline" 
                                size="sm"
                                onClick={() => {
                                  setSelectedContractForCredit(contract);
                                  setCreditAmount('');
                                  setCreditType('bonus');
                                  setCreditDescription('');
                                  setCreditConsumesCap(true);
                                  setIsCreditDialogOpen(true);
                                }}
                                title="Adicionar crédito manual"
                                className="text-green-600 border-green-300 hover:bg-green-50"
                              >
                                <Coins className="h-4 w-4" />
                              </Button>
                            )}
                            {/* Upgrade Cotas Button - Only for ACTIVE contracts with max_cotas > 1 */}
                            {contract.status === 'ACTIVE' && (() => {
                              const plan = plans.find(p => p.name === contract.plan_name);
                              const maxCotas = (plan as any)?.max_cotas || 1;
                              const currentCotas = (contract as any).cotas || 1;
                              if (maxCotas > 1 && currentCotas < maxCotas) {
                                return (
                                  <Button 
                                    variant="outline" 
                                    size="sm"
                                    onClick={() => {
                                      setSelectedContractForUpgrade(contract);
                                      setNewCotasValue(currentCotas + 1);
                                      setIsUpgradeCotasOpen(true);
                                    }}
                                    title="Upgrade de cotas"
                                    className="text-blue-600 border-blue-300 hover:bg-blue-50"
                                  >
                                    <TrendingUp className="h-4 w-4" />
                                  </Button>
                                );
                              }
                              return null;
                            })()}
                            {/* Upgrade Plan Button - Only for ACTIVE contracts */}
                            {contract.status === 'ACTIVE' && (() => {
                              const superiorPlans = plans.filter(p => p.is_active && p.aporte_value > contract.aporte_value);
                              if (superiorPlans.length > 0) {
                                return (
                                  <Button 
                                    variant="outline" 
                                    size="sm"
                                    onClick={() => {
                                      setSelectedContractForPlanUpgrade(contract);
                                      setSelectedNewPlanId('');
                                      setIsUpgradePlanOpen(true);
                                    }}
                                    title="Upgrade de plano"
                                    className="text-purple-600 border-purple-300 hover:bg-purple-50"
                                  >
                                    <Rocket className="h-4 w-4" />
                                  </Button>
                                );
                              }
                              return null;
                            })()}
                            {contract.status === 'ACTIVE' && (
                              <Dialog>
                                <DialogTrigger asChild>
                                  <Button variant="outline" size="sm">
                                    <XCircle className="h-4 w-4" />
                                  </Button>
                                </DialogTrigger>
                                <DialogContent>
                                  <DialogHeader>
                                    <DialogTitle>Suspender Contrato</DialogTitle>
                                    <DialogDescription>
                                      Informe o motivo da suspensão
                                    </DialogDescription>
                                  </DialogHeader>
                                  <div className="space-y-4 py-4">
                                    <div className="space-y-2">
                                      <Label>Motivo</Label>
                                      <Input 
                                        value={suspendReason}
                                        onChange={(e) => setSuspendReason(e.target.value)}
                                        placeholder="Ex: Fraude detectada"
                                      />
                                    </div>
                                  </div>
                                  <DialogFooter>
                                    <Button 
                                      variant="destructive"
                                      onClick={() => {
                                        updateContractStatus(contract.id, 'SUSPENDED', suspendReason);
                                        setSuspendReason('');
                                      }}
                                      disabled={processing}
                                    >
                                      Suspender
                                    </Button>
                                  </DialogFooter>
                                </DialogContent>
                              </Dialog>
                            )}
                            {contract.status === 'SUSPENDED' && (
                              <Button 
                                variant="outline" 
                                size="sm"
                                onClick={() => updateContractStatus(contract.id, 'ACTIVE')}
                                disabled={processing}
                              >
                                <CheckCircle className="h-4 w-4" />
                              </Button>
                            )}
                            {contract.status === 'CLOSED' && (contract.bonus_bids_received || 0) > 0 && (
                              <AlertDialog>
                                <AlertDialogTrigger asChild>
                                  <Button variant="outline" size="sm" className="text-orange-600 border-orange-300 hover:bg-orange-50">
                                    <AlertTriangle className="h-4 w-4 mr-1" />
                                    Corrigir Bônus ({contract.bonus_bids_received})
                                  </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                  <AlertDialogHeader>
                                    <AlertDialogTitle>Corrigir Lances Bônus</AlertDialogTitle>
                                    <AlertDialogDescription>
                                      Este contrato foi encerrado antes da implementação da expiração automática de bônus. 
                                      Serão descontados <strong>{contract.bonus_bids_received} lances</strong> do saldo de {contract.user_name}.
                                    </AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter>
                                    <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                    <AlertDialogAction
                                      onClick={() => correctBonusBids(contract)}
                                      disabled={processing}
                                    >
                                      Confirmar Correção
                                    </AlertDialogAction>
                                  </AlertDialogFooter>
                                </AlertDialogContent>
                              </AlertDialog>
                            )}
                            {/* Convert Demo to Regular */}
                            {contract.status === 'ACTIVE' && (contract as any).is_demo && (
                              <AlertDialog>
                                <AlertDialogTrigger asChild>
                                  <Button variant="outline" size="sm" className="text-purple-600 border-purple-300 hover:bg-purple-50" title="Converter para contrato regular">
                                    <Zap className="h-4 w-4 mr-1" />
                                    Regular
                                  </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                  <AlertDialogHeader>
                                    <AlertDialogTitle>Converter para Contrato Regular</AlertDialogTitle>
                                    <AlertDialogDescription>
                                      O contrato de <strong>{contract.user_name}</strong> ({contract.plan_name}) será convertido para regular.
                                      Isso irá ativar repasses semanais, bônus de indicação e pontos de equipe retroativamente.
                                    </AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter>
                                    <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                    <AlertDialogAction
                                      onClick={async () => {
                                        try {
                                          // Update is_demo to false
                                          const { error } = await supabase
                                            .from('partner_contracts')
                                            .update({ is_demo: false } as any)
                                            .eq('id', contract.id);
                                          
                                          if (error) throw error;

                                          // Trigger retroactive bonuses via RPC
                                          await supabase.rpc('ensure_partner_referral_bonuses', { p_contract_id: contract.id });

                                          toast({ title: 'Sucesso', description: `Contrato de ${contract.user_name} convertido para regular.` });
                                          refreshData();
                                        } catch (err: any) {
                                          toast({ title: 'Erro', description: err.message || 'Erro ao converter contrato', variant: 'destructive' });
                                        }
                                      }}
                                      disabled={processing}
                                    >
                                      Converter para Regular
                                    </AlertDialogAction>
                                  </AlertDialogFooter>
                                </AlertDialogContent>
                              </AlertDialog>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
              {contracts.length === 0 && (
                <div className="text-center py-8 text-muted-foreground">
                  Nenhum contrato encontrado
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Planos Tab */}
        <TabsContent value="plans" className="space-y-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between flex-wrap gap-3">
              <div>
                <CardTitle as="h2">Planos de Participação</CardTitle>
                <CardDescription>Configure os planos disponíveis</CardDescription>
              </div>
              <div className="flex items-center gap-4 flex-wrap">
                <div className="flex items-center gap-2">
                  <Switch
                    id="show-inactive-plans"
                    checked={showInactivePlans}
                    onCheckedChange={setShowInactivePlans}
                  />
                  <Label htmlFor="show-inactive-plans" className="text-sm cursor-pointer">
                    Mostrar inativos
                  </Label>
                </div>
              <Dialog open={isCreatingPlan} onOpenChange={setIsCreatingPlan}>
                <DialogTrigger asChild>
                  <Button>
                    <Plus className="h-4 w-4 mr-2" />
                    Novo Plano
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Criar Novo Plano</DialogTitle>
                    <DialogDescription>
                      Configure os detalhes do novo plano de participação
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4 py-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label>Nome Interno</Label>
                        <Input 
                          value={newPlan.name}
                          onChange={(e) => setNewPlan({...newPlan, name: e.target.value})}
                          placeholder="ex: starter"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Nome de Exibição</Label>
                        <Input 
                          value={newPlan.display_name}
                          onChange={(e) => setNewPlan({...newPlan, display_name: e.target.value})}
                          placeholder="ex: Plano Starter"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Valor do Aporte (R$)</Label>
                        <Input 
                          type="number"
                          value={newPlan.aporte_value}
                          onChange={(e) => setNewPlan({...newPlan, aporte_value: Number(e.target.value)})}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Limite Semanal (R$)</Label>
                        <Input 
                          type="number"
                          value={newPlan.weekly_cap}
                          onChange={(e) => setNewPlan({...newPlan, weekly_cap: Number(e.target.value)})}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Teto Total (R$)</Label>
                        <Input 
                          type="number"
                          value={newPlan.total_cap}
                          onChange={(e) => setNewPlan({...newPlan, total_cap: Number(e.target.value)})}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Ordem de Exibição</Label>
                        <Input 
                          type="number"
                          value={newPlan.sort_order}
                          onChange={(e) => setNewPlan({...newPlan, sort_order: Number(e.target.value)})}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Bônus Indicação (%)</Label>
                        <Input 
                          type="number"
                          min={0}
                          max={100}
                          value={newPlan.referral_bonus_percentage}
                          onChange={(e) => setNewPlan({...newPlan, referral_bonus_percentage: Number(e.target.value)})}
                        />
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <input 
                        type="checkbox"
                        checked={newPlan.is_active}
                        onChange={(e) => setNewPlan({...newPlan, is_active: e.target.checked})}
                      />
                      <Label>Plano ativo</Label>
                    </div>

                    <div className="space-y-2">
                      <Label>Bônus de Lances</Label>
                      <Input 
                        type="number"
                        value={newPlan.bonus_bids}
                        onChange={(e) => setNewPlan({...newPlan, bonus_bids: parseInt(e.target.value) || 0})}
                        placeholder="0"
                      />
                      <p className="text-xs text-muted-foreground">
                        Lances creditados automaticamente ao comprar o plano
                      </p>
                    </div>

                    <div className="space-y-2">
                      <Label>Pontos Gerados (Rede Binária)</Label>
                      <Input 
                        type="number"
                        min={0}
                        value={newPlan.binary_points}
                        onChange={(e) => setNewPlan({...newPlan, binary_points: parseInt(e.target.value) || 0})}
                        placeholder="0"
                      />
                      <p className="text-xs text-muted-foreground">
                        Pontos propagados na rede binária ao ativar este plano
                      </p>
                    </div>

                    <div className="border-t pt-4 space-y-4">
                      <h3 className="text-sm font-semibold flex items-center gap-2">
                        <Coins className="h-4 w-4" />
                        Configuração de Cotas
                      </h3>
                      <div className="grid grid-cols-3 gap-4">
                        <div className="space-y-2">
                          <Label>Máx. Cotas</Label>
                          <Input 
                            type="number"
                            min={1}
                            value={newPlan.max_cotas}
                            onChange={(e) => setNewPlan({...newPlan, max_cotas: parseInt(e.target.value) || 1})}
                          />
                          <p className="text-xs text-muted-foreground">Limite de cotas por parceiro</p>
                        </div>
                        <div className="space-y-2">
                          <Label>Cap Mensal (%)</Label>
                          <Input 
                            type="number"
                            step={0.01}
                            min={0}
                            value={newPlan.monthly_return_cap}
                            onChange={(e) => setNewPlan({...newPlan, monthly_return_cap: parseFloat(e.target.value) || 0})}
                          />
                          <p className="text-xs text-muted-foreground">Ex: 0.10 = 10%</p>
                        </div>
                        <div className="space-y-2">
                          <Label>Cap Total (%)</Label>
                          <Input 
                            type="number"
                            step={0.01}
                            min={0}
                            value={newPlan.total_return_cap}
                            onChange={(e) => setNewPlan({...newPlan, total_return_cap: parseFloat(e.target.value) || 0})}
                          />
                          <p className="text-xs text-muted-foreground">Ex: 2.0 = 200%</p>
                        </div>
                      </div>
                      {newPlan.max_cotas > 1 && newPlan.aporte_value > 0 && (
                        <div className="p-3 bg-blue-500/10 border border-blue-500/20 rounded-lg text-sm space-y-1">
                          <p className="font-medium text-blue-700">Resumo com {newPlan.max_cotas} cotas:</p>
                          <p className="text-muted-foreground">Aporte total: <span className="font-medium">{formatPrice(newPlan.aporte_value * newPlan.max_cotas)}</span></p>
                          <p className="text-muted-foreground">Teto total: <span className="font-medium">{formatPrice(newPlan.total_cap * newPlan.max_cotas)}</span></p>
                          <p className="text-muted-foreground">Teto semanal: <span className="font-medium">{formatPrice(newPlan.weekly_cap * newPlan.max_cotas)}</span></p>
                        </div>
                      )}
                    </div>
                    
                    {newPlan.aporte_value > 0 && newPlan.total_cap > 0 && (
                      <div className="p-3 bg-muted/50 rounded-lg">
                        <p className="text-sm text-muted-foreground">
                          Retorno máximo: <span className="font-medium text-green-600">{((newPlan.total_cap / newPlan.aporte_value) * 100).toFixed(0)}%</span>
                        </p>
                      </div>
                    )}
                  </div>
                  <DialogFooter>
                    <Button variant="outline" onClick={() => setIsCreatingPlan(false)}>
                      Cancelar
                    </Button>
                    <Button 
                      onClick={handleCreatePlan}
                      disabled={processing || !newPlan.name || !newPlan.display_name || newPlan.aporte_value <= 0}
                    >
                      {processing ? 'Criando...' : 'Criar Plano'}
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
              </div>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Nome</TableHead>
                    <TableHead>Aporte</TableHead>
                    <TableHead>Limite Semanal</TableHead>
                    <TableHead>Teto Total</TableHead>
                    <TableHead>Retorno</TableHead>
                    <TableHead>Bônus Ind.</TableHead>
                    <TableHead>Lances Bônus</TableHead>
                    <TableHead>Pontos Bin.</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {plans.filter(p => showInactivePlans || p.is_active).map((plan) => (
                    <TableRow key={plan.id}>
                      <TableCell className="font-medium">
                        <div className="flex items-center gap-2">
                          {plan.display_name}
                          {(plan as any).max_cotas > 1 && (
                            <Badge variant="outline" className="text-xs">
                              Até {(plan as any).max_cotas} cotas
                            </Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>{formatPrice(plan.aporte_value)}</TableCell>
                      <TableCell>{formatPrice(plan.weekly_cap)}</TableCell>
                      <TableCell>{formatPrice(plan.total_cap)}</TableCell>
                      <TableCell className="text-green-600">
                        {((plan.total_cap / plan.aporte_value) * 100).toFixed(0)}%
                      </TableCell>
                      <TableCell className="text-blue-600 font-medium">
                        {plan.referral_bonus_percentage ?? 10}%
                      </TableCell>
                      <TableCell className="text-yellow-600 font-medium">
                        {plan.bonus_bids ?? 0}
                      </TableCell>
                      <TableCell className="text-purple-600 font-medium">
                        {planBinaryPoints[plan.name] ?? 0}
                      </TableCell>
                      <TableCell>
                        <Badge variant={plan.is_active ? 'default' : 'secondary'}>
                          {plan.is_active ? 'Ativo' : 'Inativo'}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-2">
                          <Dialog>
                            <DialogTrigger asChild>
                                <Button 
                                variant="outline" 
                                size="sm"
                                onClick={async () => {
                                  const { data: pointsData } = await supabase
                                    .from('partner_level_points')
                                    .select('points')
                                    .eq('plan_name', plan.name)
                                    .maybeSingle();
                                  setEditingPlan({ ...plan, binary_points: pointsData?.points ?? 0 });
                                }}
                              >
                                <Edit className="h-4 w-4" />
                              </Button>
                            </DialogTrigger>
                            <DialogContent>
                              <DialogHeader>
                                <DialogTitle>Editar Plano</DialogTitle>
                              </DialogHeader>
                              {editingPlan && (
                                <div className="space-y-4 py-4">
                                  <div className="grid grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                      <Label>Nome de Exibição</Label>
                                      <Input 
                                        value={editingPlan.display_name}
                                        onChange={(e) => setEditingPlan({...editingPlan, display_name: e.target.value})}
                                      />
                                    </div>
                                    <div className="space-y-2">
                                      <Label>Valor do Aporte (R$)</Label>
                                      <Input 
                                        type="number"
                                        value={editingPlan.aporte_value}
                                        onChange={(e) => setEditingPlan({...editingPlan, aporte_value: Number(e.target.value)})}
                                      />
                                    </div>
                                    <div className="space-y-2">
                                      <Label>Limite Semanal (R$)</Label>
                                      <Input 
                                        type="number"
                                        value={editingPlan.weekly_cap}
                                        onChange={(e) => setEditingPlan({...editingPlan, weekly_cap: Number(e.target.value)})}
                                      />
                                    </div>
                                    <div className="space-y-2">
                                      <Label>Teto Total (R$)</Label>
                                      <Input 
                                        type="number"
                                        value={editingPlan.total_cap}
                                        onChange={(e) => setEditingPlan({...editingPlan, total_cap: Number(e.target.value)})}
                                      />
                                    </div>
                                  </div>
                                  <div className="space-y-2">
                                    <Label>Ordem de Exibição</Label>
                                    <Input 
                                      type="number"
                                      min={0}
                                      value={editingPlan.sort_order ?? 0}
                                      onChange={(e) => setEditingPlan({...editingPlan, sort_order: parseInt(e.target.value) || 0})}
                                    />
                                    <p className="text-xs text-muted-foreground">
                                      Define a sequência em que o plano aparece para o parceiro. Menor número aparece primeiro.
                                    </p>
                                  </div>
                                  <div className="flex items-center gap-2">
                                    <input 
                                      type="checkbox"
                                      checked={editingPlan.is_active}
                                      onChange={(e) => setEditingPlan({...editingPlan, is_active: e.target.checked})}
                                    />
                                    <Label>Plano ativo</Label>
                                  </div>
                                  <div className="space-y-2">
                                    <Label>Bônus Indicação (%)</Label>
                                    <Input 
                                      type="number"
                                      min={0}
                                      max={100}
                                      value={editingPlan.referral_bonus_percentage ?? 10}
                                      onChange={(e) => setEditingPlan({...editingPlan, referral_bonus_percentage: Number(e.target.value)})}
                                    />
                                  </div>
                                  <div className="space-y-2">
                                    <Label>Bônus de Lances</Label>
                                    <Input 
                                      type="number"
                                      min={0}
                                      value={editingPlan.bonus_bids ?? 0}
                                      onChange={(e) => setEditingPlan({...editingPlan, bonus_bids: parseInt(e.target.value) || 0})}
                                    />
                                    <p className="text-xs text-muted-foreground">
                                      Lances creditados ao adquirir o plano
                                    </p>
                                  </div>
                                  <div className="space-y-2">
                                    <Label>Pontos Gerados (Rede Binária)</Label>
                                    <Input 
                                      type="number"
                                      min={0}
                                      value={editingPlan.binary_points ?? 0}
                                      onChange={(e) => setEditingPlan({...editingPlan, binary_points: parseInt(e.target.value) || 0})}
                                    />
                                    <p className="text-xs text-muted-foreground">
                                      Pontos propagados na rede binária ao ativar este plano
                                    </p>
                                  </div>

                                  <div className="border-t pt-4 space-y-4">
                                    <h3 className="text-sm font-semibold flex items-center gap-2">
                                      <Coins className="h-4 w-4" />
                                      Configuração de Cotas
                                    </h3>
                                    <div className="grid grid-cols-3 gap-4">
                                      <div className="space-y-2">
                                        <Label>Máx. Cotas</Label>
                                        <Input 
                                          type="number"
                                          min={1}
                                          value={editingPlan.max_cotas ?? 1}
                                          onChange={(e) => setEditingPlan({...editingPlan, max_cotas: parseInt(e.target.value) || 1})}
                                        />
                                      </div>
                                      <div className="space-y-2">
                                        <Label>Cap Mensal (%)</Label>
                                        <Input 
                                          type="number"
                                          step={0.01}
                                          min={0}
                                          value={editingPlan.monthly_return_cap ?? 0.10}
                                          onChange={(e) => setEditingPlan({...editingPlan, monthly_return_cap: parseFloat(e.target.value) || 0})}
                                        />
                                        <p className="text-xs text-muted-foreground">Ex: 0.10 = 10%</p>
                                      </div>
                                      <div className="space-y-2">
                                        <Label>Cap Total (%)</Label>
                                        <Input 
                                          type="number"
                                          step={0.01}
                                          min={0}
                                          value={editingPlan.total_return_cap ?? 2.0}
                                          onChange={(e) => setEditingPlan({...editingPlan, total_return_cap: parseFloat(e.target.value) || 0})}
                                        />
                                        <p className="text-xs text-muted-foreground">Ex: 2.0 = 200%</p>
                                      </div>
                                    </div>
                                    {(editingPlan.max_cotas ?? 1) > 1 && editingPlan.aporte_value > 0 && (
                                      <div className="p-3 bg-blue-500/10 border border-blue-500/20 rounded-lg text-sm space-y-1">
                                        <p className="font-medium text-blue-700">Resumo com {editingPlan.max_cotas} cotas:</p>
                                        <p className="text-muted-foreground">Aporte total: <span className="font-medium">{formatPrice(editingPlan.aporte_value * editingPlan.max_cotas)}</span></p>
                                        <p className="text-muted-foreground">Teto total: <span className="font-medium">{formatPrice(editingPlan.total_cap * editingPlan.max_cotas)}</span></p>
                                        <p className="text-muted-foreground">Teto semanal: <span className="font-medium">{formatPrice(editingPlan.weekly_cap * editingPlan.max_cotas)}</span></p>
                                      </div>
                                    )}
                                  </div>
                                </div>
                              )}
                              <DialogFooter>
                                <Button 
                                  onClick={async () => {
                                    const { binary_points, ...planFields } = editingPlan;
                                    await updatePlan(editingPlan.id, planFields);
                                    
                                    // Upsert binary points
                                    const { data: existing } = await supabase
                                      .from('partner_level_points')
                                      .select('id')
                                      .eq('plan_name', editingPlan.name)
                                      .maybeSingle();
                                    
                                    if (existing) {
                                      await supabase.from('partner_level_points').update({ points: binary_points ?? 0 }).eq('id', existing.id);
                                    } else {
                                      await supabase.from('partner_level_points').insert({ plan_name: editingPlan.name, points: binary_points ?? 0 });
                                    }
                                    
                                    setEditingPlan(null);
                                  }}
                                  disabled={processing}
                                >
                                  Salvar
                                </Button>
                              </DialogFooter>
                            </DialogContent>
                          </Dialog>
                          
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button variant="outline" size="sm">
                                <Trash2 className="h-4 w-4 text-destructive" />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Deletar Plano</AlertDialogTitle>
                                <AlertDialogDescription>
                                  {contracts.filter(c => c.plan_name === plan.name).length > 0 ? (
                                    <>
                                      Este plano possui contratos vinculados e será <strong>desativado</strong> (não deletado permanentemente).
                                    </>
                                  ) : (
                                    <>
                                      Este plano não possui contratos e será <strong>deletado permanentemente</strong>.
                                    </>
                                  )}
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                <AlertDialogAction
                                  onClick={() => handleDeletePlan(plan.id)}
                                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                >
                                  {contracts.filter(c => c.plan_name === plan.name).length > 0 ? 'Desativar' : 'Deletar'}
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Repasses Tab */}
        <TabsContent value="payouts" className="space-y-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle as="h2">Histórico de Repasses</CardTitle>
                <CardDescription>Todos os repasses processados</CardDescription>
              </div>
              <Button variant="outline" size="sm" onClick={exportPayouts}>
                <Download className="h-4 w-4 mr-2" />
                Exportar CSV
              </Button>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Mês</TableHead>
                    <TableHead>Contrato</TableHead>
                    <TableHead>Calculado</TableHead>
                    <TableHead>Valor Final</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {payouts.map((payout) => {
                    const contract = contracts.find(c => c.id === payout.partner_contract_id);
                    return (
                      <TableRow key={payout.id}>
                        <TableCell>{formatPeriod(payout.period_start, payout.period_end)}</TableCell>
                        <TableCell>
                          <div>
                            <p className="font-medium">{contract?.user_name || 'N/A'}</p>
                            <p className="text-xs text-muted-foreground">{contract?.plan_name}</p>
                          </div>
                        </TableCell>
                        <TableCell>{formatPrice(payout.calculated_amount)}</TableCell>
                        <TableCell className="font-medium">{formatPrice(payout.amount)}</TableCell>
                        <TableCell>
                          <Badge variant={payout.status === 'PAID' ? 'default' : 'destructive'}>
                            {payout.status === 'PAID' ? 'Creditado' : 'Cancelado'}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-2">
                            {payout.paid_at && (
                              <span className="text-xs text-muted-foreground">
                                Creditado em {formatDate(payout.paid_at)}
                              </span>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
              {payouts.length === 0 && (
                <div className="text-center py-8 text-muted-foreground">
                  Nenhum repasse processado ainda
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Saques Tab */}
        <TabsContent value="withdrawals" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle as="h2">Solicitações de Saque</CardTitle>
              <CardDescription>Gerencie as solicitações de saque dos parceiros</CardDescription>
            </CardHeader>
            <CardContent className="overflow-x-auto space-y-4">
              {/* Filtros */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-end gap-2">
                  <div className="flex-1 min-w-[200px]">
                    <Label className="text-xs text-muted-foreground">Buscar</Label>
                    <div className="relative">
                      <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        value={wSearch}
                        onChange={(e) => setWSearch(e.target.value)}
                        placeholder="Nome, e-mail, PIX ou ID…"
                        className="pl-8 h-9"
                      />
                    </div>
                  </div>
                  <div className="min-w-[170px]">
                    <Label className="text-xs text-muted-foreground">Status</Label>
                    <Select value={wStatus} onValueChange={setWStatus}>
                      <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Todos</SelectItem>
                        <SelectItem value="APPROVED">Aguardando Pagamento</SelectItem>
                        <SelectItem value="PAID">Pago</SelectItem>
                        <SelectItem value="REJECTED">Rejeitado</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="min-w-[140px]">
                    <Label className="text-xs text-muted-foreground">Plano</Label>
                    <Select value={wPlan} onValueChange={setWPlan}>
                      <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Todos</SelectItem>
                        {withdrawalPlanOptions.map((p) => (
                          <SelectItem key={p} value={p}>{p}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="min-w-[130px]">
                    <Label className="text-xs text-muted-foreground">Tipo PIX</Label>
                    <Select value={wPixType} onValueChange={setWPixType}>
                      <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Todos</SelectItem>
                        <SelectItem value="cpf">CPF</SelectItem>
                        <SelectItem value="cnpj">CNPJ</SelectItem>
                        <SelectItem value="email">E-mail</SelectItem>
                        <SelectItem value="telefone">Telefone</SelectItem>
                        <SelectItem value="aleatoria">Aleatória</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="w-[110px]">
                    <Label className="text-xs text-muted-foreground">Min (R$)</Label>
                    <Input type="number" inputMode="decimal" value={wMinAmount} onChange={(e) => setWMinAmount(e.target.value)} className="h-9" placeholder="0" />
                  </div>
                  <div className="w-[110px]">
                    <Label className="text-xs text-muted-foreground">Max (R$)</Label>
                    <Input type="number" inputMode="decimal" value={wMaxAmount} onChange={(e) => setWMaxAmount(e.target.value)} className="h-9" placeholder="∞" />
                  </div>
                  <div className="w-[150px]">
                    <Label className="text-xs text-muted-foreground">De</Label>
                    <Input type="date" value={wDateFrom} onChange={(e) => setWDateFrom(e.target.value)} className="h-9" />
                  </div>
                  <div className="w-[150px]">
                    <Label className="text-xs text-muted-foreground">Até</Label>
                    <Input type="date" value={wDateTo} onChange={(e) => setWDateTo(e.target.value)} className="h-9" />
                  </div>
                  <Button variant="outline" size="sm" onClick={clearWithdrawalFilters} className="h-9">
                    <X className="h-4 w-4 mr-1" /> Limpar
                  </Button>
                </div>

                {/* Resumo + contador */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <div className="rounded-md border bg-muted/30 px-3 py-2">
                    <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Quantidade</p>
                    <p className="text-base font-semibold">{withdrawalSummary.count} <span className="text-xs font-normal text-muted-foreground">de {withdrawals.length}</span></p>
                  </div>
                  <div className="rounded-md border bg-muted/30 px-3 py-2">
                    <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Total filtrado</p>
                    <p className="text-base font-semibold">{formatPrice(withdrawalSummary.total)}</p>
                  </div>
                  <div className="rounded-md border bg-muted/30 px-3 py-2">
                    <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Líquido a pagar (Aprovados)</p>
                    <p className="text-base font-semibold text-yellow-600">{formatPrice(withdrawalSummary.netApproved)}</p>
                  </div>
                </div>
              </div>

              {withdrawals.length > 0 && filteredWithdrawals.length < withdrawals.length && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-sm">
                  <span className="text-amber-700 dark:text-amber-400">
                    Filtros ativos escondendo {withdrawals.length - filteredWithdrawals.length} {withdrawals.length - filteredWithdrawals.length === 1 ? 'solicitação' : 'solicitações'}
                  </span>
                  <Button variant="ghost" size="sm" onClick={clearWithdrawalFilters} className="h-7 text-amber-700 dark:text-amber-400 hover:bg-amber-500/20">
                    <X className="h-3 w-3 mr-1" /> Limpar filtros
                  </Button>
                </div>
              )}

              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Parceiro</TableHead>
                    <TableHead className="hidden md:table-cell">Plano</TableHead>
                    <TableHead>
                      <button type="button" onClick={() => toggleWithdrawalSort('amount')} className="inline-flex items-center gap-1 hover:text-foreground">
                        Valor
                        {wSortBy === 'amount' ? (wSortDir === 'asc' ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />) : <ArrowUpDown className="h-3 w-3 opacity-50" />}
                      </button>
                    </TableHead>
                    <TableHead className="hidden lg:table-cell">PIX</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="hidden sm:table-cell">
                      <button type="button" onClick={() => toggleWithdrawalSort('date')} className="inline-flex items-center gap-1 hover:text-foreground">
                        Data
                        {wSortBy === 'date' ? (wSortDir === 'asc' ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />) : <ArrowUpDown className="h-3 w-3 opacity-50" />}
                      </button>
                    </TableHead>
                    <TableHead>Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredWithdrawals.map((withdrawal) => (
                    <TableRow key={withdrawal.id}>
                      <TableCell>
                        <div>
                          <p className="font-medium">{withdrawal.user_name}</p>
                          <p className="text-xs text-muted-foreground">{withdrawal.user_email}</p>
                        </div>
                      </TableCell>
                      <TableCell className="hidden md:table-cell">{withdrawal.plan_name}</TableCell>
                      <TableCell className="font-medium">{formatPrice(withdrawal.amount)}</TableCell>
                      <TableCell className="hidden lg:table-cell">
                        <div className="text-sm flex items-center gap-1">
                          <div>
                            <p>{withdrawal.payment_details?.pix_key || '-'}</p>
                            <p className="text-xs text-muted-foreground capitalize">{withdrawal.payment_details?.pix_key_type || '-'}</p>
                          </div>
                          {withdrawal.payment_details?.pix_key && (
                            <Button aria-label="Copiar"
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7 shrink-0"
                              onClick={() => copyToClipboard(withdrawal.payment_details.pix_key, 'Chave PIX')}
                            >
                              <Copy className="h-3.5 w-3.5" />
                            </Button>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        {withdrawal.status === 'APPROVED' && (
                          <Badge className="bg-yellow-500/10 text-yellow-600 border-yellow-500/20">Aguardando Pagamento</Badge>
                        )}
                        {withdrawal.status === 'PAID' && (
                          <Badge className="bg-green-500/10 text-green-600 border-green-500/20">Pago</Badge>
                        )}
                        {withdrawal.status === 'REJECTED' && (
                          <Badge className="bg-red-500/10 text-red-600 border-red-500/20">Rejeitado</Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-sm hidden sm:table-cell">{formatDate(withdrawal.requested_at)}</TableCell>
                      <TableCell>
                        <div className="flex gap-2">
                          {withdrawal.status === 'APPROVED' && (
                            <>
                              <Button
                                variant="default"
                                size="sm"
                                onClick={() => setPixConfirmWithdrawal(withdrawal)}
                                disabled={processing}
                              >
                                <DollarSign className="h-4 w-4 mr-1" />
                                Marcar como Pago
                              </Button>
                              <Dialog>
                                <DialogTrigger asChild>
                                  <Button variant="outline" size="sm">
                                    <XCircle className="h-4 w-4" />
                                  </Button>
                                </DialogTrigger>
                                <DialogContent>
                                  <DialogHeader>
                                    <DialogTitle>Rejeitar Saque</DialogTitle>
                                    <DialogDescription>
                                      Informe o motivo da rejeição
                                    </DialogDescription>
                                  </DialogHeader>
                                  <div className="space-y-4 py-4">
                                    <div className="p-3 bg-muted rounded-lg text-sm">
                                      <p><strong>Parceiro:</strong> {withdrawal.user_name}</p>
                                      <p><strong>Valor:</strong> {formatPrice(withdrawal.amount)}</p>
                                      <p><strong>PIX:</strong> {withdrawal.payment_details?.pix_key}</p>
                                    </div>
                                    <div className="space-y-2">
                                      <Label>Motivo da rejeição</Label>
                                      <Input
                                        id={`reject-reason-${withdrawal.id}`}
                                        placeholder="Ex: Dados de pagamento incorretos..."
                                      />
                                    </div>
                                  </div>
                                  <DialogFooter>
                                    <Button
                                      variant="destructive"
                                      onClick={() => {
                                        const input = document.getElementById(`reject-reason-${withdrawal.id}`) as HTMLInputElement;
                                        if (input?.value) {
                                          rejectWithdrawal(withdrawal.id, input.value);
                                        }
                                      }}
                                      disabled={processing}
                                    >
                                      Rejeitar
                                    </Button>
                                  </DialogFooter>
                                </DialogContent>
                              </Dialog>
                            </>
                          )}
                          {withdrawal.status === 'PAID' && withdrawal.paid_at && (
                            <span className="text-xs text-green-600">
                              Pago em {formatDate(withdrawal.paid_at)}
                            </span>
                          )}
                          {(withdrawal.status === 'PAID' || withdrawal.status === 'APPROVED') && (
                            <WithdrawalReceiptDialog withdrawalId={withdrawal.id} />
                          )}
                          {withdrawal.status === 'REJECTED' && withdrawal.rejection_reason && (
                            <span className="text-xs text-red-600">
                              {withdrawal.rejection_reason}
                            </span>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              {withdrawals.length === 0 && (
                <div className="text-center py-8 text-muted-foreground">
                  Nenhuma solicitação de saque
                </div>
              )}
              {withdrawals.length > 0 && filteredWithdrawals.length === 0 && (
                <div className="text-center py-8 text-muted-foreground space-y-2">
                  <p>Nenhum saque corresponde aos filtros aplicados</p>
                  <Button variant="outline" size="sm" onClick={clearWithdrawalFilters}>
                    <X className="h-4 w-4 mr-1" /> Limpar filtros
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Dialog de Confirmação de Pagamento PIX */}
          <Dialog open={!!pixConfirmWithdrawal} onOpenChange={(open) => !open && setPixConfirmWithdrawal(null)}>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle>Confirmar Pagamento PIX</DialogTitle>
                <DialogDescription>
                  Copie os dados abaixo, faça o PIX manualmente e confirme.
                </DialogDescription>
              </DialogHeader>
              {pixConfirmWithdrawal && (
                <div className="space-y-4 py-2">
                  {/* Parceiro info */}
                  <div className="p-3 bg-muted rounded-lg text-sm space-y-1">
                    <p><strong>Parceiro:</strong> {pixConfirmWithdrawal.user_name}</p>
                    <p><strong>Email:</strong> {pixConfirmWithdrawal.user_email}</p>
                  </div>

                  {/* Valor em destaque */}
                  {(() => {
                    const gross = Number(pixConfirmWithdrawal.amount) || 0;
                    const hasNet = pixConfirmWithdrawal.net_amount !== null && pixConfirmWithdrawal.net_amount !== undefined;
                    const net = hasNet ? Number(pixConfirmWithdrawal.net_amount) : gross;
                    const fee = hasNet ? Number(pixConfirmWithdrawal.fee_amount ?? (gross - net)) : 0;
                    return (
                      <div className="p-4 bg-primary/10 rounded-lg text-center">
                        <p className="text-xs text-muted-foreground mb-1">Valor Líquido a Pagar</p>
                        <p className="text-2xl font-bold text-primary">{formatPrice(net)}</p>
                        {hasNet && (
                          <p className="text-xs text-muted-foreground mt-2">
                            Bruto: {formatPrice(gross)} • Taxa: {formatPrice(fee)}
                          </p>
                        )}
                      </div>
                    );
                  })()}

                  {/* Dados PIX */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between p-3 border rounded-lg">
                      <div>
                        <p className="text-xs text-muted-foreground">Chave PIX ({pixConfirmWithdrawal.payment_details?.pix_key_type || '-'})</p>
                        <p className="font-mono font-medium">{pixConfirmWithdrawal.payment_details?.pix_key || '-'}</p>
                      </div>
                      {pixConfirmWithdrawal.payment_details?.pix_key && (
                        <Button aria-label="Copiar" variant="ghost" size="icon" className="h-8 w-8 shrink-0" onClick={() => copyToClipboard(pixConfirmWithdrawal.payment_details.pix_key, 'Chave PIX')}>
                          <Copy className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                    {pixConfirmWithdrawal.payment_details?.holder_name && (
                      <div className="flex items-center justify-between p-3 border rounded-lg">
                        <div>
                          <p className="text-xs text-muted-foreground">Titular</p>
                          <p className="font-medium">{pixConfirmWithdrawal.payment_details.holder_name}</p>
                        </div>
                        <Button aria-label="Copiar" variant="ghost" size="icon" className="h-8 w-8 shrink-0" onClick={() => copyToClipboard(pixConfirmWithdrawal.payment_details.holder_name, 'Nome do titular')}>
                          <Copy className="h-4 w-4" />
                        </Button>
                      </div>
                    )}
                  </div>

                  {/* Copiar tudo */}
                  <Button variant="outline" className="w-full" onClick={() => copyAllPixData(pixConfirmWithdrawal)}>
                    <ClipboardCopy className="h-4 w-4 mr-2" />
                    Copiar Todos os Dados
                  </Button>

                  {/* Comprovante */}
                  <div className="flex items-center justify-between rounded-md border p-3">
                    <span className="text-sm text-muted-foreground">Comprovante do PIX (opcional)</span>
                    <WithdrawalReceiptDialog withdrawalId={pixConfirmWithdrawal.id} />
                  </div>

                  {/* Confirmar */}
                  <Button
                    className="w-full"
                    variant="outline"
                    onClick={async () => {
                      await markWithdrawalAsPaidManually(pixConfirmWithdrawal.id);
                      setPixConfirmWithdrawal(null);
                    }}
                    disabled={processing}
                  >
                    {processing ? (
                      <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                    ) : (
                      <CheckCircle className="h-4 w-4 mr-2" />
                    )}
                    {processing ? 'Confirmando...' : 'Confirmar Pagamento Manual'}
                  </Button>

                  <Button
                    className="w-full"
                    onClick={async () => {
                      await markWithdrawalAsPaid(pixConfirmWithdrawal.id);
                      setPixConfirmWithdrawal(null);
                    }}
                    disabled={processing}
                  >
                    {processing ? (
                      <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                    ) : (
                      <DollarSign className="h-4 w-4 mr-2" />
                    )}
                    {processing ? 'Enviando PIX...' : `Enviar PIX Automático (${getSettingValue('active_payment_gateway', 'veopag') === 'magenpay' ? 'MagenPay' : 'VeoPag'})`}
                  </Button>
                </div>
              )}
            </DialogContent>
          </Dialog>
        </TabsContent>

        {/* Encerramentos Tab */}
        <TabsContent value="terminations" className="space-y-4">
          {/* Configuração do prazo de estorno */}
          <Card>
            <CardHeader>
              <CardTitle as="h2">Configurações de Encerramento</CardTitle>
              <CardDescription>
                Prazo divulgado ao parceiro na tela de acompanhamento do estorno.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-col sm:flex-row sm:items-end gap-3 max-w-md">
                <div className="flex-1 space-y-2">
                  <Label htmlFor="term-sla">Prazo para pagamento do estorno (dias corridos)</Label>
                  <Input
                    id="term-sla"
                    type="number"
                    min={1}
                    max={90}
                    value={terminationSlaDays}
                    onChange={(e) => setTerminationSlaDays(Number(e.target.value))}
                  />
                </div>
                <Button variant="outline" onClick={handleSaveTerminationSla} disabled={processing}>
                  Salvar
                </Button>
              </div>
              <p className="text-xs text-muted-foreground mt-2">
                Contado a partir da aprovação do encerramento até a confirmação do PIX.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle as="h2">Solicitações de Encerramento Antecipado</CardTitle>
              <CardDescription>Gerencie as solicitações de encerramento de contratos</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Parceiro</TableHead>
                    <TableHead>Tipo</TableHead>
                    <TableHead>Valor Proposto</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Data / Prazo</TableHead>
                    <TableHead>Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {terminations.map((term) => {
                    const contract = contracts.find(c => c.id === term.partner_contract_id);
                    const approvedAt = term.approved_at || (term.status !== 'PENDING' ? term.processed_at : null);
                    let dueDateStr: string | null = null;
                    if (approvedAt && term.status === 'APPROVED') {
                      const due = new Date(approvedAt);
                      due.setDate(due.getDate() + Number(terminationSlaDays || 7));
                      dueDateStr = due.toLocaleDateString('pt-BR');
                    }
                    return (
                      <TableRow key={term.id}>
                        <TableCell className="font-medium">{contract?.user_name || 'N/A'}</TableCell>
                        <TableCell>
                          {term.liquidation_type === 'CREDITS' && 'Créditos'}
                          {term.liquidation_type === 'BIDS' && `${term.bids_amount} Lances`}
                          {term.liquidation_type === 'PARTIAL_REFUND' && 'Reembolso PIX'}
                        </TableCell>
                        <TableCell>{formatPrice(term.final_value ?? term.proposed_value)}</TableCell>
                        <TableCell>
                          <Badge variant={term.status === 'PENDING' ? 'secondary' : term.status === 'COMPLETED' ? 'default' : term.status === 'APPROVED' ? 'outline' : 'destructive'}>
                            {term.status}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-sm">
                          <div>Solicitado: {formatDate(term.created_at)}</div>
                          {dueDateStr && (
                            <div className="text-xs text-amber-600 font-medium">Pagar até: {dueDateStr}</div>
                          )}
                          {term.status === 'COMPLETED' && term.paid_at && (
                            <div className="text-xs text-emerald-600">Pago em: {formatDate(term.paid_at)}</div>
                          )}
                          {term.payout_reference && (
                            <div className="text-[11px] text-muted-foreground font-mono">ref: {term.payout_reference}</div>
                          )}
                        </TableCell>
                        <TableCell>
                          {term.status === 'PENDING' && contract?.status !== 'CLOSED' && (
                            <div className="flex flex-wrap gap-2">
                              <Button size="sm" onClick={() => processTermination(term.id, 'approve')} disabled={processing}>
                                <CheckCircle className="h-4 w-4" />
                              </Button>
                              <Button size="sm" variant="outline" onClick={() => processTermination(term.id, 'reject')} disabled={processing}>
                                <XCircle className="h-4 w-4" />
                              </Button>
                            </div>
                          )}
                          {term.status === 'PENDING' && contract?.status === 'CLOSED' && (
                            <span className="text-muted-foreground text-sm">Contrato já encerrado</span>
                          )}
                          {term.status === 'APPROVED' && term.liquidation_type === 'PARTIAL_REFUND' && (
                            <Button
                              size="sm"
                              onClick={() => { setPayTermDialog(term); setPayTermReference(''); }}
                              disabled={processing}
                            >
                              <DollarSign className="h-4 w-4 mr-1" />
                              Marcar como pago
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
              {terminations.length === 0 && (
                <div className="text-center py-8 text-muted-foreground">Nenhuma solicitação de encerramento</div>
              )}
            </CardContent>
          </Card>

          {/* Diálogo: Marcar estorno como pago */}
          <Dialog open={!!payTermDialog} onOpenChange={(open) => { if (!open) setPayTermDialog(null); }}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Marcar estorno como pago</DialogTitle>
                <DialogDescription>
                  Confirme o pagamento PIX do estorno. O parceiro verá o status como "Estorno concluído".
                </DialogDescription>
              </DialogHeader>
              {payTermDialog && (
                <div className="space-y-3 text-sm">
                  <div className="flex justify-between border-b pb-2">
                    <span className="text-muted-foreground">Valor a pagar:</span>
                    <span className="font-bold">{formatPrice(payTermDialog.final_value ?? payTermDialog.proposed_value)}</span>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="pay-ref">Referência da transação PIX (opcional)</Label>
                    <Input
                      id="pay-ref"
                      placeholder="Ex.: E12345678..."
                      value={payTermReference}
                      onChange={(e) => setPayTermReference(e.target.value)}
                    />
                    <p className="text-xs text-muted-foreground">
                      Identificador do PIX para o parceiro consultar no extrato.
                    </p>
                  </div>
                </div>
              )}
              <DialogFooter>
                <Button variant="outline" onClick={() => setPayTermDialog(null)} disabled={processing}>
                  Cancelar
                </Button>
                <Button
                  onClick={async () => {
                    if (!payTermDialog) return;
                    await markTerminationPaid(payTermDialog.id, payTermReference.trim() || undefined);
                    setPayTermDialog(null);
                    setPayTermReference('');
                  }}
                  disabled={processing}
                >
                  Confirmar pagamento
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </TabsContent>

        {/* Relatórios Tab */}
        <TabsContent value="reports" className="space-y-4">
          <PartnerAnalyticsCharts
            snapshots={snapshots}
            payouts={payouts}
            contracts={contracts}
            plans={plans}
          />
        </TabsContent>

        {/* Processar Mês Tab */}
        <TabsContent value="process" className="space-y-6">
          {/* Daily Revenue Configuration */}
          <DailyRevenueConfigManager />
          
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle as="h2" className="flex items-center gap-2">
                  <Play className="h-5 w-5" />
                  Processar Repasses do Mês
                </CardTitle>
                <CardDescription>
                  Calcule e distribua os repasses para todos os parceiros ativos
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Modo de Cálculo */}
                <div className="space-y-3">
                  <Label className="text-base font-medium">Modo de Cálculo</Label>
                  <RadioGroup 
                    value={calculationMode} 
                    onValueChange={(v) => setCalculationMode(v as 'automatic' | 'manual' | 'daily')}
                    className="space-y-2"
                  >
                    <div className="flex items-center space-x-2 p-3 rounded-lg border border-green-500/30 bg-green-500/5 hover:bg-green-500/10 transition-colors">
                      <RadioGroupItem value="daily" id="daily" />
                      <Label htmlFor="daily" className="flex-1 cursor-pointer">
                        <span className="font-medium text-green-700">Usar Faturamento Diário Configurado</span>
                        <p className="text-xs text-muted-foreground">Usa as porcentagens já configuradas na tabela acima</p>
                      </Label>
                      <CheckCircle className="h-4 w-4 text-green-600" />
                    </div>
                    <div className="flex items-center space-x-2 p-3 rounded-lg border hover:bg-muted/50 transition-colors">
                      <RadioGroupItem value="automatic" id="automatic" />
                      <Label htmlFor="automatic" className="flex-1 cursor-pointer">
                        <span className="font-medium">Automático</span>
                        <p className="text-xs text-muted-foreground">Baseado no faturamento real da semana</p>
                      </Label>
                    </div>
                    <div className="flex items-center space-x-2 p-3 rounded-lg border hover:bg-muted/50 transition-colors">
                      <RadioGroupItem value="manual" id="manual" />
                      <Label htmlFor="manual" className="flex-1 cursor-pointer">
                        <span className="font-medium">Manual por Porcentagem</span>
                        <p className="text-xs text-muted-foreground">Definir % sobre aporte ou limite semanal</p>
                      </Label>
                    </div>
                  </RadioGroup>
                </div>

                {/* Configurações do Modo */}
                {calculationMode === 'daily' && (
                  <div className="space-y-4">
                    <div className="p-4 bg-green-500/10 border border-green-500/30 rounded-lg space-y-3">
                      <div className="flex items-center gap-2 text-green-700">
                        <CheckCircle className="h-5 w-5" />
                        <span className="font-medium">Modo Faturamento Diário</span>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        O repasse será calculado usando as porcentagens diárias configuradas na tabela "Configurar Faturamento Diário" acima. 
                        Isso garante consistência entre a projeção que o parceiro vê e o pagamento real.
                      </p>
                      <div className="text-xs text-green-600 bg-green-500/10 p-2 rounded">
                        <strong>✓ Projeção = Pagamento Real</strong>
                      </div>
                    </div>
                    
                    {/* Preview em tempo real */}
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Eye className="h-4 w-4" />
                      <span>Preview em tempo real baseado nas configurações da semana selecionada:</span>
                    </div>
                    <DailyPayoutPreview selectedWeek={selectedWeek} />
                  </div>
                )}
                
                {calculationMode === 'automatic' && (
                  <div className="space-y-2 p-4 bg-muted/30 rounded-lg border">
                    <Label>% do Faturamento para Fundo</Label>
                    <div className="flex gap-2">
                      <Input 
                        type="number"
                        value={fundPercentage}
                        onChange={(e) => setFundPercentage(Number(e.target.value))}
                        min={0}
                        max={100}
                      />
                      <Button variant="outline" onClick={handleSaveFundPercentage}>
                        Salvar
                      </Button>
                    </div>
                  </div>
                )}
                
                {calculationMode === 'manual' && (
                  <div className="space-y-4 p-4 bg-primary/5 rounded-lg border border-primary/20">
                    <div className="space-y-3">
                      <Label className="font-medium">Base de Cálculo</Label>
                      <RadioGroup 
                        value={manualBase} 
                        onValueChange={(v) => setManualBase(v as 'aporte' | 'weekly_cap')}
                        className="grid grid-cols-2 gap-2"
                      >
                        <div className="flex items-center space-x-2 p-3 rounded-lg border bg-background hover:bg-muted/50 transition-colors">
                          <RadioGroupItem value="aporte" id="base-aporte" />
                          <Label htmlFor="base-aporte" className="cursor-pointer">
                            <span className="font-medium text-sm">Aporte</span>
                            <p className="text-xs text-muted-foreground">Valor investido</p>
                          </Label>
                        </div>
                        <div className="flex items-center space-x-2 p-3 rounded-lg border bg-background hover:bg-muted/50 transition-colors">
                          <RadioGroupItem value="weekly_cap" id="base-cap" />
                          <Label htmlFor="base-cap" className="cursor-pointer">
                            <span className="font-medium text-sm">Limite Semanal</span>
                            <p className="text-xs text-muted-foreground">Weekly cap</p>
                          </Label>
                        </div>
                      </RadioGroup>
                    </div>

                    <div className="space-y-2">
                      <Label>Porcentagem (%)</Label>
                      <Input 
                        type="number"
                        value={manualPercentage}
                        onChange={(e) => setManualPercentage(Number(e.target.value))}
                        min={0}
                        max={100}
                        step={0.1}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label>Descrição (opcional)</Label>
                      <Input 
                        value={manualDescription}
                        onChange={(e) => setManualDescription(e.target.value)}
                        placeholder="Ex: Repasse promocional Janeiro"
                      />
                    </div>
                  </div>
                )}

                {/* Semana de Referência */}
                <div className="space-y-2">
                  <Label>Semana de Referência</Label>
                  <Select value={selectedWeek} onValueChange={setSelectedWeek}>
                    <SelectTrigger aria-label="Selecione a semana">
                      <SelectValue placeholder="Selecione a semana" />
                    </SelectTrigger>
                    <SelectContent>
                      {weeksGroupedByMonth.map((monthGroup) => (
                        <SelectGroup key={monthGroup.monthKey}>
                          <SelectLabel className="text-xs font-semibold text-muted-foreground uppercase tracking-wide px-2 py-1.5">
                            {monthGroup.monthLabel}
                          </SelectLabel>
                          {monthGroup.weeks.map((week) => (
                            <SelectItem 
                              key={week.value} 
                              value={week.value}
                              className={week.isCurrentWeek ? "bg-primary/10 text-primary font-medium" : ""}
                            >
                              <span className="flex items-center gap-2">
                                {week.label}
                                {week.isCurrentWeek && (
                                  <Badge variant="secondary" className="text-xs px-1.5 py-0 h-5 bg-primary text-primary-foreground">
                                    Atual
                                  </Badge>
                                )}
                              </span>
                            </SelectItem>
                          ))}
                        </SelectGroup>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Resumo Básico */}
                <div className="p-4 bg-muted/50 rounded-lg space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Contratos ativos:</span>
                    <span className="font-medium">{stats.activeContracts}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>Total em aportes:</span>
                    <span className="font-medium">{formatPrice(stats.totalAportes)}</span>
                  </div>
                </div>

                {/* Simulador por Plano - Visão Didática */}
                {calculationMode === 'manual' && planSimulation.planStats.length > 0 && (
                  <div className="space-y-3">
                    <div className="flex items-center gap-2">
                      <BarChart3 className="h-4 w-4 text-primary" />
                      <Label className="font-medium">Simulação por Plano</Label>
                    </div>
                    
                    {planSimulation.hasAnyCapped && (
                      <div className="flex items-center gap-2 p-2 bg-yellow-500/10 border border-yellow-500/20 rounded-lg text-sm text-yellow-700">
                        <AlertTriangle className="h-4 w-4 shrink-0" />
                        <span>Alguns planos serão limitados pelo cap semanal</span>
                      </div>
                    )}

                    <div className="overflow-x-auto rounded-lg border">
                      <Table>
                        <TableHeader>
                          <TableRow className="bg-muted/50">
                            <TableHead className="font-semibold">Plano</TableHead>
                            <TableHead className="text-right hidden sm:table-cell">Aporte</TableHead>
                            <TableHead className="text-right hidden sm:table-cell">Limite</TableHead>
                            <TableHead className="text-right">{manualPercentage}%</TableHead>
                            <TableHead className="text-center">Qtd</TableHead>
                            <TableHead className="text-right">Total</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {planSimulation.planStats.map((plan) => (
                            <TableRow key={plan.id} className={plan.contractCount === 0 ? 'opacity-50' : ''}>
                              <TableCell>
                                <div className="font-medium">{plan.displayName}</div>
                              </TableCell>
                              <TableCell className="text-right hidden sm:table-cell text-muted-foreground">
                                {formatPrice(plan.aporteValue)}
                              </TableCell>
                              <TableCell className="text-right hidden sm:table-cell text-muted-foreground">
                                {formatPrice(plan.weeklyCap)}
                              </TableCell>
                              <TableCell className="text-right">
                                {plan.isCapped ? (
                                  <div className="flex flex-col items-end gap-0.5">
                                    <span className="line-through text-muted-foreground text-xs">
                                      {formatPrice(plan.rawCalculated)}
                                    </span>
                                    <div className="flex items-center gap-1">
                                      <span className="text-yellow-600 font-medium">
                                        {formatPrice(plan.finalValuePerContract)}
                                      </span>
                                      <Badge variant="outline" className="text-[10px] px-1 py-0 bg-yellow-500/10 text-yellow-600 border-yellow-500/30">
                                        CAP
                                      </Badge>
                                    </div>
                                  </div>
                                ) : (
                                  <span className="font-medium text-green-600">
                                    {formatPrice(plan.finalValuePerContract)}
                                  </span>
                                )}
                              </TableCell>
                              <TableCell className="text-center">
                                <Badge variant={plan.contractCount > 0 ? "default" : "outline"} className="min-w-[2rem]">
                                  {plan.contractCount}
                                </Badge>
                              </TableCell>
                              <TableCell className="text-right font-semibold">
                                {plan.contractCount > 0 ? (
                                  <span className="text-green-600">{formatPrice(plan.totalForPlan)}</span>
                                ) : (
                                  <span className="text-muted-foreground">-</span>
                                )}
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>

                    {/* Total Geral */}
                    <div className="flex justify-between items-center p-3 bg-primary/5 border border-primary/20 rounded-lg">
                      <div>
                        <span className="font-semibold">Total a distribuir</span>
                        <p className="text-xs text-muted-foreground">
                          {planSimulation.totalContracts} contrato{planSimulation.totalContracts !== 1 ? 's' : ''} elegível{planSimulation.totalContracts !== 1 ? 'is' : ''}
                        </p>
                      </div>
                      <span className="text-xl font-bold text-primary">{formatPrice(planSimulation.grandTotal)}</span>
                    </div>
                  </div>
                )}

                <Button 
                  className="w-full" 
                  onClick={handleProcessPayouts}
                  disabled={processing || stats.activeContracts === 0}
                >
                  {processing ? (
                    <>
                      <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                      Processando...
                    </>
                  ) : (
                    <>
                      <Play className="h-4 w-4 mr-2" />
                      Processar Repasses
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>

            {/* Preview com Elegibilidade */}
            {manualPreview.length > 0 ? (
              <Card>
                <CardHeader>
                  <CardTitle as="h2" className="flex items-center gap-2">
                    <Calculator className="h-5 w-5" />
                    Preview da Distribuição
                  </CardTitle>
                  <CardDescription>
                    {calculationMode === 'manual' && ` ${manualPercentage}% sobre ${manualBase === 'aporte' ? 'o aporte' : 'o limite semanal'}`}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4 max-h-[500px] overflow-y-auto">
                    {/* Contratos elegíveis */}
                    {eligibleContracts.length > 0 && (
                      <div className="space-y-2">
                        <p className="text-sm font-medium text-green-600 flex items-center gap-1">
                          <CheckCircle className="h-4 w-4" />
                          Elegíveis ({eligibleContracts.length})
                        </p>
                        {eligibleContracts.map((preview) => (
                          <div key={preview.id} className="flex items-center justify-between p-3 bg-green-500/5 border border-green-500/20 rounded-lg">
                            <div>
                              <p className="font-medium text-sm">{preview.user_name}</p>
                              <p className="text-xs text-muted-foreground">
                                {preview.plan_name} • {preview.eligibilityReason}
                              </p>
                            </div>
                            <div className="text-right">
                              {calculationMode === 'manual' ? (
                                <>
                                  <p className="font-medium text-green-600">{formatPrice(preview.calculatedAmount)}</p>
                                  {preview.calculatedAmount < preview.baseValue * (manualPercentage / 100) && (
                                    <p className="text-xs text-yellow-600">Limite aplicado</p>
                                  )}
                                </>
                              ) : (
                                <p className="text-xs text-muted-foreground">Proporcional ao aporte</p>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Contratos com Pro Rata */}
                    {proRataContracts.length > 0 && (
                      <div className="space-y-2">
                        <p className="text-sm font-medium text-blue-600 flex items-center gap-1">
                          <Calendar className="h-4 w-4" />
                          Pro Rata - Proporcional ({proRataContracts.length})
                        </p>
                        {proRataContracts.map((preview) => (
                          <div key={preview.id} className="flex items-center justify-between p-3 bg-blue-500/5 border border-blue-500/20 rounded-lg">
                            <div>
                              <p className="font-medium text-sm">{preview.user_name}</p>
                              <p className="text-xs text-muted-foreground">
                                {preview.plan_name} • {preview.eligibilityReason}
                              </p>
                            </div>
                            <div className="text-right">
                              {calculationMode === 'manual' && (
                                <p className="font-medium text-blue-600">{formatPrice(preview.calculatedAmount)}</p>
                              )}
                              <p className="text-xs text-blue-600">{preview.eligibleDays}/7 dias</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                  
                  {calculationMode === 'manual' && eligibleContracts.length > 0 && (
                    <div className="mt-4 pt-4 border-t flex justify-between items-center">
                      <span className="font-medium">Total a distribuir:</span>
                      <span className="text-xl font-bold text-green-600">{formatPrice(totalManualDistribution)}</span>
                    </div>
                  )}

                    {eligibleContracts.length === 0 && (
                      <div className="text-center py-4 text-yellow-600">
                        <Clock className="h-8 w-8 mx-auto mb-2 opacity-50" />
                        <p className="text-sm">Nenhum contrato elegível para esta semana</p>
                        <p className="text-xs text-muted-foreground">Todos os contratos foram cadastrados após o início da semana</p>
                      </div>
                    )}
                </CardContent>
              </Card>
            ) : (
              <Card>
                <CardHeader>
                  <CardTitle as="h2" className="flex items-center gap-2">
                    <Calendar className="h-5 w-5" />
                    Histórico de Semanas
                  </CardTitle>
                  <CardDescription>
                    Snapshots semanais dos repasses
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {snapshots.length > 0 ? (
                    <div className="space-y-3">
                      {snapshots.slice(0, 6).map((snapshot) => (
                        <div key={snapshot.id} className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                          <div>
                            <p className="font-medium">{formatPeriod(snapshot.period_start, snapshot.period_end)}</p>
                            {snapshot.is_manual ? (
                              <p className="text-xs text-orange-600">
                                {snapshot.manual_percentage}% sobre {snapshot.manual_base === 'aporte' ? 'aporte' : 'limite mensal'}
                                {snapshot.manual_description && ` • ${snapshot.manual_description}`}
                              </p>
                            ) : (
                              <p className="text-xs text-muted-foreground">
                                Faturamento: {formatPrice(snapshot.gross_revenue)}
                              </p>
                            )}
                          </div>
                          <div className="text-right">
                            <p className="font-medium text-green-600">{formatPrice(snapshot.partner_fund_value)}</p>
                            {snapshot.is_manual ? (
                              <Badge variant="outline" className="text-xs bg-orange-500/10 text-orange-600 border-orange-500/20">
                                Manual
                              </Badge>
                            ) : (
                              <p className="text-xs text-muted-foreground">{snapshot.partner_fund_percentage}% do fat.</p>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-8 text-muted-foreground">
                      <Clock className="h-12 w-12 mx-auto mb-4 opacity-50" />
                      <p>Nenhum snapshot ainda</p>
                      <p className="text-sm">Processe a primeira semana para gerar dados</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}
          </div>
        </TabsContent>
      </Tabs>

      {/* Manual Credit Dialog */}
      <Dialog open={isCreditDialogOpen} onOpenChange={setIsCreditDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Coins className="h-5 w-5 text-green-600" />
              Adicionar Crédito Manual
            </DialogTitle>
            <DialogDescription>
              {selectedContractForCredit?.user_name} ({selectedContractForCredit?.user_email})
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            {/* Current contract info */}
            <div className="p-3 bg-muted/50 rounded-lg space-y-1">
              <p className="text-sm">
                <span className="text-muted-foreground">Plano:</span>{' '}
                <strong>{selectedContractForCredit?.plan_name}</strong> ({formatPrice(selectedContractForCredit?.aporte_value || 0)})
              </p>
              <p className="text-sm">
                <span className="text-muted-foreground">Saldo atual:</span>{' '}
                <strong className="text-green-600">{formatPrice(selectedContractForCredit?.total_received || 0)}</strong>
                <span className="text-muted-foreground"> / {formatPrice(selectedContractForCredit?.total_cap || 0)}</span>
              </p>
            </div>

            {/* Credit Amount */}
            <div className="space-y-2">
              <Label htmlFor="credit-amount">Valor do Crédito (R$)</Label>
              <Input
                id="credit-amount"
                type="number"
                min="0.01"
                step="0.01"
                value={creditAmount}
                onChange={(e) => setCreditAmount(e.target.value)}
                placeholder="Ex: 100.00"
              />
            </div>

            {/* Credit Type */}
            <div className="space-y-2">
              <Label>Tipo de Crédito</Label>
              <RadioGroup 
                value={creditType} 
                onValueChange={(value) => setCreditType(value as typeof creditType)}
                className="grid grid-cols-2 gap-2"
              >
                <div className="flex items-center space-x-2 p-2 border rounded hover:bg-accent">
                  <RadioGroupItem value="bonus" id="credit-bonus" />
                  <Label htmlFor="credit-bonus" className="cursor-pointer text-sm">Bônus Especial</Label>
                </div>
                <div className="flex items-center space-x-2 p-2 border rounded hover:bg-accent">
                  <RadioGroupItem value="correction" id="credit-correction" />
                  <Label htmlFor="credit-correction" className="cursor-pointer text-sm">Correção/Ajuste</Label>
                </div>
                <div className="flex items-center space-x-2 p-2 border rounded hover:bg-accent">
                  <RadioGroupItem value="compensation" id="credit-compensation" />
                  <Label htmlFor="credit-compensation" className="cursor-pointer text-sm">Compensação</Label>
                </div>
                <div className="flex items-center space-x-2 p-2 border rounded hover:bg-accent">
                  <RadioGroupItem value="other" id="credit-other" />
                  <Label htmlFor="credit-other" className="cursor-pointer text-sm">Outro</Label>
                </div>
              </RadioGroup>
            </div>

            {/* Consumes Cap Option */}
            <div className="flex items-center justify-between p-3 border rounded-lg bg-muted/30">
              <div className="space-y-1">
                <Label htmlFor="consumes-cap" className="text-sm font-medium">
                  Consome do teto do parceiro?
                </Label>
                <p className="text-xs text-muted-foreground">
                  Se desativado, o valor será um bônus extra que não afeta a progressão do contrato.
                </p>
              </div>
              <Switch
                id="consumes-cap"
                checked={creditConsumesCap}
                onCheckedChange={setCreditConsumesCap}
              />
            </div>

            {/* Description */}
            <div className="space-y-2">
              <Label htmlFor="credit-description">Descrição/Motivo *</Label>
              <Textarea
                id="credit-description"
                value={creditDescription}
                onChange={(e) => setCreditDescription(e.target.value)}
                placeholder="Ex: Bônus por atingir meta de indicações"
                rows={3}
              />
            </div>

            {/* Dynamic Warning */}
            <div className={`p-3 border rounded-lg ${creditConsumesCap ? 'bg-amber-50 border-amber-200' : 'bg-green-50 border-green-200'}`}>
              <p className={`text-xs ${creditConsumesCap ? 'text-amber-700' : 'text-green-700'}`}>
                {creditConsumesCap ? (
                  <>⚠️ Este valor será adicionado ao saldo disponível e <strong>consumirá do teto</strong> do parceiro, avançando a progressão do contrato.</>
                ) : (
                  <>✅ Este valor será um <strong>bônus extra</strong> disponível para saque, sem afetar a progressão do contrato.</>
                )}
              </p>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsCreditDialogOpen(false)}>
              Cancelar
            </Button>
            <Button 
              onClick={async () => {
                const amount = parseFloat(creditAmount);
                if (!amount || amount <= 0 || !creditDescription.trim()) {
                  return;
                }
                await addManualCredit(
                  selectedContractForCredit.id, 
                  amount, 
                  creditDescription, 
                  creditType,
                  creditConsumesCap
                );
                setIsCreditDialogOpen(false);
              }}
              disabled={processing || !creditAmount || parseFloat(creditAmount) <= 0 || !creditDescription.trim()}
              className="bg-green-600 hover:bg-green-700"
            >
              {processing ? 'Adicionando...' : 'Adicionar Crédito'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {/* Partner Detail Modal */}
      {selectedPartnerForDetail && (
        <PartnerDetailModal
          contract={selectedPartnerForDetail}
          open={!!selectedPartnerForDetail}
          onClose={() => setSelectedPartnerForDetail(null)}
        />
      )}

      {/* Upgrade Cotas Dialog */}
      <Dialog open={isUpgradeCotasOpen} onOpenChange={setIsUpgradeCotasOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Upgrade de Cotas</DialogTitle>
            <DialogDescription>
              Alterar a quantidade de cotas do contrato
            </DialogDescription>
          </DialogHeader>
          {selectedContractForUpgrade && (() => {
            const plan = plans.find(p => p.name === selectedContractForUpgrade.plan_name);
            const maxCotas = (plan as any)?.max_cotas || 1;
            const currentCotas = (selectedContractForUpgrade as any).cotas || 1;
            const unitAporte = plan?.aporte_value || 0;
            const unitWeeklyCap = plan?.weekly_cap || 0;
            const unitTotalCap = plan?.total_cap || 0;
            const newAporte = unitAporte * newCotasValue;
            const newWeeklyCap = unitWeeklyCap * newCotasValue;
            const newTotalCap = unitTotalCap * newCotasValue;

            return (
              <div className="space-y-4 py-4">
                <div className="p-3 rounded-lg bg-muted/50">
                  <p className="font-medium">{selectedContractForUpgrade.user_name}</p>
                  <p className="text-sm text-muted-foreground">{selectedContractForUpgrade.plan_name} — {currentCotas} cota(s) atual(is)</p>
                </div>

                <div className="space-y-2">
                  <Label>Novas cotas</Label>
                  <Select value={String(newCotasValue)} onValueChange={(v) => setNewCotasValue(Number(v))}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {Array.from({ length: maxCotas - currentCotas }, (_, i) => currentCotas + 1 + i).map(v => (
                        <SelectItem key={v} value={String(v)}>{v} cota(s)</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="p-3 rounded-lg border space-y-1">
                  <p className="text-sm font-medium mb-2">Novos valores:</p>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Aporte total</span>
                    <span className="font-medium">{formatPrice(newAporte)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Teto semanal</span>
                    <span className="font-medium">{formatPrice(newWeeklyCap)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Teto total</span>
                    <span className="font-medium">{formatPrice(newTotalCap)}</span>
                  </div>
                  <div className="flex justify-between text-sm pt-1 border-t mt-1">
                    <span className="text-muted-foreground">Total recebido (preservado)</span>
                    <span className="font-medium">{formatPrice(selectedContractForUpgrade.total_received)}</span>
                  </div>
                </div>
              </div>
            );
          })()}
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsUpgradeCotasOpen(false)}>Cancelar</Button>
            <Button
              onClick={async () => {
                await upgradeContractCotas(selectedContractForUpgrade.id, newCotasValue);
                setIsUpgradeCotasOpen(false);
              }}
              disabled={processing}
            >
              {processing ? 'Atualizando...' : 'Confirmar Upgrade'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {/* Financial Status Dialog */}
      <Dialog open={financialStatusDialogOpen} onOpenChange={setFinancialStatusDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Status Financeiro</DialogTitle>
            <DialogDescription>
              Parceiro: {selectedContractForFinancial?.user_name} — {selectedContractForFinancial?.plan_name}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Status Financeiro</Label>
              <Select value={newFinancialStatus} onValueChange={setNewFinancialStatus}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="paid">✅ Pago</SelectItem>
                  <SelectItem value="pending_payment">⏳ Pagamento Pendente</SelectItem>
                  <SelectItem value="overdue">🚫 Inadimplente</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Observação (opcional)</Label>
              <Textarea
                value={financialStatusNote}
                onChange={(e) => setFinancialStatusNote(e.target.value)}
                placeholder="Ex: Ativado manualmente, aguardando PIX"
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setFinancialStatusDialogOpen(false)}>
              Cancelar
            </Button>
            <Button
              onClick={async () => {
                if (selectedContractForFinancial) {
                  await updateFinancialStatus(selectedContractForFinancial.id, newFinancialStatus, financialStatusNote);
                  setFinancialStatusDialogOpen(false);
                }
              }}
              disabled={processing}
            >
              {processing ? 'Salvando...' : 'Salvar'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Upgrade Plan Dialog */}
      <Dialog open={isUpgradePlanOpen} onOpenChange={setIsUpgradePlanOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Upgrade de Plano</DialogTitle>
            <DialogDescription>
              Trocar o plano do contrato para um plano superior (sem cobrança PIX)
            </DialogDescription>
          </DialogHeader>
          {selectedContractForPlanUpgrade && (() => {
            const superiorPlans = plans.filter(p => p.is_active && p.aporte_value > selectedContractForPlanUpgrade.aporte_value);
            const selectedPlan = plans.find(p => p.id === selectedNewPlanId);

            return (
              <div className="space-y-4 py-4">
                <div className="p-3 rounded-lg bg-muted/50">
                  <p className="font-medium">{selectedContractForPlanUpgrade.user_name}</p>
                  <p className="text-sm text-muted-foreground">
                    Plano atual: {selectedContractForPlanUpgrade.plan_name} — Aporte: {formatPrice(selectedContractForPlanUpgrade.aporte_value)}
                  </p>
                  {(selectedContractForPlanUpgrade as any).cotas > 1 && (
                    <p className="text-xs text-yellow-600 mt-1">⚠️ Cotas serão resetadas para 1 no novo plano</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label>Novo Plano</Label>
                  <Select value={selectedNewPlanId} onValueChange={setSelectedNewPlanId}>
                    <SelectTrigger aria-label="Selecione o novo plano...">
                      <SelectValue placeholder="Selecione o novo plano..." />
                    </SelectTrigger>
                    <SelectContent>
                      {superiorPlans.map(plan => (
                        <SelectItem key={plan.id} value={plan.id}>
                          {plan.display_name} — {formatPrice(plan.aporte_value)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {selectedPlan && (
                  <div className="p-3 rounded-lg border space-y-1">
                    <p className="text-sm font-medium mb-2">Novos valores:</p>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Aporte</span>
                      <span className="font-medium">{formatPrice(selectedPlan.aporte_value)}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Teto semanal</span>
                      <span className="font-medium">{formatPrice(selectedPlan.weekly_cap)}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Teto total</span>
                      <span className="font-medium">{formatPrice(selectedPlan.total_cap)}</span>
                    </div>
                    <div className="flex justify-between text-sm pt-1 border-t mt-1">
                      <span className="text-muted-foreground">Total recebido (preservado)</span>
                      <span className="font-medium">{formatPrice(selectedContractForPlanUpgrade.total_received)}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Cotas</span>
                      <span className="font-medium">1</span>
                    </div>
                  </div>
                )}
              </div>
            );
          })()}
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsUpgradePlanOpen(false)}>Cancelar</Button>
            <Button
              onClick={async () => {
                if (selectedContractForPlanUpgrade && selectedNewPlanId) {
                  await upgradeContractPlan(selectedContractForPlanUpgrade.id, selectedNewPlanId);
                  setIsUpgradePlanOpen(false);
                }
              }}
              disabled={processing || !selectedNewPlanId}
            >
              {processing ? 'Atualizando...' : 'Confirmar Upgrade de Plano'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminPartnerManagement;

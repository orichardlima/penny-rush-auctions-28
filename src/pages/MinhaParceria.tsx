import React, { useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { usePartnerContract } from '@/hooks/usePartnerContract';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { SEOHead } from '@/components/SEOHead';
import { Button } from '@/components/ui/button';
import { FileText } from 'lucide-react';
import PartnerDashboard from '@/components/Partner/PartnerDashboard';
import { getPartnerReferralCode } from '@/hooks/usePartnerReferralTracking';


const MinhaParceria = () => {
  const { user, profile, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { contract, loading: contractLoading } = usePartnerContract();
  
  const preselectedPlanId = searchParams.get('plan');

  useEffect(() => {
    // Redirecionar para login se não autenticado
    if (!authLoading && !user) {
      // Preservar código de referral no redirect
      const refCode = searchParams.get('ref') || getPartnerReferralCode();
      const refParam = refCode ? `&ref=${refCode}` : '';
      // Preserva a query original (ex.: ?tab=expansion&secao=historico) no retorno pós-login
      const returnTo = encodeURIComponent(`/minha-parceria${window.location.search || ''}`);
      const redirectUrl = preselectedPlanId 
        ? `/auth?redirect=${returnTo}&plan=${preselectedPlanId}${refParam}`
        : `/auth?redirect=${returnTo}${refParam}`;
      console.log('[MinhaParceria] Redirecionando para auth com ref:', refCode || 'NENHUM');
      navigate(redirectUrl);
    }
  }, [user, authLoading, navigate, preselectedPlanId, searchParams]);

  // NÃO redirecionar mais para /parceiro se não tem contrato
  // O PartnerDashboard vai exibir os planos disponíveis

  // Loading state
  if (authLoading || contractLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background to-muted/50">
        <Header userBids={profile?.bids_balance || 0} onBuyBids={() => {}} />
        <div className="flex items-center justify-center py-32">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
            <p className="text-muted-foreground">Carregando sua parceria...</p>
          </div>
        </div>
      </div>
    );
  }

  // Not authenticated
  if (!user) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background to-muted/50 flex flex-col">
      <SEOHead 
        title="Minha Parceria" 
        description="Acompanhe seus aportes, repasses semanais e gerencie sua parceria no Show de Lances."
      />
      <Header userBids={profile?.bids_balance || 0} onBuyBids={() => {}} />
      
      <main className="container mx-auto px-4 py-8 flex-1">
        <div className="flex justify-end mb-4">
          <Button asChild variant="outline" size="sm">
            <Link to="/meus-contratos">
              <FileText className="h-4 w-4 mr-2" />
              Meus Contratos
            </Link>
          </Button>
        </div>
        <PartnerDashboard preselectedPlanId={preselectedPlanId} />
      </main>

      
      <Footer />
    </div>
  );
};

export default MinhaParceria;

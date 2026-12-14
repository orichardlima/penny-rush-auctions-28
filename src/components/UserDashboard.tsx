import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { usePurchaseProcessor } from '@/hooks/usePurchaseProcessor';
import { useIsMobile } from '@/hooks/use-mobile';
import { Link } from 'react-router-dom';
import { MyBidLotsCard } from '@/components/MyBidLotsCard';

import { 
  User, 
  CreditCard, 
  History, 
  Trophy, 
  Zap, 
  TrendingUp,
  ShoppingCart,
  LogOut,
  PieChart,
  Target,
  Package,
  Bell,
  BarChart3,
  Users,
  ExternalLink,
  Sparkles,
  Briefcase,
  ArrowRight
} from 'lucide-react';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { BidPackages } from '@/components/BidPackages';
import { FinancialDashboard } from '@/components/FinancialDashboard';
import { AuctionHistory } from '@/components/AuctionHistory';
import { SignupBonusWelcome } from '@/components/SignupBonusWelcome';
import { UserOrders } from '@/components/UserOrders';
import { PersonalAnalytics } from '@/components/PersonalAnalytics';
import { NotificationSettings } from '@/components/NotificationSettings';
import { FuryVaultUserSection } from '@/components/FuryVaultUserSection';
import { FuryVaultStats } from '@/components/FuryVaultStats';
import { UserProfileEditor } from '@/components/User/UserProfileEditor';


interface Bid {
  id: string;
  auction_id: string;
  bid_amount: number;
  cost_paid: number;
  created_at: string;
  auctions: {
    title: string;
    status: string;
  };
}

interface Purchase {
  id: string;
  bids_purchased: number;
  amount_paid: number;
  payment_status: string;
  created_at: string;
  bid_packages: {
    name: string;
  };
}

const UserDashboard = () => {
  const { profile, signOut } = useAuth();
  const { toast } = useToast();
  const { processPurchase, processing } = usePurchaseProcessor();
  const isMobile = useIsMobile();
  const [bids, setBids] = useState<Bid[]>([]);
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAffiliate, setIsAffiliate] = useState<boolean | null>(null);
  const [hasPartnerContract, setHasPartnerContract] = useState<boolean | null>(null);
  const [hasTermination, setHasTermination] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState('overview');
  const [winsCount, setWinsCount] = useState(0);


  useEffect(() => {
    if (profile?.user_id) {
      fetchUserData();
    }
  }, [profile?.user_id]);

  const fetchUserData = async () => {
    if (!profile?.user_id) return;
    
    try {
      // Fetch user bids - ONLY for the current user
      const { data: bidsData } = await supabase
        .from('bids')
        .select(`
          *,
          auctions (
            title,
            status
          )
        `)
        .eq('user_id', profile.user_id)
        .order('created_at', { ascending: false })
        .limit(10);

      // Fetch user purchases - ONLY for the current user
      const { data: purchasesData } = await supabase
        .from('bid_purchases')
        .select(`
          *,
          bid_packages (
            name
          )
        `)
        .eq('user_id', profile.user_id)
        .order('created_at', { ascending: false })
        .limit(10);

      // Verificar se o usuário já é afiliado
      const { data: affiliateData } = await supabase
        .from('affiliates')
        .select('id, status')
        .eq('user_id', profile.user_id)
        .maybeSingle();

      // Verificar se o usuário tem contrato de parceiro ativo
      const { data: partnerData } = await supabase
        .from('partner_contracts')
        .select('id, status')
        .eq('user_id', profile.user_id)
        .in('status', ['ACTIVE', 'PENDING'])
        .maybeSingle();

      // Verificar se tem pedido de encerramento (qualquer status não-cancelado)
      const { data: termData } = await supabase
        .from('partner_early_terminations')
        .select('id')
        .in('status', ['PENDING', 'APPROVED', 'COMPLETED'])
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      // Buscar contagem de vitórias reais via tabela orders
      const { count: ordersCount } = await supabase
        .from('orders')
        .select('id', { count: 'exact', head: true })
        .eq('winner_id', profile.user_id)
        .neq('status', 'cancelled');

      setIsAffiliate(!!affiliateData);
      setHasPartnerContract(!!partnerData);
      setHasTermination(!!termData);
      setWinsCount(ordersCount || 0);

      setBids(bidsData || []);
      setPurchases(purchasesData || []);
    } catch (error) {
      console.error('Error fetching user data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handlePurchase = async (packageId: string, bidsCount: number, price: number) => {
    const result = await processPurchase(packageId, bidsCount, price);
    
    if (result.success) {
      // Recarregar dados do usuário após compra bem-sucedida
      fetchUserData();
      
      // Forçar atualização do contexto de auth para refletir novo saldo
      window.location.reload();
    }
  };

  const formatPrice = (priceInReais: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(priceInReais || 0);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-background to-muted/50">
      <Header userBids={profile?.bids_balance || 0} onBuyBids={() => {}} />
      
      <main className="container mx-auto px-4 py-8 space-y-8">
        {/* Welcome bonus notification */}
        <SignupBonusWelcome />

        {/* Header do Dashboard */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold">Meu Painel</h1>
            <p className="text-muted-foreground">
              Bem-vindo, {profile?.full_name || 'Usuário'}!
            </p>
          </div>
          <Button variant="outline" onClick={signOut}>
            <LogOut className="mr-2 h-4 w-4" />
            Sair
          </Button>
        </div>

        {/* Cards de Estatísticas */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle as="h2" className="text-sm font-medium">Saldo de Lances</CardTitle>
              <Zap className="h-4 w-4 text-accent" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{profile?.bids_balance || 0}</div>
              <p className="text-xs text-muted-foreground">lances disponíveis</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle as="h2" className="text-sm font-medium">Total de Lances</CardTitle>
              <TrendingUp className="h-4 w-4 text-primary" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{bids.length}</div>
              <p className="text-xs text-muted-foreground">lances dados</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle as="h2" className="text-sm font-medium">Compras</CardTitle>
              <ShoppingCart className="h-4 w-4 text-secondary" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{purchases.length}</div>
              <p className="text-xs text-muted-foreground">pacotes comprados</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle as="h2" className="text-sm font-medium">Vitórias</CardTitle>
              <Trophy className="h-4 w-4 text-accent" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{winsCount}</div>
              <p className="text-xs text-muted-foreground">leilões ganhos</p>
            </CardContent>
          </Card>

          <Link to="/meus-pontos" className="block">
            <Card className="h-full hover:border-primary/50 transition-colors cursor-pointer bg-gradient-to-br from-primary/5 to-transparent">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle as="h2" className="text-sm font-medium">Pontos Show</CardTitle>
                <Sparkles className="h-4 w-4 text-primary" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-primary">Acompanhar →</div>
                <p className="text-xs text-muted-foreground">saldo, progresso e histórico</p>
              </CardContent>
            </Card>
          </Link>
        </div>

        <MyBidLotsCard />



        {/* CTA Afiliados - Só aparece para Parceiros (que viram Manager) */}
        {!loading && isAffiliate === false && hasPartnerContract && (
          <Card className="bg-gradient-to-br from-primary/10 via-secondary/5 to-accent/10 border-primary/20">
            <CardContent className="p-6">
              <div className="flex flex-col md:flex-row items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-primary/20 rounded-full">
                    <Users className="h-6 w-6 text-primary" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-foreground">💰 Ative sua conta de Gerente de Afiliados!</h2>
                    <p className="text-sm text-muted-foreground">
                      Como Parceiro de Expansão, você pode convidar Influencers e ganhar comissões + override.
                    </p>
                  </div>
                </div>
                <Link to="/afiliado">
                  <Button size="lg" className="whitespace-nowrap">
                    Ativar Conta de Manager
                    <TrendingUp className="ml-2 h-4 w-4" />
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Atalho para Dashboard de Afiliado - Só mostra se É afiliado */}
        {!loading && isAffiliate === true && (
          <Card className="bg-gradient-to-br from-green-500/10 via-emerald-500/5 to-teal-500/10 border-green-500/20">
            <CardContent className="p-6">
              <div className="flex flex-col md:flex-row items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-green-500/20 rounded-full">
                    <Users className="h-6 w-6 text-green-600" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-foreground">🎉 Você é um Afiliado!</h2>
                    <p className="text-sm text-muted-foreground">
                      Acesse seu painel para ver suas comissões, referências e ferramentas de divulgação
                    </p>
                  </div>
                </div>
                <Link to="/afiliado">
                  <Button size="lg" variant="outline" className="whitespace-nowrap border-green-500/50 hover:bg-green-500/10 text-green-600">
                    Meu Painel de Afiliado
                    <ExternalLink className="ml-2 h-4 w-4" />
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        )}

        {/* CTA Ex-Parceiro - encerramento em andamento ou concluído */}

        {!loading && hasPartnerContract === false && hasTermination && (
          <Card className="bg-gradient-to-br from-sky-500/10 via-blue-500/5 to-indigo-500/10 border-sky-500/30">
            <CardContent className="p-6">
              <div className="flex flex-col md:flex-row items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-sky-500/20 rounded-full">
                    <Briefcase className="h-6 w-6 text-sky-600" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-foreground">📄 Acompanhe seu encerramento</h2>
                    <p className="text-sm text-muted-foreground">
                      Veja o status do estorno, prazos e o detalhamento completo do seu contrato encerrado.
                    </p>
                  </div>
                </div>
                <Link to="/minha-parceria/encerramento">
                  <Button size="lg" className="whitespace-nowrap bg-sky-600 hover:bg-sky-700">
                    Ver detalhes
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        )}

        {/* CTA Parceiros - Mostrar para usuários que NÃO são parceiros e NÃO têm encerramento */}
        {!loading && hasPartnerContract === false && !hasTermination && (
          <Card className="bg-gradient-to-br from-purple-500/10 via-indigo-500/5 to-blue-500/10 border-purple-500/20">
            <CardContent className="p-6">
              <div className="flex flex-col md:flex-row items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-purple-500/20 rounded-full">
                    <Briefcase className="h-6 w-6 text-purple-600" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-lg font-bold text-foreground">💎 Seja um Parceiro de Expansão!</h2>
                      <Badge className="bg-purple-700 text-white text-xs">PRO</Badge>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      Contribua com a plataforma e receba repasses semanais proporcionais ao faturamento
                    </p>
                  </div>
                </div>
                <Link to="/parceiro">
                  <Button size="lg" className="whitespace-nowrap bg-purple-600 hover:bg-purple-700 text-white">
                    Conhecer Programa
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        )}


        {/* Atalho para Dashboard de Parceiro - Mostrar para usuários que SÃO parceiros */}
        {!loading && hasPartnerContract === true && (
          <Card className="bg-gradient-to-br from-purple-500/10 via-indigo-500/5 to-blue-500/10 border-purple-500/20">
            <CardContent className="p-6">
              <div className="flex flex-col md:flex-row items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-purple-500/20 rounded-full">
                    <Briefcase className="h-6 w-6 text-purple-600" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-foreground">💎 Você é um Parceiro!</h2>
                    <p className="text-sm text-muted-foreground">
                      Acesse seu painel para ver seus repasses semanais e evolução
                    </p>
                  </div>
                </div>
                <Link to="/minha-parceria">
                  <Button 
                    size="lg" 
                    variant="outline" 
                    className="whitespace-nowrap border-purple-500/50 hover:bg-purple-500/10 text-purple-600"
                  >
                    Meu Painel de Parceiro
                    <ExternalLink className="ml-2 h-4 w-4" />
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Tabs do Dashboard */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className={isMobile 
            ? "flex w-full overflow-x-auto overflow-y-hidden scrollbar-hide" 
            : "grid w-full grid-cols-10"
          }>
            <TabsTrigger value="overview" className={isMobile ? "flex-shrink-0" : ""}>Visão Geral</TabsTrigger>
            <TabsTrigger value="orders" className={isMobile ? "flex-shrink-0" : ""}>Pedidos</TabsTrigger>
            <TabsTrigger value="bids" className={isMobile ? "flex-shrink-0" : ""}>Lances</TabsTrigger>
            <TabsTrigger value="auctions" className={isMobile ? "flex-shrink-0" : ""}>Leilões</TabsTrigger>
            <TabsTrigger value="vault" className={isMobile ? "flex-shrink-0" : ""}>Cofre Fúria</TabsTrigger>
            <TabsTrigger value="financial" className={isMobile ? "flex-shrink-0" : ""}>Financeiro</TabsTrigger>
            <TabsTrigger value="packages" className={isMobile ? "flex-shrink-0" : ""}>Pacotes</TabsTrigger>
            <TabsTrigger value="analytics" className={isMobile ? "flex-shrink-0" : ""}>Analytics</TabsTrigger>
            <TabsTrigger value="notifications" className={isMobile ? "flex-shrink-0" : ""}>Notificações</TabsTrigger>
            <TabsTrigger value="profile" className={isMobile ? "flex-shrink-0" : ""}>Perfil</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Resumo Rápido */}
              <Card>
                <CardHeader>
                  <CardTitle as="h2" className="flex items-center">
                    <TrendingUp className="mr-2 h-5 w-5" />
                    Resumo de Atividades
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-muted-foreground">Lances disponíveis</span>
                    <span className="font-bold text-lg">{profile?.bids_balance || 0}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-muted-foreground">Lances dados</span>
                    <span className="font-medium">{bids.length}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-muted-foreground">Pacotes comprados</span>
                    <span className="font-medium">{purchases.length}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-muted-foreground">Leilões ganhos</span>
                    <span className="font-medium text-yellow-600">0</span>
                  </div>
                </CardContent>
              </Card>

              {/* Últimas Atividades */}
              <Card>
                <CardHeader>
                  <CardTitle as="h2" className="flex items-center">
                    <History className="mr-2 h-5 w-5" />
                    Últimas Atividades
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {bids.length > 0 ? (
                    <div className="space-y-3">
                      {bids.slice(0, 3).map((bid) => (
                        <div key={bid.id} className="flex justify-between items-center py-2 border-b last:border-b-0">
                          <div>
                            <p className="font-medium text-sm">{bid.auctions?.title}</p>
                            <p className="text-xs text-muted-foreground">
                              {formatDate(bid.created_at)}
                            </p>
                          </div>
                          <Badge variant="outline" className="text-xs">
                            {formatPrice(bid.cost_paid)}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-center text-muted-foreground py-4 text-sm">
                      Nenhuma atividade recente
                    </p>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="orders" className="space-y-4">
            <UserOrders />
          </TabsContent>

          <TabsContent value="bids" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle as="h2">Histórico de Lances</CardTitle>
              </CardHeader>
              <CardContent>
                {bids.length > 0 ? (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Leilão</TableHead>
                        <TableHead>Valor do Lance</TableHead>
                        <TableHead>Custo</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Data</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {bids.map((bid) => (
                        <TableRow key={bid.id}>
                          <TableCell className="font-medium">
                            {bid.auctions?.title}
                          </TableCell>
                          <TableCell>{formatPrice(bid.bid_amount)}</TableCell>
                          <TableCell>{formatPrice(bid.cost_paid)}</TableCell>
                          <TableCell>
                            <Badge variant={bid.auctions?.status === 'active' ? 'default' : 'secondary'}>
                              {bid.auctions?.status === 'active' ? 'Ativo' : 'Finalizado'}
                            </Badge>
                          </TableCell>
                          <TableCell>{formatDate(bid.created_at)}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                ) : (
                  <p className="text-center text-muted-foreground py-8">
                    Você ainda não fez nenhum lance.
                  </p>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="purchases" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle as="h2">Histórico de Compras</CardTitle>
              </CardHeader>
              <CardContent>
                {purchases.length > 0 ? (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Pacote</TableHead>
                        <TableHead>Lances</TableHead>
                        <TableHead>Valor</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Data</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {purchases.map((purchase) => (
                        <TableRow key={purchase.id}>
                          <TableCell className="font-medium">
                            {purchase.bid_packages?.name}
                          </TableCell>
                          <TableCell>{purchase.bids_purchased}</TableCell>
                          <TableCell>{formatPrice(purchase.amount_paid)}</TableCell>
                          <TableCell>
                            <Badge variant={purchase.payment_status === 'completed' ? 'default' : 'secondary'}>
                              {purchase.payment_status === 'completed' ? 'Concluído' : 'Pendente'}
                            </Badge>
                          </TableCell>
                          <TableCell>{formatDate(purchase.created_at)}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                ) : (
                  <p className="text-center text-muted-foreground py-8">
                    Você ainda não comprou nenhum pacote.
                  </p>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="auctions">
            <AuctionHistory />
          </TabsContent>

          <TabsContent value="vault" className="space-y-6">
            <FuryVaultUserSection />
            <FuryVaultStats />
          </TabsContent>

          <TabsContent value="financial">
            <FinancialDashboard />
          </TabsContent>

          <TabsContent value="packages">
            <div className={processing ? 'pointer-events-none opacity-50' : ''}>
              <BidPackages onPurchase={handlePurchase} />
              {processing && (
                <div className="fixed inset-0 bg-background/80 backdrop-blur-sm flex items-center justify-center z-50">
                  <Card className="p-6">
                    <div className="flex items-center space-x-4">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                      <div>
                        <p className="font-medium">Processando compra...</p>
                        <p className="text-sm text-muted-foreground">Por favor, aguarde</p>
                      </div>
                    </div>
                  </Card>
                </div>
              )}
            </div>
          </TabsContent>

          <TabsContent value="analytics">
            <div className="space-y-6">
              <div className="flex items-center gap-2 mb-6">
                <BarChart3 className="w-6 h-6 text-primary" />
                <h2 className="text-2xl font-bold">Suas Estatísticas Pessoais</h2>
              </div>
              <PersonalAnalytics />
            </div>
          </TabsContent>

          <TabsContent value="notifications">
            <div className="space-y-6">
              <div className="flex items-center gap-2 mb-6">
                <Bell className="w-6 h-6 text-primary" />
                <h2 className="text-2xl font-bold">Configurações de Notificação</h2>
              </div>
              <NotificationSettings />
            </div>
          </TabsContent>

          <TabsContent value="profile" className="space-y-4">
            <UserProfileEditor
              isAffiliate={isAffiliate}
              hasPartnerContract={hasPartnerContract}
              onNavigateAffiliate={() => setActiveTab('overview')}
              onNavigatePartner={() => setActiveTab('overview')}
            />
          </TabsContent>

        </Tabs>
      </main>
      
      <Footer />
    </div>
  );
};

export default UserDashboard;
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Sheet, SheetContent, SheetTrigger, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Coins, ShoppingCart, ShoppingBag, User, Menu, TimerReset, LogIn, LogOut, Settings, Home, Trophy, HelpCircle, Briefcase, Users2, X, FileText, Download, LineChart, Sparkles, Accessibility } from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { VisuallyHidden } from "@radix-ui/react-visually-hidden";
import { getPartnerReferralCode } from "@/hooks/usePartnerReferralTracking";
import NotificationBell from "@/components/NotificationBell";

interface HeaderProps {
  userBids?: number;
  onBuyBids?: () => void;
}

export const Header = ({ userBids, onBuyBids }: HeaderProps) => {
  let displayBids = userBids ?? 0;
  const formatBids = (n: number) =>
    new Intl.NumberFormat('pt-BR').format(Math.floor(Number(n) || 0));
  let user = null;
  let profile = null;
  let signOut = null;
  
  const location = useLocation();
  const navigate = useNavigate();
  const handleBuyBidsClick = onBuyBids ?? (() => navigate("/pacotes"));
  const [hasPartnerContract, setHasPartnerContract] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  
  try {
    const authContext = useAuth();
    user = authContext.user;
    profile = authContext.profile;
    signOut = authContext.signOut;
    displayBids = (profile?.bids_balance ?? (userBids ?? 0));
  } catch (error) {
    // If useAuth fails (not within AuthProvider), use userBids from props
  }

  // Close mobile menu on navigation
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  // Check if user has active partner contract
  useEffect(() => {
    const checkPartnerContract = async () => {
      if (!profile?.user_id) {
        setHasPartnerContract(false);
        return;
      }
      
      const { data } = await supabase
        .from('partner_contracts')
        .select('id')
        .eq('user_id', profile.user_id)
        .in('status', ['ACTIVE', 'PENDING'])
        .maybeSingle();
      
      setHasPartnerContract(!!data);
    };
    
    checkPartnerContract();
  }, [profile?.user_id]);

  // Get current page context
  const getPageContext = () => {
    switch (location.pathname) {
      case '/':
        return { title: 'Início', icon: Home };
      case '/leiloes':
        return { title: 'Leilões', icon: TimerReset };
      case '/vencedores':
        return { title: 'Vencedores', icon: Trophy };
      case '/como-funciona':
        return { title: 'Como Funciona', icon: HelpCircle };
      case '/dashboard':
        return { title: 'Dashboard', icon: Settings };
      case '/minha-parceria':
        return { title: 'Minha Parceria', icon: Briefcase };
      default:
        return { title: 'Show de Lances', icon: TimerReset };
    }
  };

  const currentPage = getPageContext();

  const getUserInitials = (name: string | null) => {
    if (!name) return 'U';
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  };

  const handleSignOut = async () => {
    if (signOut) {
      await signOut();
    }
  };

  // Partner link config based on user status
  const partnerLink = hasPartnerContract ? '/minha-parceria' : '/parceiro';
  const partnerLabel = hasPartnerContract ? 'Minha Parceria' : 'Seja um Parceiro de Expansão';

  const isCurrentPage = (path: string) => location.pathname === path;

  // Gera link de login preservando código de referral se existir
  const getAuthLink = () => {
    const refCode = getPartnerReferralCode();
    return refCode ? `/auth?ref=${refCode}` : '/auth';
  };

  return (
    <header className="bg-background/95 backdrop-blur-sm border-b border-border shadow-sm sticky top-0 z-50">
      <div className="container mx-auto px-2 sm:px-4 py-3 sm:py-4">
        <div className="flex items-center justify-between">
          {/* Logo & Context - Mobile Enhanced */}
          <div className="flex items-center space-x-2 sm:space-x-3">
            <Link 
              to="/" 
              className="flex items-center space-x-2"
              aria-label="Ir para página inicial - Show de Lances"
            >
              <div className="p-1.5 sm:p-2 bg-gradient-primary rounded-lg shadow-elegant">
                <TimerReset className="w-5 h-5 sm:w-6 sm:h-6 text-primary-foreground" aria-hidden="true" />
              </div>
              <div className="hidden xs:block">
                <p className="text-lg sm:text-xl font-bold bg-gradient-primary bg-clip-text text-transparent">
                  Show de Lances
                </p>
                <p className="text-xs text-muted-foreground hidden sm:block">Leilões que valem ouro!</p>
              </div>
            </Link>
            
            {/* Current Page Context - Mobile Only */}
            <div className="flex items-center space-x-1 sm:hidden" aria-label={`Página atual: ${currentPage.title}`}>
              <div className="w-px h-6 bg-border" aria-hidden="true"></div>
              <div className="flex items-center space-x-1 text-muted-foreground">
                <currentPage.icon className="w-4 h-4" aria-hidden="true" />
                <span className="text-sm font-medium">{currentPage.title}</span>
              </div>
            </div>
          </div>

          {/* Navigation - Desktop */}
          <nav className="hidden lg:flex items-center space-x-6" aria-label="Navegação principal">
            <Link 
              to="/leiloes" 
              className={`transition-colors ${isCurrentPage('/leiloes') ? 'text-primary font-medium' : 'text-foreground hover:text-primary'}`}
              aria-current={isCurrentPage('/leiloes') ? 'page' : undefined}
            >
              Leilões Ativos
            </Link>
            <Link 
              to="/como-funciona" 
              className={`transition-colors ${isCurrentPage('/como-funciona') ? 'text-primary font-medium' : 'text-foreground hover:text-primary'}`}
              aria-current={isCurrentPage('/como-funciona') ? 'page' : undefined}
            >
              Como Funciona
            </Link>
            <Link 
              to="/afiliado" 
              className={`transition-colors ${isCurrentPage('/afiliado') ? 'text-primary font-medium' : 'text-foreground hover:text-primary'}`}
              aria-current={isCurrentPage('/afiliado') ? 'page' : undefined}
            >
              Afiliados
            </Link>
            <Link 
              to={partnerLink} 
              className={`relative transition-colors ${isCurrentPage(partnerLink) ? 'text-primary font-medium' : 'text-foreground hover:text-primary'}`}
              aria-current={isCurrentPage(partnerLink) ? 'page' : undefined}
            >
              <span className="flex items-center gap-1.5">
                <span className="relative">
                  {partnerLabel}
                  {!hasPartnerContract && (
                    <span className="absolute -top-1 -right-1 w-2 h-2 bg-primary rounded-full animate-pulse" aria-hidden="true" />
                  )}
                </span>
                {!hasPartnerContract && (
                  <Badge className="bg-gradient-primary text-primary-foreground text-[10px] px-1.5 py-0 font-bold">
                    NOVO
                  </Badge>
                )}
              </span>
            </Link>
            <Link 
              to="/vencedores" 
              className={`transition-colors ${isCurrentPage('/vencedores') ? 'text-primary font-medium' : 'text-foreground hover:text-primary'}`}
              aria-current={isCurrentPage('/vencedores') ? 'page' : undefined}
            >
              Vencedores
            </Link>
            <Link
              to="/acessibilidade"
              className={`transition-colors ${isCurrentPage('/acessibilidade') ? 'text-primary font-medium' : 'text-foreground hover:text-primary'}`}
              aria-current={isCurrentPage('/acessibilidade') ? 'page' : undefined}
            >
              Acessibilidade
            </Link>
            {profile?.is_admin && (
              <>
                <Link 
                  to="/admin/parceiros" 
                  className={`flex items-center gap-1.5 transition-colors ${isCurrentPage('/admin/parceiros') ? 'text-primary font-medium' : 'text-foreground hover:text-primary'}`}
                  aria-current={isCurrentPage('/admin/parceiros') ? 'page' : undefined}
                >
                  <Users2 className="w-4 h-4" aria-hidden="true" />
                  Gestão Parceiros
                </Link>
                <Link 
                  to="/admin/central-performance" 
                  className={`flex items-center gap-1.5 transition-colors ${isCurrentPage('/admin/central-performance') ? 'text-primary font-medium' : 'text-foreground hover:text-primary'}`}
                  aria-current={isCurrentPage('/admin/central-performance') ? 'page' : undefined}
                >
                  <LineChart className="w-4 h-4" aria-hidden="true" />
                  Central de Performance
                </Link>
              </>
            )}
          </nav>

          {/* User Actions */}
          <div className="flex items-center space-x-1 sm:space-x-3">
            {user ? (
              <>
                {/* Mobile User Info - Always Visible */}
                <div className="flex items-center space-x-2 sm:hidden">
                  <Avatar className="w-7 h-7 border-2 border-primary/20">
                    <AvatarImage src={profile?.avatar_url || undefined} alt="" />
                    <AvatarFallback className="text-xs font-bold bg-gradient-primary text-primary-foreground">
                      {getUserInitials(profile?.full_name)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex flex-col">
                    <span className="text-xs font-medium text-foreground leading-tight sr-only sm:not-sr-only">
                      {profile?.full_name?.split(' ')[0] || 'Usuário'}
                    </span>
                    <div 
                      className="flex items-center space-x-1 bg-secondary/80 border border-border/50 rounded-md px-2 py-1"
                      aria-label={`Saldo: ${formatBids(displayBids)} lances`}
                    >
                      <Coins className="w-3 h-3 text-foreground" aria-hidden="true" />
                      <span className="text-xs font-semibold text-foreground">{formatBids(displayBids)}</span>
                    </div>
                  </div>
                </div>

                {/* User Bids Display - Desktop */}
                <div 
                  className="hidden sm:flex items-center bg-secondary border border-border rounded-lg px-3 py-2 shadow-sm"
                  aria-label={`Saldo: ${formatBids(displayBids)} lances disponíveis`}
                >
                  <Coins className="w-4 h-4 text-accent mr-2" aria-hidden="true" />
                  <span className="font-semibold text-secondary-foreground text-base">{formatBids(displayBids)}</span>
                  <span className="text-xs text-muted-foreground ml-1">lances</span>
                </div>

                {/* Buy Bids Button - Mobile optimized */}
                <Button 
                  onClick={handleBuyBidsClick} 
                  variant="default" 
                  size="sm" 
                  className="px-2 sm:px-4"
                  aria-label="Comprar mais lances"
                >
                  <ShoppingCart className="w-3 h-3 sm:w-4 sm:h-4 sm:mr-1" aria-hidden="true" />
                  <span className="hidden sm:inline">Comprar</span>
                </Button>

                <NotificationBell />

                {/* User Profile - Desktop Dropdown */}
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button 
                      variant="ghost" 
                      className="hidden sm:flex items-center space-x-2 px-2 py-1 h-auto"
                      aria-label={`Menu do usuário: ${profile?.full_name || 'Usuário'}`}
                    >
                      <Avatar className="w-7 h-7">
                        <AvatarImage src={profile?.avatar_url || undefined} alt="" />
                        <AvatarFallback className="text-xs font-medium bg-gradient-primary text-primary-foreground">
                          {getUserInitials(profile?.full_name)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex flex-col items-start">
                        <span className="text-sm font-medium text-foreground leading-none">
                          {profile?.full_name || 'Usuário'}
                        </span>
                      </div>
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-56">
                    <DropdownMenuLabel className="font-normal">
                      <div className="flex flex-col space-y-1">
                        <p className="text-sm font-medium leading-none">{profile?.full_name || 'Usuário'}</p>
                        <p className="text-xs leading-none text-muted-foreground">
                          {user?.email}
                        </p>
                      </div>
                    </DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem asChild>
                      <Link to="/dashboard" className="w-full cursor-pointer">
                        <Settings className="w-4 h-4 mr-2" aria-hidden="true" />
                        Meu Dashboard
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link to="/meus-pontos" className="w-full cursor-pointer">
                        <Sparkles className="w-4 h-4 mr-2" aria-hidden="true" />
                        Meus Pontos Show
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link to="/loja-show" className="w-full cursor-pointer">
                        <ShoppingBag className="w-4 h-4 mr-2" aria-hidden="true" />
                        Loja Show
                        <Badge className="ml-auto bg-gradient-primary text-primary-foreground text-[9px] px-1.5 py-0 font-bold">
                          NOVO
                        </Badge>
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link to="/meus-contratos" className="w-full cursor-pointer">
                        <FileText className="w-4 h-4 mr-2" aria-hidden="true" />
                        Meus Contratos
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link to="/downloads" className="w-full cursor-pointer">
                        <Download className="w-4 h-4 mr-2" aria-hidden="true" />
                        Downloads
                      </Link>
                    </DropdownMenuItem>

                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={handleSignOut} className="cursor-pointer text-destructive focus:text-destructive">
                      <LogOut className="w-4 h-4 mr-2" aria-hidden="true" />
                      Sair
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </>
            ) : (
              <Link to={getAuthLink()}>
                <Button variant="default" size="sm" className="px-2 sm:px-4" aria-label="Fazer login ou cadastrar">
                  <LogIn className="w-3 h-3 sm:w-4 sm:h-4 sm:mr-2" aria-hidden="true" />
                  <span className="text-xs sm:text-sm">Entrar</span>
                </Button>
              </Link>
            )}

            {/* Mobile Menu */}
            <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
              <SheetTrigger asChild>
                <Button 
                  variant="ghost" 
                  size="icon" 
                  className="lg:hidden"
                  aria-label="Abrir menu de navegação"
                  aria-expanded={mobileMenuOpen}
                >
                  <Menu className="w-5 h-5" aria-hidden="true" />
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-[300px] sm:w-[350px] flex flex-col h-full p-0">
                <SheetTitle className="sr-only">Menu de navegação</SheetTitle>
                <SheetDescription className="sr-only">
                  Navegue pelas páginas do Show de Lances
                </SheetDescription>

                <div className="flex-1 overflow-y-auto overscroll-contain px-6 pt-6 pb-4">
                <div className="flex flex-col space-y-4">
                  {user && profile && (
                    <>
                      {/* Enhanced User Info in Mobile Menu */}
                      <div className="flex items-center space-x-3 pb-4 border-b border-border">
                        <Avatar className="w-12 h-12 border-2 border-primary/20">
                          <AvatarImage src={profile?.avatar_url || undefined} alt="" />
                          <AvatarFallback className="text-sm font-bold bg-gradient-primary text-primary-foreground">
                            {getUserInitials(profile?.full_name)}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex flex-col flex-1">
                          <span className="text-sm font-semibold text-foreground">
                            {profile?.full_name || 'Usuário'}
                          </span>
                          <span className="text-xs text-muted-foreground mb-1">
                            {user?.email}
                          </span>
                          <div className="flex items-center space-x-2">
                            <Badge variant="secondary" className="text-xs px-2 py-0.5">
                              <Coins className="w-3 h-3 mr-1" aria-hidden="true" />
                              {formatBids(displayBids)} lances
                            </Badge>
                          </div>
                        </div>
                      </div>

                      {/* Quick Actions */}
                      <div className="space-y-2">
                        <h4 className="text-sm font-medium text-muted-foreground px-1">Ações Rápidas</h4>
                        <div className="grid grid-cols-2 gap-2">
                          <Button 
                            onClick={() => {
                              handleBuyBidsClick();
                              setMobileMenuOpen(false);
                            }} 
                            variant="outline" 
                            size="sm" 
                            className="justify-start"
                          >
                            <ShoppingCart className="w-4 h-4 mr-2" aria-hidden="true" />
                            Comprar Lances
                          </Button>
                          <Link to="/dashboard" onClick={() => setMobileMenuOpen(false)}>
                            <Button variant="outline" size="sm" className="w-full justify-start">
                              <Settings className="w-4 h-4 mr-2" aria-hidden="true" />
                              Dashboard
                            </Button>
                          </Link>
                        </div>
                      </div>
                    </>
                  )}

                  {/* Navigation */}
                  <nav className="space-y-2" aria-label="Menu de navegação mobile">
                    <h4 className="text-sm font-medium text-muted-foreground px-1">Navegação</h4>
                    <div className="space-y-1">
                      <Link 
                        to="/" 
                        className={`flex items-center space-x-3 px-3 py-3 rounded-lg transition-colors text-base font-medium ${isCurrentPage('/') ? 'bg-primary/10 text-primary' : 'text-foreground hover:text-primary hover:bg-accent'}`}
                        aria-current={isCurrentPage('/') ? 'page' : undefined}
                      >
                        <Home className="w-5 h-5" aria-hidden="true" />
                        <span>Início</span>
                      </Link>
                      {user && (
                        <>
                          <Link 
                            to="/dashboard" 
                            className={`flex items-center space-x-3 px-3 py-3 rounded-lg transition-colors text-base font-medium ${isCurrentPage('/dashboard') ? 'bg-primary/10 text-primary' : 'text-foreground hover:text-primary hover:bg-accent'}`}
                            aria-current={isCurrentPage('/dashboard') ? 'page' : undefined}
                          >
                            <Coins className="w-5 h-5" aria-hidden="true" />
                            <span>Meus Lances</span>
                          </Link>
                          <Link
                            to="/meus-pontos"
                            className={`flex items-center space-x-3 px-3 py-3 rounded-lg transition-colors text-base font-medium ${isCurrentPage('/meus-pontos') ? 'bg-primary/10 text-primary' : 'text-foreground hover:text-primary hover:bg-accent'}`}
                            aria-current={isCurrentPage('/meus-pontos') ? 'page' : undefined}
                          >
                            <Sparkles className="w-5 h-5" aria-hidden="true" />
                            <span>Meus Pontos Show</span>
                          </Link>
                          <Link
                            to="/loja-show"
                            className={`flex items-center space-x-3 px-3 py-3 rounded-lg transition-colors text-base font-medium ${isCurrentPage('/loja-show') ? 'bg-primary/10 text-primary' : 'text-foreground hover:text-primary hover:bg-accent'}`}
                            aria-current={isCurrentPage('/loja-show') ? 'page' : undefined}
                          >
                            <ShoppingBag className="w-5 h-5" aria-hidden="true" />
                            <span>Loja Show</span>
                            <Badge className="ml-auto bg-gradient-primary text-primary-foreground text-[10px] px-1.5 py-0 font-bold">NOVO</Badge>
                          </Link>
                        </>
                      )}
                      <Link 
                        to="/leiloes" 
                        className={`flex items-center space-x-3 px-3 py-3 rounded-lg transition-colors text-base font-medium ${isCurrentPage('/leiloes') ? 'bg-primary/10 text-primary' : 'text-foreground hover:text-primary hover:bg-accent'}`}
                        aria-current={isCurrentPage('/leiloes') ? 'page' : undefined}
                      >
                        <TimerReset className="w-5 h-5" aria-hidden="true" />
                        <span>Leilões Ativos</span>
                      </Link>
                      <Link 
                        to="/como-funciona" 
                        className={`flex items-center space-x-3 px-3 py-3 rounded-lg transition-colors text-base font-medium ${isCurrentPage('/como-funciona') ? 'bg-primary/10 text-primary' : 'text-foreground hover:text-primary hover:bg-accent'}`}
                        aria-current={isCurrentPage('/como-funciona') ? 'page' : undefined}
                      >
                        <HelpCircle className="w-5 h-5" aria-hidden="true" />
                        <span>Como Funciona</span>
                      </Link>
                      <Link 
                        to="/afiliado" 
                        className={`flex items-center space-x-3 px-3 py-3 rounded-lg transition-colors text-base font-medium ${isCurrentPage('/afiliado') ? 'bg-primary/10 text-primary' : 'text-foreground hover:text-primary hover:bg-accent'}`}
                        aria-current={isCurrentPage('/afiliado') ? 'page' : undefined}
                      >
                        <User className="w-5 h-5" aria-hidden="true" />
                        <span>Afiliados</span>
                      </Link>
                      <Link 
                        to={partnerLink} 
                        className={`flex items-center space-x-3 px-3 py-3 rounded-lg transition-colors text-base font-medium ${isCurrentPage('/minha-parceria') || isCurrentPage('/parceiro') || isCurrentPage('/investir') ? 'bg-primary/10 text-primary' : 'text-foreground hover:text-primary hover:bg-primary/5'}`}
                        aria-current={isCurrentPage(partnerLink) ? 'page' : undefined}
                      >
                        <Briefcase className="w-5 h-5" aria-hidden="true" />
                        <span>{partnerLabel}</span>
                        {!hasPartnerContract && (
                          <Badge className="ml-auto bg-gradient-primary text-primary-foreground text-[10px] px-1.5 py-0 font-bold">NOVO</Badge>
                        )}
                      </Link>
                      <Link 
                        to="/vencedores" 
                        className={`flex items-center space-x-3 px-3 py-3 rounded-lg transition-colors text-base font-medium ${isCurrentPage('/vencedores') ? 'bg-primary/10 text-primary' : 'text-foreground hover:text-primary hover:bg-accent'}`}
                        aria-current={isCurrentPage('/vencedores') ? 'page' : undefined}
                      >
                        <Trophy className="w-5 h-5" aria-hidden="true" />
                        <span>Vencedores</span>
                      </Link>
                      <Link
                        to="/acessibilidade"
                        className={`flex items-center space-x-3 px-3 py-3 rounded-lg transition-colors text-base font-medium ${isCurrentPage('/acessibilidade') ? 'bg-primary/10 text-primary' : 'text-foreground hover:text-primary hover:bg-accent'}`}
                        aria-current={isCurrentPage('/acessibilidade') ? 'page' : undefined}
                      >
                        <Accessibility className="w-5 h-5" aria-hidden="true" />
                        <span>Central de Acessibilidade</span>
                      </Link>
                      {profile?.is_admin && (
                        <>
                          <Link 
                            to="/admin/parceiros" 
                            className={`flex items-center space-x-3 px-3 py-3 rounded-lg transition-colors text-base font-medium ${isCurrentPage('/admin/parceiros') ? 'bg-primary/10 text-primary' : 'text-foreground hover:text-primary hover:bg-accent'}`}
                            aria-current={isCurrentPage('/admin/parceiros') ? 'page' : undefined}
                          >
                            <Users2 className="w-5 h-5" aria-hidden="true" />
                            <span>Gestão Parceiros</span>
                          </Link>
                          <Link 
                            to="/admin/central-performance" 
                            className={`flex items-center space-x-3 px-3 py-3 rounded-lg transition-colors text-base font-medium ${isCurrentPage('/admin/central-performance') ? 'bg-primary/10 text-primary' : 'text-foreground hover:text-primary hover:bg-accent'}`}
                            aria-current={isCurrentPage('/admin/central-performance') ? 'page' : undefined}
                          >
                            <LineChart className="w-5 h-5" aria-hidden="true" />
                            <span>Central de Performance</span>
                          </Link>
                        </>
                      )}
                    </div>
                  </nav>
                  
                </div>
                </div>

                {user && (
                  <div className="shrink-0 border-t border-border px-6 py-4 bg-background">
                    <Button
                      onClick={() => {
                        handleSignOut();
                        setMobileMenuOpen(false);
                      }}
                      variant="ghost"
                      className="w-full justify-start text-destructive hover:text-destructive hover:bg-destructive/10 text-base font-medium"
                    >
                      <LogOut className="w-5 h-5 mr-3" aria-hidden="true" />
                      Sair da Conta
                    </Button>
                  </div>
                )}
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </div>
    </header>
  );
};

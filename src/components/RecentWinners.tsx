import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Trophy, User, Calendar } from "lucide-react";
import { useRecentWinners } from "@/hooks/useRecentWinners";

interface RecentWinnersProps {
  titleAs?: "h1" | "h2";
}

export const RecentWinners = ({ titleAs = "h2" }: RecentWinnersProps) => {
  const { winners, loading, error } = useRecentWinners();
  const Title = titleAs;
  const WinnerTitle = titleAs === "h1" ? "h2" : "h3";
  const ProductTitle = titleAs === "h1" ? "h3" : "h4";
  const CalloutTitle = titleAs === "h1" ? "h2" : "h3";

  const formatPrice = (priceInReais: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(priceInReais || 0);
  };

  return (
    <section className="py-16 bg-muted/30" id="vencedores">
      <div className="container mx-auto px-4">
        <div className="text-center mb-12">
          <Title className="text-3xl font-bold mb-4 bg-gradient-primary bg-clip-text text-transparent">
            Vencedores Recentes
          </Title>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Veja quem está ganhando produtos incríveis por preços surreais! 
            Você pode ser o próximo da lista.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {winners.map((winner) => (
            <Card key={winner.id} className="p-6 hover:shadow-elegant transition-all duration-300 hover:-translate-y-1">
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-gradient-primary text-primary-foreground rounded-full flex items-center justify-center font-semibold text-sm">
                    {winner.avatar}
                  </div>
                  <div>
                    <WinnerTitle className="font-semibold">{winner.name}</WinnerTitle>
                    <div className="flex items-center text-xs text-muted-foreground">
                      <Calendar className="w-3 h-3 mr-1" />
                      {winner.date}
                    </div>
                  </div>
                </div>
                <Trophy className="w-5 h-5 text-accent" />
              </div>

              <div className="mb-4">
                <ProductTitle className="font-medium text-foreground mb-2">{winner.product}</ProductTitle>
                <div className="flex justify-between text-sm mb-2">
                  <span className="text-muted-foreground">Preço original:</span>
                  <span className="line-through text-muted-foreground">{formatPrice(winner.originalPrice)}</span>
                </div>
                <div className="flex justify-between text-sm mb-2">
                  <span className="text-muted-foreground">Preço final:</span>
                  <span className="text-primary font-semibold">{formatPrice(winner.finalPrice)}</span>
                </div>
              </div>

              <div className="border-t pt-4">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">Economia:</span>
                  <Badge variant="default" className="bg-success text-success-foreground">
                    {formatPrice(winner.savings)}
                  </Badge>
                </div>
                <div className="mt-2 bg-gradient-accent h-2 rounded-full">
                  <div 
                    className="bg-success h-full rounded-full transition-all duration-1000"
                    style={{ 
                      width: `${Math.min((winner.savings / winner.originalPrice) * 100, 100)}%` 
                    }}
                  ></div>
                </div>
                <p className="text-xs text-center text-muted-foreground mt-1">
                  {((winner.savings / winner.originalPrice) * 100).toFixed(1)}% de economia!
                </p>
              </div>
            </Card>
          ))}
        </div>

        <div className="text-center mt-12">
          <div className="bg-gradient-primary text-primary-foreground rounded-lg p-6 max-w-md mx-auto">
            <Trophy className="w-8 h-8 mx-auto mb-3" />
            <CalloutTitle className="text-lg font-semibold mb-2">Seja Você o Próximo!</CalloutTitle>
            <p className="text-sm opacity-90">
              Milhares de pessoas já economizaram mais de R$ 2 milhões em produtos. 
              Sua vez chegou!
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};
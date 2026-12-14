import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Clock, CheckCircle2, Trophy, Gavel, ExternalLink } from "lucide-react";
import { useNavigate } from "react-router-dom";
import type { AuctionBidsRow } from "@/hooks/usePointsBidsByAuction";

function fmtDate(iso: string) {
  try {
    return new Date(iso).toLocaleDateString("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      year: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "-";
  }
}

export function PointsBidsByAuctionList({
  rows,
  loading,
}: {
  rows: AuctionBidsRow[];
  loading: boolean;
}) {
  const navigate = useNavigate();

  const waiting = rows.filter((r) => r.status === "waiting");
  const converted = rows.filter((r) => r.status === "converted");
  const won = rows.filter((r) => r.status === "won");
  const bonusRows = rows.filter((r) => (r.bonus_count || 0) > 0);

  const sumBase = (arr: AuctionBidsRow[]) => arr.reduce((n, r) => n + (r.base_count || 0), 0);
  const sumBonus = (arr: AuctionBidsRow[]) => arr.reduce((n, r) => n + (r.bonus_count || 0), 0);

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle as="h2" className="flex items-center gap-2 text-base">
          <Gavel className="h-4 w-4 text-primary" />
          Meus lances por leilão
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Resumo */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
          <div className="rounded-md border border-amber-500/30 bg-amber-500/5 p-3">
            <div className="flex items-center gap-1 text-amber-600 dark:text-amber-400 font-medium">
              <Clock className="h-3.5 w-3.5" /> Aguardando
            </div>
            <div className="mt-1 text-foreground">
              <strong>{sumBase(waiting)}</strong> base em <strong>{waiting.length}</strong> leilões ativos
            </div>
          </div>
          <div className="rounded-md border border-emerald-500/30 bg-emerald-500/5 p-3">
            <div className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-medium">
              <CheckCircle2 className="h-3.5 w-3.5" /> Convertidos
            </div>
            <div className="mt-1 text-foreground">
              <strong>{sumBase(converted)}</strong> base em <strong>{converted.length}</strong> leilões finalizados
            </div>
          </div>
          <div className="rounded-md border border-muted p-3">
            <div className="flex items-center gap-1 text-muted-foreground font-medium">
              <Trophy className="h-3.5 w-3.5" /> Sem ponto (vitórias)
            </div>
            <div className="mt-1 text-foreground">
              <strong>{sumBase(won)}</strong> base em <strong>{won.length}</strong> leilões vencidos
            </div>
          </div>
          <div className="rounded-md border border-dashed border-muted-foreground/40 bg-muted/30 p-3">
            <div className="flex items-center gap-1 text-muted-foreground font-medium">
              <Gavel className="h-3.5 w-3.5" /> Bônus usados
            </div>
            <div className="mt-1 text-foreground">
              <strong>{sumBonus(rows)}</strong> bônus em <strong>{bonusRows.length}</strong> leilões
              <div className="text-[10px] text-muted-foreground">nunca geram pontos</div>
            </div>
          </div>
        </div>

        {/* Lista */}
        {loading ? (
          <div className="space-y-2">
            <Skeleton className="h-16" />
            <Skeleton className="h-16" />
          </div>
        ) : rows.length === 0 ? (
          <div className="rounded-md border border-dashed p-6 text-center text-sm text-muted-foreground">
            Você ainda não deu lances pagos elegíveis. Compre lances por PIX e participe de leilões para começar a acumular Pontos Show.
          </div>
        ) : (
          <div className="divide-y">
            {rows.map((r) => (
              <div key={r.auction_id} className="flex items-center gap-3 py-3">
                <div className="h-12 w-12 rounded-md overflow-hidden bg-muted flex-shrink-0">
                  {r.image_url ? (
                    <img src={r.image_url} alt={r.title} className="h-full w-full object-cover" />
                  ) : (
                    <div className="h-full w-full flex items-center justify-center text-muted-foreground">
                      <Gavel className="h-5 w-5" />
                    </div>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-medium text-sm truncate">{r.title}</div>
                  <div className="text-xs text-muted-foreground flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    <span>
                      <strong className="text-foreground">{r.base_count}</strong>{" "}
                      {r.base_count === 1 ? "base elegível" : "base elegíveis"}
                    </span>
                    {r.bonus_count > 0 && (
                      <span className="text-muted-foreground/80">
                        + <strong>{r.bonus_count}</strong> bônus{" "}
                        <span className="text-[10px]">(não gera ponto)</span>
                      </span>
                    )}
                    <span className="text-muted-foreground/70">• último em {fmtDate(r.last_bid_at)}</span>
                  </div>
                </div>
                <div className="flex flex-col items-end gap-1">
                  {r.status === "waiting" && (
                    <Badge variant="outline" className="border-amber-500/40 text-amber-600 dark:text-amber-400">
                      <Clock className="h-3 w-3 mr-1" /> Aguardando
                    </Badge>
                  )}
                  {r.status === "converted" && (
                    <Badge variant="outline" className="border-emerald-500/40 text-emerald-600 dark:text-emerald-400">
                      <CheckCircle2 className="h-3 w-3 mr-1" /> Convertido
                    </Badge>
                  )}
                  {r.status === "won" && (
                    <Badge variant="outline" className="text-muted-foreground">
                      <Trophy className="h-3 w-3 mr-1" /> Vitória sua
                    </Badge>
                  )}
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-7 px-2 text-xs"
                    onClick={() => navigate(`/leiloes`)}
                  >
                    Ver <ExternalLink className="h-3 w-3 ml-1" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}

        <p className="text-xs text-muted-foreground leading-relaxed">
          <strong className="text-foreground">Aguardando</strong>: leilão ainda ativo, os lances podem virar Ponto Show quando terminar.{" "}
          <strong className="text-foreground">Convertido</strong>: leilão finalizado e você não venceu — os lances entraram no seu progresso.{" "}
          <strong className="text-foreground">Vitória sua</strong>: você ganhou o leilão, então esses lances não geram pontos.
        </p>
      </CardContent>
    </Card>
  );
}

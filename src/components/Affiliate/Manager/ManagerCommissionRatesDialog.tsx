import { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Loader2, Percent } from 'lucide-react';
import type { InfluencerMetric } from '@/hooks/useManagerInfluencerMetrics';
import { INFLUENCER_COMMISSION_LIMITS, parseCommissionRate, roundCommissionRate, validateInfluencerCommissionRates } from '@/lib/influencerCommissionRates';

interface Props {
  influencer: InfluencerMetric | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (influencerAffiliateId: string, firstRate: number, repurchaseRate: number) => Promise<boolean>;
}

export const ManagerCommissionRatesDialog = ({ influencer, open, onOpenChange, onSave }: Props) => {
  const [firstRate, setFirstRate] = useState('0');
  const [repurchaseRate, setRepurchaseRate] = useState('0');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (influencer && open) {
      setFirstRate(String(influencer.commission_rate));
      setRepurchaseRate(String(influencer.repurchase_commission_rate));
      setError(null);
    }
  }, [influencer, open]);

  const handleSave = async () => {
    if (!influencer) return;

    const parsedFirst = parseCommissionRate(firstRate);
    const parsedRepurchase = parseCommissionRate(repurchaseRate);
    const validationError = validateInfluencerCommissionRates(parsedFirst, parsedRepurchase);
    if (validationError) {
      setError(validationError);
      return;
    }

    setSaving(true);
    setError(null);
    const saved = await onSave(
      influencer.influencer_affiliate_id,
      roundCommissionRate(parsedFirst),
      roundCommissionRate(parsedRepurchase),
    );
    setSaving(false);
    if (saved) onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Percent className="h-5 w-5" />
            Configurar comissões
          </DialogTitle>
          <DialogDescription>
            Defina as taxas de {influencer?.full_name || 'este influencer'} para as próximas compras.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="influencer-first-rate">Primeira compra (%)</Label>
            <Input
              id="influencer-first-rate"
              type="number"
              min="0"
              max={INFLUENCER_COMMISSION_LIMITS.firstPurchase}
              step="0.01"
              inputMode="decimal"
              value={firstRate}
              onChange={(event) => setFirstRate(event.target.value)}
              disabled={saving}
            />
            <p className="text-xs text-muted-foreground">Permitido de 0% a 80%.</p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="influencer-repurchase-rate">Recompras (%)</Label>
            <Input
              id="influencer-repurchase-rate"
              type="number"
              min="0"
              max={INFLUENCER_COMMISSION_LIMITS.repurchase}
              step="0.01"
              inputMode="decimal"
              value={repurchaseRate}
              onChange={(event) => setRepurchaseRate(event.target.value)}
              disabled={saving}
            />
            <p className="text-xs text-muted-foreground">Permitido de 0% a 20%.</p>
          </div>

          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}

          <p className="rounded-md bg-muted p-3 text-xs leading-relaxed text-muted-foreground">
            Vale somente para compras futuras. Comissões já geradas, saldos e seu override não serão alterados.
          </p>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>Cancelar</Button>
          <Button onClick={handleSave} disabled={saving}>
            {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Salvar taxas
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

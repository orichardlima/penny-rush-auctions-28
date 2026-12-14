import { useState, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { ProductTemplate, TEMPLATE_CATEGORIES } from '@/hooks/useProductTemplates';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { Rocket, Clock, Shuffle, Calendar, Package, CheckCircle, Target, DollarSign, Clock3, AlertCircle } from 'lucide-react';
import { format, addMinutes } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface BatchAuctionGeneratorProps {
  templates: ProductTemplate[];
  onClose: () => void;
}

const INTERVAL_OPTIONS = [
  { value: 15, label: '15 minutos' },
  { value: 30, label: '30 minutos' },
  { value: 45, label: '45 minutos' },
  { value: 60, label: '1 hora' },
  { value: 90, label: '1h 30min' },
  { value: 120, label: '2 horas' },
  { value: 180, label: '3 horas' },
];

const TIME_LIMIT_OPTIONS = [
  { value: '18:00', label: '18:00' },
  { value: '19:00', label: '19:00' },
  { value: '20:00', label: '20:00' },
  { value: '21:00', label: '21:00' },
  { value: '22:00', label: '22:00' },
  { value: '23:00', label: '23:00' },
  { value: '00:00', label: '00:00 (meia-noite)' },
];

const DURATION_HOUR_OPTIONS = [
  { value: 1, label: '1 hora' },
  { value: 2, label: '2 horas' },
  { value: 3, label: '3 horas' },
  { value: 4, label: '4 horas' },
  { value: 5, label: '5 horas' },
  { value: 6, label: '6 horas' },
  { value: 8, label: '8 horas' },
  { value: 10, label: '10 horas' },
  { value: 12, label: '12 horas' },
];

export const BatchAuctionGenerator = ({ templates, onClose }: BatchAuctionGeneratorProps) => {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [startDateTime, setStartDateTime] = useState(() => {
    const now = new Date();
    now.setMinutes(Math.ceil(now.getMinutes() / 15) * 15, 0, 0);
    return format(now, "yyyy-MM-dd'T'HH:mm");
  });
  const [intervalMinutes, setIntervalMinutes] = useState(30);
  const [shuffleOrder, setShuffleOrder] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [isGenerating, setIsGenerating] = useState(false);

  // Estados para condições de encerramento
  const [enableTimeLimit, setEnableTimeLimit] = useState(false);
  const [timeLimitMode, setTimeLimitMode] = useState<'fixed' | 'duration'>('fixed');
  const [timeLimitHour, setTimeLimitHour] = useState('22:00');
  const [durationMinHours, setDurationMinHours] = useState(3);
  const [durationMaxHours, setDurationMaxHours] = useState(6);
  const [enableRevenueTarget, setEnableRevenueTarget] = useState(true);
  const [enableMaxPrice, setEnableMaxPrice] = useState(false);
  const [maxPriceValue, setMaxPriceValue] = useState<string>('');

  const filteredTemplates = categoryFilter === 'all'
    ? templates
    : templates.filter(t => t.category === categoryFilter);

  const selectedTemplates = useMemo(() => {
    let selected = templates.filter(t => selectedIds.includes(t.id));
    if (shuffleOrder) {
      selected = [...selected].sort(() => Math.random() - 0.5);
    }
    return selected;
  }, [selectedIds, templates, shuffleOrder]);

  const scheduledAuctions = useMemo(() => {
    const baseDate = new Date(startDateTime);
    return selectedTemplates.map((template, index) => {
      const startsAt = addMinutes(baseDate, index * intervalMinutes);

      let endsAt: Date | null = null;
      if (enableTimeLimit) {
        if (timeLimitMode === 'fixed' && timeLimitHour) {
          const [hours, minutes] = timeLimitHour.split(':').map(Number);
          const endDate = new Date(startsAt);
          endDate.setHours(hours, minutes, 0, 0);
          if (endDate <= startsAt) {
            endDate.setDate(endDate.getDate() + 1);
          }
          const offsetMinutes = Math.floor(Math.random() * 31) - 15;
          endDate.setMinutes(endDate.getMinutes() + offsetMinutes);
          endsAt = endDate;
        } else if (timeLimitMode === 'duration') {
          // Duração genuinamente aleatória dentro do intervalo [min, max]
          const randomDurationMinutes = Math.round(
            durationMinHours * 60 + Math.random() * (durationMaxHours - durationMinHours) * 60
          );
          const endDate = addMinutes(startsAt, randomDurationMinutes);
          endsAt = endDate;
        }
      }

      return { template, startsAt, endsAt };
    });
  }, [selectedTemplates, startDateTime, intervalMinutes, enableTimeLimit, timeLimitMode, timeLimitHour, durationMinHours, durationMaxHours]);

  const toggleTemplate = (id: string) => {
    setSelectedIds(prev => 
      prev.includes(id) 
        ? prev.filter(i => i !== id)
        : [...prev, id]
    );
  };

  const selectAll = () => {
    setSelectedIds(filteredTemplates.map(t => t.id));
  };

  const deselectAll = () => {
    setSelectedIds([]);
  };

  const handleGenerate = async () => {
    if (selectedIds.length === 0) {
      toast.error('Selecione pelo menos um produto');
      return;
    }

    // Validação do preço máximo
    const maxPriceNum = maxPriceValue ? parseFloat(maxPriceValue) : null;
    if (enableMaxPrice) {
      if (!maxPriceNum || maxPriceNum <= 0) {
        toast.error('Informe um preço máximo válido');
        return;
      }
      const minStartingPrice = Math.min(...selectedTemplates.map(t => t.starting_price || 0));
      if (maxPriceNum <= minStartingPrice) {
        toast.error('Preço máximo deve ser maior que o preço inicial dos produtos');
        return;
      }
    }

    setIsGenerating(true);

    try {
      const auctions = scheduledAuctions.map(({ template, startsAt, endsAt }) => {
        return {
          title: template.title,
          description: template.description,
          image_url: template.image_url,
          market_value: template.market_value,
          revenue_target: enableRevenueTarget ? template.revenue_target : null,
          starting_price: template.starting_price,
          current_price: template.starting_price,
          bid_increment: template.bid_increment,
          bid_cost: template.bid_cost,
          starts_at: startsAt.toISOString(),
          ends_at: endsAt ? endsAt.toISOString() : null,
          max_price: enableMaxPrice ? maxPriceNum : null,
          status: 'waiting',
          time_left: 15,
          total_bids: 0,
          company_revenue: 0
        };
      });

      const { data, error } = await supabase
        .from('auctions')
        .insert(auctions)
        .select();

      if (error) throw error;

      // Create fury vault instances for each auction with config snapshot
      if (data && data.length > 0) {
        const { data: vaultConfig } = await supabase
          .from('fury_vault_config')
          .select('*')
          .eq('is_active', true)
          .maybeSingle();

        if (vaultConfig?.is_active) {
          const vcAny = vaultConfig as any;
          // Calculate effective cap: LEAST of both caps
          const effectiveCap = vcAny.max_cap_type === 'percentage_of_volume'
            ? Math.min(vcAny.max_cap_value, vcAny.max_cap_absolute || 9999999)
            : Math.min(vcAny.max_cap_value, vcAny.max_cap_absolute || 9999999);

          const vaultInstances = data.map((auction: any) => ({
            auction_id: auction.id,
            initial_value: vaultConfig.default_initial_value || 0,
            current_value: vaultConfig.default_initial_value || 0,
            max_cap: effectiveCap,
            config_snapshot: vaultConfig,
          }));

          const { error: vaultError } = await supabase
            .from('fury_vault_instances')
            .insert(vaultInstances);

          if (vaultError) {
            console.error('Error creating vault instances:', vaultError);
          }
        }
      }

      // Increment times_used for each template
      for (const id of selectedIds) {
        const template = templates.find(t => t.id === id);
        if (template) {
          await supabase
            .from('product_templates')
            .update({ times_used: template.times_used + 1 })
            .eq('id', id);
        }
      }

      toast.success(`${auctions.length} leilões criados com sucesso!`);
      onClose();
    } catch (error: any) {
      console.error('Error generating auctions:', error);
      toast.error('Erro ao gerar leilões: ' + error.message);
    } finally {
      setIsGenerating(false);
    }
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(value);
  };

  const totalDuration = selectedIds.length > 0 
    ? (selectedIds.length - 1) * intervalMinutes 
    : 0;

  const formatDuration = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    if (hours === 0) return `${mins}min`;
    if (mins === 0) return `${hours}h`;
    return `${hours}h ${mins}min`;
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 text-xl font-semibold">
        <Rocket className="h-6 w-6 text-primary" />
        Gerar Leilões em Lote
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Left column - Template selection */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <Label className="text-base font-medium flex items-center gap-2">
              <Package className="h-4 w-4" />
              Selecione os Produtos
            </Label>
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger className="w-[150px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas</SelectItem>
                {TEMPLATE_CATEGORIES.map(cat => (
                  <SelectItem key={cat.value} value={cat.value}>
                    {cat.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={selectAll}>
              Selecionar Todos
            </Button>
            <Button variant="outline" size="sm" onClick={deselectAll}>
              Limpar Seleção
            </Button>
          </div>

          <ScrollArea className="h-[300px] border rounded-md p-2">
            {filteredTemplates.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">
                Nenhum template ativo encontrado
              </p>
            ) : (
              <div className="space-y-2">
                {filteredTemplates.map(template => (
                  <div
                    key={template.id}
                    className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${
                      selectedIds.includes(template.id) 
                        ? 'bg-primary/10 border-primary' 
                        : 'hover:bg-muted/50'
                    }`}
                    onClick={() => toggleTemplate(template.id)}
                  >
                    <Checkbox 
                      checked={selectedIds.includes(template.id)}
                      onCheckedChange={() => toggleTemplate(template.id)}
                    />
                    {template.image_url ? (
                      <img 
                        src={template.image_url} 
                        alt={template.title}
                        className="h-10 w-10 rounded object-cover"
                      />
                    ) : (
                      <div className="h-10 w-10 rounded bg-muted flex items-center justify-center">
                        <Package className="h-5 w-5 text-muted-foreground" />
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate">{template.title}</p>
                      <p className="text-sm text-muted-foreground">
                        {formatCurrency(template.market_value)}
                      </p>
                    </div>
                    <Badge variant="outline" className="shrink-0">
                      {TEMPLATE_CATEGORIES.find(c => c.value === template.category)?.label}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </ScrollArea>
        </div>

        {/* Right column - Configuration & Preview */}
        <div className="space-y-4">
          <Label className="text-base font-medium flex items-center gap-2">
            <Clock className="h-4 w-4" />
            Configurações de Tempo
          </Label>

          <div className="space-y-4 p-4 border rounded-lg">
            <div className="grid gap-2">
              <Label htmlFor="startDateTime" className="flex items-center gap-2">
                <Calendar className="h-4 w-4" />
                Início do Primeiro Leilão
              </Label>
              <Input
                id="startDateTime"
                type="datetime-local"
                value={startDateTime}
                onChange={(e) => setStartDateTime(e.target.value)}
              />
            </div>

            <div className="grid gap-2">
              <Label>Intervalo entre Leilões</Label>
              <Select 
                value={intervalMinutes.toString()} 
                onValueChange={(v) => setIntervalMinutes(parseInt(v))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {INTERVAL_OPTIONS.map(opt => (
                    <SelectItem key={opt.value} value={opt.value.toString()}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center gap-2">
              <Checkbox 
                id="shuffle"
                checked={shuffleOrder}
                onCheckedChange={(checked) => setShuffleOrder(checked === true)}
              />
              <Label htmlFor="shuffle" className="flex items-center gap-2 cursor-pointer">
                <Shuffle className="h-4 w-4" />
                Embaralhar ordem dos produtos
              </Label>
            </div>
          </div>

          {/* Seção de Condições de Encerramento */}
          <Label className="text-base font-medium flex items-center gap-2">
            <Target className="h-4 w-4" />
            Condições de Encerramento Automático
          </Label>

          <div className="space-y-3 p-4 border rounded-lg bg-muted/30">
            {/* Por Horário Limite */}
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Checkbox 
                  id="timeLimit"
                  checked={enableTimeLimit}
                  onCheckedChange={(checked) => setEnableTimeLimit(checked === true)}
                />
                <Label htmlFor="timeLimit" className="flex items-center gap-2 cursor-pointer">
                  <Clock3 className="h-4 w-4" />
                  Encerrar por Horário Limite
                </Label>
              </div>
              {enableTimeLimit && (
                <div className="ml-6 space-y-3">
                  <div className="space-y-1">
                    <Label className="text-xs text-muted-foreground">Modo</Label>
                    <Select value={timeLimitMode} onValueChange={(v) => setTimeLimitMode(v as 'fixed' | 'duration')}>
                      <SelectTrigger className="w-[200px]">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="fixed">Horário fixo</SelectItem>
                        <SelectItem value="duration">Duração ativa</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {timeLimitMode === 'fixed' ? (
                    <Select value={timeLimitHour} onValueChange={setTimeLimitHour}>
                      <SelectTrigger className="w-[180px]" aria-label="Selecione o horário">
                        <SelectValue placeholder="Selecione o horário" />
                      </SelectTrigger>
                      <SelectContent>
                        {TIME_LIMIT_OPTIONS.map(opt => (
                          <SelectItem key={opt.value} value={opt.value}>
                            {opt.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  ) : (
                    <div className="flex items-center gap-2">
                      <div className="space-y-1">
                        <Label className="text-xs text-muted-foreground">Mínimo</Label>
                        <Select value={durationMinHours.toString()} onValueChange={(v) => {
                          const val = parseInt(v);
                          setDurationMinHours(val);
                          if (val > durationMaxHours) setDurationMaxHours(val);
                        }}>
                          <SelectTrigger className="w-[120px]">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {DURATION_HOUR_OPTIONS.map(opt => (
                              <SelectItem key={opt.value} value={opt.value.toString()}>
                                {opt.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <span className="text-muted-foreground mt-5">a</span>
                      <div className="space-y-1">
                        <Label className="text-xs text-muted-foreground">Máximo</Label>
                        <Select value={durationMaxHours.toString()} onValueChange={(v) => {
                          const val = parseInt(v);
                          setDurationMaxHours(val);
                          if (val < durationMinHours) setDurationMinHours(val);
                        }}>
                          <SelectTrigger className="w-[120px]">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {DURATION_HOUR_OPTIONS.filter(opt => opt.value >= durationMinHours).map(opt => (
                              <SelectItem key={opt.value} value={opt.value.toString()}>
                                {opt.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  )}

                  <p className="text-xs text-muted-foreground flex items-center gap-1">
                    <AlertCircle className="h-3 w-3" />
                    {timeLimitMode === 'fixed' 
                      ? 'Todos encerram próximo ao horário escolhido (±15min)' 
                      : `Cada leilão recebe duração aleatória entre ${durationMinHours}h e ${durationMaxHours}h`}
                  </p>
                </div>
              )}
            </div>

            <Separator />

            {/* Por Meta de Receita */}
            <div className="flex items-center gap-2">
              <Checkbox 
                id="revenueTarget"
                checked={enableRevenueTarget}
                onCheckedChange={(checked) => setEnableRevenueTarget(checked === true)}
              />
              <Label htmlFor="revenueTarget" className="flex items-center gap-2 cursor-pointer">
                <Target className="h-4 w-4" />
                Encerrar por Meta de Receita
              </Label>
            </div>
            {enableRevenueTarget && (
              <p className="ml-6 text-xs text-muted-foreground">
                💡 Usa o valor configurado em cada template (revenue_target)
              </p>
            )}

            <Separator />

            {/* Por Preço Máximo */}
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Checkbox 
                  id="maxPrice"
                  checked={enableMaxPrice}
                  onCheckedChange={(checked) => setEnableMaxPrice(checked === true)}
                />
                <Label htmlFor="maxPrice" className="flex items-center gap-2 cursor-pointer">
                  <DollarSign className="h-4 w-4" />
                  Encerrar por Preço Máximo
                </Label>
              </div>
              {enableMaxPrice && (
                <div className="ml-6 space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="text-sm">R$</span>
                    <Input
                      type="number"
                      placeholder="Ex: 500"
                      value={maxPriceValue}
                      onChange={(e) => setMaxPriceValue(e.target.value)}
                      className="w-[150px]"
                      min="0"
                      step="0.01"
                    />
                  </div>
                  <p className="text-xs text-muted-foreground flex items-center gap-1">
                    <AlertCircle className="h-3 w-3" />
                    Aplica para todos os leilões do lote
                  </p>
                </div>
              )}
            </div>
          </div>

          {selectedIds.length > 0 && (
            <>
              <Separator />
              
              <div>
                <Label className="text-base font-medium flex items-center gap-2 mb-3">
                  <CheckCircle className="h-4 w-4" />
                  Prévia dos Leilões ({selectedIds.length})
                </Label>
                
                <ScrollArea className="h-[120px] border rounded-md p-2">
                  <div className="space-y-2">
                  {scheduledAuctions.map(({ template, startsAt, endsAt }, index) => (
                      <div key={template.id} className="flex items-center gap-3 p-2 rounded bg-muted/30">
                        <Badge variant="outline" className="shrink-0 w-16 justify-center">
                          {format(startsAt, 'HH:mm')}
                        </Badge>
                        <span className="text-sm truncate flex-1">{template.title}</span>
                        {endsAt && (
                          <Badge variant="secondary" className="shrink-0 text-xs">
                            até {format(endsAt, 'HH:mm')}
                          </Badge>
                        )}
                        {enableRevenueTarget && template.revenue_target && (
                          <span className="text-xs text-muted-foreground">
                            Meta: {formatCurrency(template.revenue_target)}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                </ScrollArea>

                <div className="mt-3 p-3 bg-muted/50 rounded-lg text-sm space-y-1">
                  <p><strong>Total:</strong> {selectedIds.length} leilões</p>
                  <p><strong>Duração estimada:</strong> {formatDuration(totalDuration)}</p>
                  <p><strong>Último leilão:</strong> {scheduledAuctions.length > 0 
                    ? format(scheduledAuctions[scheduledAuctions.length - 1].startsAt, "dd/MM 'às' HH:mm", { locale: ptBR })
                    : '-'
                  }</p>
                  {enableTimeLimit && (
                    <p><strong>{timeLimitMode === 'fixed' ? 'Horário limite:' : 'Duração ativa:'}</strong>{' '}
                      {timeLimitMode === 'fixed' ? timeLimitHour : `${durationMinHours}h a ${durationMaxHours}h por leilão`}
                    </p>
                  )}
                  {enableMaxPrice && maxPriceValue && <p><strong>Preço máximo:</strong> {formatCurrency(parseFloat(maxPriceValue))}</p>}
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      <Separator />

      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={onClose}>
          Cancelar
        </Button>
        <Button 
          onClick={handleGenerate} 
          disabled={selectedIds.length === 0 || isGenerating}
          className="gap-2"
        >
          <Rocket className="h-4 w-4" />
          {isGenerating ? 'Gerando...' : `Gerar ${selectedIds.length} Leilões`}
        </Button>
      </div>
    </div>
  );
};

import { useEffect, useState } from 'react';
import { Accessibility } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { loadPrefs, savePrefs, type A11yPrefKey, type A11yPrefs } from '@/lib/a11yPreferences';

const options: { key: A11yPrefKey; label: string; hint: string }[] = [
  { key: 'largeText', label: 'Texto maior', hint: 'Aumenta o tamanho das letras em todo o site.' },
  { key: 'highContrast', label: 'Alto contraste', hint: 'Deixa textos e bordas mais fortes.' },
  { key: 'reduceMotion', label: 'Reduzir animações', hint: 'Desliga efeitos de movimento.' },
  { key: 'summaryShortcut', label: 'Atalho L para ouvir o resumo do leilão', hint: 'Com o foco em um leilão, a tecla L lê preço, tempo, líder, custo do lance e seu saldo. Não dá lances.' },
];

export const AccessibilityMenu = () => {
  const [prefs, setPrefs] = useState<A11yPrefs>(loadPrefs);
  useEffect(() => { setPrefs(loadPrefs()); }, []);

  const toggle = (key: A11yPrefKey, value: boolean) => {
    const next = { ...prefs, [key]: value };
    setPrefs(next);
    savePrefs(next);
  };

  return (
    <Dialog>
      <DialogTrigger className="inline-flex items-center gap-1 underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded">
        <Accessibility className="h-4 w-4" aria-hidden="true" />
        Acessibilidade
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Acessibilidade</DialogTitle>
          <DialogDescription>
            Opções salvas só neste aparelho. O site já funciona com leitores de tela e teclado sem ativar nada.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          {options.map((o) => (
            <div key={o.key} className="flex items-start justify-between gap-4">
              <div>
                <Label htmlFor={`a11y-${o.key}`} className="text-base">{o.label}</Label>
                <p id={`a11y-${o.key}-hint`} className="text-sm text-muted-foreground">{o.hint}</p>
              </div>
              <Switch
                id={`a11y-${o.key}`}
                checked={prefs[o.key]}
                onCheckedChange={(v) => toggle(o.key, v)}
                aria-describedby={`a11y-${o.key}-hint`}
              />
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
};

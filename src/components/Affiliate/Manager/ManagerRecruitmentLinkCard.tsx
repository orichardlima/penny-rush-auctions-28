import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Copy, Crown, Gamepad2, Share2 } from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import { QRCodeModal } from '@/components/Affiliate/QRCodeModal';
import { buildInfluencerInviteUrl } from '@/lib/influencerInvite';
import type { ReactNode } from 'react';

interface Props {
  affiliateCode: string;
}

const LinkRow = ({ icon, title, description, url, code, shareText }: {
  icon: ReactNode; title: string; description: string; url: string; code: string; shareText: string;
}) => {
  const copy = () => {
    navigator.clipboard.writeText(url);
    toast({ title: 'Link copiado!', description: title });
  };
  const share = async () => {
    if (navigator.share) {
      try { await navigator.share({ title: 'Show de Lances', text: shareText, url }); } catch { /* cancelled */ }
    } else copy();
  };
  return (
    <div className="space-y-2">
      <div>
        <p className="font-semibold flex items-center gap-2">{icon}{title}</p>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
      <div className="flex flex-col sm:flex-row gap-2">
        <Input value={url} readOnly className="font-mono text-sm" aria-label={title} />
        <div className="flex gap-2">
          <Button onClick={copy} variant="outline" size="sm"><Copy className="h-4 w-4 mr-2" /> Copiar</Button>
          <Button onClick={share} size="sm"><Share2 className="h-4 w-4 mr-2" /> Compartilhar</Button>
          <QRCodeModal affiliateLink={url} affiliateCode={code} />
        </div>
      </div>
    </div>
  );
};

export const ManagerRecruitmentLinkCard = ({ affiliateCode }: Props) => {
  const baseUrl = typeof window !== 'undefined' ? window.location.origin : 'https://showdelances.com';

  return (
    <Card className="border-primary/20 bg-gradient-to-br from-primary/5 to-transparent">
      <CardHeader>
        <CardTitle>Seus Links</CardTitle>
        <CardDescription>Use um link para cada objetivo.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <LinkRow
          icon={<Gamepad2 className="h-4 w-4 text-primary" />}
          title="Link para jogadores"
          description="Quem se cadastrar por este link vira seu indicado e gera comissão nas compras."
          url={`${baseUrl}/?ref=${affiliateCode}`}
          code={affiliateCode}
          shareText="Venha jogar no Show de Lances"
        />
        <LinkRow
          icon={<Crown className="h-4 w-4 text-primary" />}
          title="Link para convidar influencers"
          description="Só quem ativar a conta de afiliado por este link entra na sua rede como Influencer."
          url={buildInfluencerInviteUrl(baseUrl, affiliateCode)}
          code={affiliateCode}
          shareText="Faça parte do programa de afiliados Show de Lances"
        />
        <p className="text-xs text-muted-foreground">
          💡 Toda venda gerada pelos seus influencers gera override automaticamente para você.
        </p>
      </CardContent>
    </Card>
  );
};

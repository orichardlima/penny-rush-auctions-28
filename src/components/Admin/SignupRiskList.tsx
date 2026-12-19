import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

type RiskReport = { total: number; items: { id: string; display_name: string | null; masked_email: string | null; created_at: string; reasons: string[]; operations_blocked: boolean }[] };

export default function SignupRiskList() {
  const [params, setParams] = useSearchParams();
  const raw = Number(params.get('pagina_cadastros') || 1);
  const page = Number.isSafeInteger(raw) && raw > 0 ? raw : 1;
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['admin-signup-risks', page],
    queryFn: async () => {
      const result = await supabase.rpc('admin_get_signup_risks', { p_offset: (page - 1) * 50, p_limit: 50 });
      if (result.error) throw result.error;
      return result.data as unknown as RiskReport;
    },
  });
  const go = (value: number) => setParams(previous => {
    const next = new URLSearchParams(previous);
    next.set('pagina_cadastros', String(value));
    return next;
  });
  return (
    <Card id="cadastros-suspeitos">
      <CardHeader><CardTitle as="h2">Cadastros suspeitos</CardTitle></CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm text-muted-foreground">Sinais para revisão, não confirmação de fraude. Esta lista não bloqueia contas e não altera saldos.</p>
        <Button variant="outline" onClick={() => refetch()}>Atualizar cadastros suspeitos</Button>
        {isLoading && <p role="status">Carregando cadastros suspeitos…</p>}
        {isError && <p role="alert">Não foi possível consultar a lista. Confirme sua sessão de administrador com autenticador e tente novamente.</p>}
        {data && <>
          <p role="status">{data.total} cadastro(s) sinalizado(s).</p>
          {data.items.length === 0 ? <p>Nenhum cadastro nesta página.</p> : <ul className="space-y-3" aria-label="Lista de cadastros suspeitos">
            {data.items.map(item => <li key={item.id} className="rounded-md border p-4 space-y-1 break-words">
              <h3 className="font-medium">{item.display_name || 'Cadastro sem nome disponível'}</h3>
              <p className="text-sm">{item.masked_email || 'Contato indisponível'}</p>
              <p className="text-sm text-muted-foreground">Sinalizado em {new Date(item.created_at).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' })}</p>
              <p className="text-sm">{item.reasons.join(' · ')}</p>
              <p className="text-sm">{item.operations_blocked ? 'Operações bloqueadas' : 'Aguardando revisão — sem bloqueio automático'}</p>
            </li>)}
          </ul>}
          <nav aria-label="Páginas de cadastros suspeitos" className="flex items-center gap-3">
            <Button variant="outline" disabled={page === 1} onClick={() => go(page - 1)}>Anterior</Button>
            <span>Página {page}</span>
            <Button variant="outline" disabled={page * 50 >= data.total} onClick={() => go(page + 1)}>Próxima</Button>
          </nav>
        </>}
      </CardContent>
    </Card>
  );
}
import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';

const FinanceDirectorAccessCard = () => {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [email, setEmail] = useState('');
  const { data: directors = [] } = useQuery({
    queryKey: ['finance-directors'],
    queryFn: async () => {
      const { data: roles } = await (supabase as any).from('user_roles').select('user_id').eq('role', 'finance_director');
      const ids = (roles || []).map((r: any) => r.user_id);
      if (!ids.length) return [];
      const { data } = await supabase.from('profiles').select('user_id, full_name, email').in('user_id', ids);
      return data || [];
    },
  });

  const setRole = async (userId: string, enabled: boolean) => {
    const { error } = await (supabase as any).rpc('admin_set_finance_director', { _user_id: userId, _enabled: enabled });
    if (error) return toast({ variant: 'destructive', title: 'Erro', description: error.message });
    toast({ title: enabled ? 'Acesso de Diretor Financeiro liberado' : 'Acesso removido' });
    qc.invalidateQueries({ queryKey: ['finance-directors'] });
  };

  const grant = async () => {
    const { data } = await supabase.from('profiles').select('user_id').ilike('email', email.trim()).maybeSingle();
    if (!data) return toast({ variant: 'destructive', title: 'Nenhuma conta com esse e-mail' });
    await setRole(data.user_id, true);
    setEmail('');
  };

  return (
    <Card>
      <CardHeader><CardTitle className="text-base">Diretores Financeiros</CardTitle></CardHeader>
      <CardContent className="space-y-3">
        <div className="flex flex-col sm:flex-row gap-2">
          <Input aria-label="E-mail da conta para liberar acesso financeiro" placeholder="E-mail da conta" value={email} onChange={e => setEmail(e.target.value)} />
          <Button onClick={grant} disabled={!email.trim()}>Dar acesso</Button>
        </div>
        {directors.length === 0 ? <p className="text-sm text-muted-foreground">Nenhum diretor financeiro.</p> :
          directors.map((d: any) => (
            <div key={d.user_id} className="flex items-center justify-between gap-2 text-sm">
              <span>{d.full_name} · {d.email}</span>
              <Button aria-label={`Remover acesso financeiro de ${d.full_name}`} size="sm" variant="outline" onClick={() => setRole(d.user_id, false)}>Remover</Button>
            </div>
          ))}
      </CardContent>
    </Card>
  );
};

export default FinanceDirectorAccessCard;

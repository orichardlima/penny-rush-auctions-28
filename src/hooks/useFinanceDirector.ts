import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

/** True when the signed-in user has the finance_director role (server-checked again in every RPC). */
export const useFinanceDirector = () => {
  const { user } = useAuth();
  const q = useQuery({
    queryKey: ['finance-director-role', user?.id],
    enabled: !!user?.id,
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from('user_roles').select('role').eq('user_id', user!.id).eq('role', 'finance_director').maybeSingle();
      if (error) throw error;
      return !!data;
    },
  });
  return { isFinanceDirector: !!q.data, loading: !!user?.id && q.isLoading };
};

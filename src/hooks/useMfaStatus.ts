import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

/** Nível da sessão atual e o autenticador confirmado da conta (se houver). */
export const useMfaStatus = (userId?: string, enabled = true) =>
  useQuery({
    queryKey: ['mfa-status', userId],
    enabled: !!userId && enabled,
    staleTime: 0,
    queryFn: async () => {
      const [aal, factors] = await Promise.all([
        supabase.auth.mfa.getAuthenticatorAssuranceLevel(),
        supabase.auth.mfa.listFactors(),
      ]);
      if (aal.error) throw aal.error;
      if (factors.error) throw factors.error;
      const verified = (factors.data?.totp ?? []).find((f) => f.status === 'verified');
      return {
        currentLevel: aal.data?.currentLevel ?? null,
        verifiedFactorId: verified?.id ?? null,
      };
    },
  });

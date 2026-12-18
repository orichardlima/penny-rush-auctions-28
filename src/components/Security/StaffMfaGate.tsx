import { useId, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { QRCodeSVG } from 'qrcode.react';
import { ShieldCheck } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useFinanceDirector } from '@/hooks/useFinanceDirector';
import { useMfaStatus } from '@/hooks/useMfaStatus';
import { mfaStep, normalizeMfaCode } from '@/lib/mfa';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

interface Enrollment {
  factorId: string;
  uri: string;
  secret: string;
}

/**
 * Exige a verificação em duas etapas antes de mostrar as telas de administrador
 * e do diretor financeiro. Para as demais contas, não muda nada.
 */
export const StaffMfaGate = ({ children }: { children: ReactNode }) => {
  const { user, profile, signOut } = useAuth();
  const { isFinanceDirector } = useFinanceDirector();
  const isStaff = !!user && (profile?.is_admin === true || isFinanceDirector);
  const status = useMfaStatus(user?.id, isStaff);
  const queryClient = useQueryClient();

  const [enrollment, setEnrollment] = useState<Enrollment | null>(null);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const codeId = useId();
  const errorId = useId();

  if (!isStaff) return <>{children}</>;

  if (status.isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4" />
          <p className="text-muted-foreground">Verificando segurança da conta...</p>
        </div>
      </div>
    );
  }

  const step = status.isError
    ? 'error'
    : mfaStep({
        isStaff,
        currentLevel: status.data?.currentLevel,
        hasVerifiedFactor: !!status.data?.verifiedFactorId,
      });

  if (step === 'ok') return <>{children}</>;

  const startEnrollment = async () => {
    setBusy(true);
    setError(null);
    try {
      // Remove configurações iniciadas e não concluídas antes de criar uma nova.
      const { data: factors } = await supabase.auth.mfa.listFactors();
      for (const f of factors?.all ?? []) {
        if (f.factor_type === 'totp' && f.status !== 'verified') {
          await supabase.auth.mfa.unenroll({ factorId: f.id });
        }
      }
      const { data, error: enrollError } = await supabase.auth.mfa.enroll({
        factorType: 'totp',
        friendlyName: `Autenticador ${new Date().toISOString().slice(0, 19)}`,
      });
      if (enrollError || !data) throw enrollError ?? new Error('enroll');
      setEnrollment({ factorId: data.id, uri: data.totp.uri, secret: data.totp.secret });
      setCode('');
    } catch {
      setError('Não foi possível iniciar a configuração. Tente novamente em instantes.');
    } finally {
      setBusy(false);
    }
  };

  const submitCode = async (e: FormEvent) => {
    e.preventDefault();
    const factorId = step === 'challenge' ? status.data?.verifiedFactorId : enrollment?.factorId;
    if (!factorId || code.length !== 6) {
      setError('Digite os 6 números mostrados no aplicativo autenticador.');
      return;
    }
    setBusy(true);
    setError(null);
    const { error: verifyError } = await supabase.auth.mfa.challengeAndVerify({ factorId, code });
    setBusy(false);
    if (verifyError) {
      setCode('');
      setError('Código incorreto ou vencido. Confira o aplicativo e tente de novo.');
      return;
    }
    setEnrollment(null);
    setCode('');
    await queryClient.invalidateQueries();
  };

  const showCodeForm = step === 'challenge' || (step === 'enroll' && !!enrollment);

  return (
    <main className="min-h-screen flex items-center justify-center bg-background px-4 py-10">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <ShieldCheck className="h-10 w-10 text-primary mx-auto mb-2" aria-hidden="true" />
          <CardTitle as="h1" className="text-xl">Verificação em duas etapas</CardTitle>
          <CardDescription>
            {step === 'challenge' && 'Digite o código de 6 números do seu aplicativo autenticador para abrir o painel.'}
            {step === 'enroll' && 'Esta conta tem acesso administrativo ou financeiro. Para abrir o painel, é obrigatório proteger a conta com um aplicativo autenticador.'}
            {step === 'error' && 'Não foi possível verificar a segurança da conta.'}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {step === 'error' && (
            <Button className="w-full" onClick={() => status.refetch()}>
              Tentar novamente
            </Button>
          )}

          {step === 'enroll' && !enrollment && (
            <>
              <ol className="list-decimal pl-5 text-sm text-muted-foreground space-y-1">
                <li>Instale no celular um aplicativo autenticador (Google Authenticator, Microsoft Authenticator ou Authy).</li>
                <li>Toque em “Configurar agora” e leia o QR Code com o aplicativo.</li>
                <li>Digite o código de 6 números que o aplicativo mostrar.</li>
              </ol>
              <Button className="w-full" onClick={startEnrollment} disabled={busy}>
                {busy ? 'Preparando...' : 'Configurar agora'}
              </Button>
            </>
          )}

          {step === 'enroll' && enrollment && (
            <div className="space-y-3 text-center">
              <div className="inline-block rounded-md bg-white p-3">
                <QRCodeSVG value={enrollment.uri} size={184} title="QR Code para o aplicativo autenticador" />
              </div>
              <p className="text-sm text-muted-foreground">
                Não consegue ler o QR Code? Digite esta chave no aplicativo:
              </p>
              <p className="font-mono text-sm break-all select-all rounded-md border border-border px-3 py-2">
                {enrollment.secret}
              </p>
            </div>
          )}

          {showCodeForm && (
            <form onSubmit={submitCode} className="space-y-3" noValidate>
              <div className="space-y-2">
                <Label htmlFor={codeId}>Código de 6 números</Label>
                <Input
                  id={codeId}
                  value={code}
                  onChange={(e) => setCode(normalizeMfaCode(e.target.value))}
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  autoFocus
                  aria-invalid={!!error}
                  aria-describedby={error ? errorId : undefined}
                  className="text-center text-lg tracking-widest"
                />
              </div>
              <Button type="submit" className="w-full" disabled={busy}>
                {busy ? 'Conferindo...' : 'Confirmar código'}
              </Button>
            </form>
          )}

          {error && (
            <p id={errorId} role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}

          <Button variant="ghost" className="w-full" onClick={() => signOut()}>
            Sair da conta
          </Button>
        </CardContent>
      </Card>
    </main>
  );
};

export default StaffMfaGate;

import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Copy, QrCode, Check, Clock, RefreshCw } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { calculateBidBreakdown } from "@/utils/bidCalculations";
import { QRCodeSVG } from "qrcode.react";
import { usePixAnnouncement } from "@/hooks/usePixAnnouncement";

interface PixPaymentModalProps {
  open: boolean;
  onClose: () => void;
  paymentData: {
    paymentId: string;
    qrCode?: string;
    qrCodeBase64?: string;
    qrCodeUrl?: string;
    pixCopyPaste?: string;
  };
  packageInfo: {
    name: string;
    price: number;
    bidsCount: number;
  };
  purchaseId: string;
  onSuccess: () => void;
}

export const PixPaymentModal = ({ 
  open, 
  onClose, 
  paymentData, 
  packageInfo,
  purchaseId,
  onSuccess 
}: PixPaymentModalProps) => {
  const [copied, setCopied] = useState(false);
  const [checking, setChecking] = useState(false);
  const [paymentStatus, setPaymentStatus] = useState<'pending' | 'approved' | 'failed'>('pending');
  const { toast } = useToast();
  usePixAnnouncement(open, !!paymentData.pixCopyPaste, new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(packageInfo.price));

  // Real-time payment detection with dual strategy:
  // 1. Supabase realtime (works when webhook updates the DB - VeoPag)
  // 2. Edge Function polling via VPS (works for MagenPay)
  useEffect(() => {
    if (!open || !purchaseId || paymentStatus !== 'pending') return;

    console.log('🔗 Setting up payment detection for purchase:', purchaseId);

    // Strategy 1: Supabase realtime subscription (for VeoPag webhook flow)
    const channel = supabase
      .channel(`payment-status-${purchaseId}`, {
        config: {
          broadcast: { self: true }
        }
      })
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'bid_purchases',
          filter: `id=eq.${purchaseId}`
        },
        (payload) => {
          console.log('💰 Payment status updated via realtime:', payload);
          
          const newStatus = payload.new?.payment_status;
          const oldStatus = payload.old?.payment_status;
          
          console.log(`Status change: ${oldStatus} -> ${newStatus}`);
          
          if (newStatus === 'completed' && oldStatus === 'pending') {
            console.log('✅ Payment approved! Updating UI...');
            setPaymentStatus('approved');
            toast({
              title: "Pagamento aprovado automaticamente! 🎉",
              description: "Seus lances foram adicionados à sua conta.",
              variant: "default"
            });
            
            setTimeout(() => {
              onSuccess();
              onClose();
            }, 2000);
          } else if (newStatus === 'failed') {
            setPaymentStatus('failed');
            toast({
              title: "Pagamento rejeitado",
              description: "Tente novamente ou use outro método.",
              variant: "destructive"
            });
          }
        }
      )
      .subscribe((status) => {
        console.log('📡 Realtime subscription status:', status);
      });

    // Strategy 2: Poll via magen-check-status Edge Function (for MagenPay flow)
    // This also acts as a backup for VeoPag if realtime fails
    const txId = paymentData.paymentId;
    const pollingInterval = setInterval(async () => {
      if (paymentStatus !== 'pending') {
        clearInterval(pollingInterval);
        return;
      }

      try {
        console.log('🔍 Polling payment status via Edge Function...');
        const { data, error } = await supabase.functions.invoke('magen-check-status', {
          body: { txId, purchaseId }
        });

        if (error) {
          console.error('Polling error:', error);
          return;
        }

        console.log('📨 Polling response:', data);

        if (data?.status === 'paid') {
          console.log('✅ Payment confirmed via polling!');
          setPaymentStatus('approved');
          toast({
            title: "Pagamento aprovado! 🎉",
            description: "Seus lances foram adicionados à sua conta.",
            variant: "default"
          });
          
          setTimeout(() => {
            onSuccess();
            onClose();
          }, 2000);
        }
      } catch (error) {
        console.error('Polling error:', error);
      }
    }, 5000);

    // Safety timeout (5 minutes)
    const timeoutId = setTimeout(() => {
      console.log('⏰ Payment timeout reached');
      toast({
        title: "Tempo limite excedido",
        description: "Use o botão 'Já fiz o pagamento' se o pagamento foi efetuado.",
        variant: "default"
      });
    }, 5 * 60 * 1000);

    return () => {
      console.log('🔌 Cleaning up payment detection');
      supabase.removeChannel(channel);
      clearInterval(pollingInterval);
      clearTimeout(timeoutId);
    };
  }, [open, purchaseId, paymentStatus, onSuccess, onClose, toast, paymentData.paymentId]);

  const copyToClipboard = () => {
    if (paymentData.pixCopyPaste) {
      navigator.clipboard.writeText(paymentData.pixCopyPaste);
      setCopied(true);
      toast({
        title: "Código PIX copiado!",
        description: "Cole no seu banco para fazer o pagamento.",
        variant: "default"
      });
      setTimeout(() => setCopied(false), 3000);
    }
  };

  const checkPaymentStatus = async () => {
    setChecking(true);
    try {
      const txId = paymentData.paymentId;
      const { data, error } = await supabase.functions.invoke('magen-check-status', {
        body: { txId, purchaseId }
      });

      if (error) {
        console.error('Error checking payment:', error);
        toast({
          title: "Erro ao verificar",
          description: "Tente novamente em alguns segundos.",
          variant: "destructive"
        });
        return;
      }

      if (data?.status === 'paid') {
        setPaymentStatus('approved');
        toast({
          title: "Pagamento aprovado! 🎉",
          description: "Seus lances foram adicionados à sua conta.",
          variant: "default"
        });
        setTimeout(() => {
          onSuccess();
          onClose();
        }, 2000);
      } else {
        toast({
          title: "Pagamento ainda não confirmado",
          description: "Aguarde alguns instantes após o pagamento.",
          variant: "default"
        });
      }
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setChecking(false);
    }
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(price);
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="text-center">Pagamento PIX</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Package Info */}
          <Card className="p-4">
            <div className="text-center space-y-2">
              <h3 className="font-semibold">{packageInfo.name}</h3>
              <p className="text-2xl font-bold text-primary">{formatPrice(packageInfo.price)}</p>
              <div className="space-y-1">
                {(() => {
                  const baseBids = Math.floor(packageInfo.price);
                  const bonusBids = Math.max(0, packageInfo.bidsCount - baseBids);
                  return (
                    <>
                      <Badge variant="secondary" className="text-xs">
                        {packageInfo.bidsCount} lances inclusos
                      </Badge>
                      <p className="text-xs text-muted-foreground">
                        {baseBids} base + {bonusBids} bônus
                      </p>
                    </>
                  );
                })()}
              </div>
            </div>
          </Card>

          {/* Payment Status */}
          {paymentStatus === 'pending' && (
            <div className="text-center space-y-4">
              <div className="flex items-center justify-center gap-2 text-orange-600">
                <Clock className="w-5 h-5" />
                <span>Aguardando pagamento</span>
              </div>
              
              <div className="text-xs text-muted-foreground bg-muted/50 rounded-lg p-2">
                💡 O pagamento será detectado automaticamente
              </div>
              
              {/* QR Code */}
              {(paymentData.pixCopyPaste || paymentData.qrCodeBase64 || paymentData.qrCodeUrl) && (
                <div className="space-y-2">
                  <div className="flex items-center justify-center gap-2">
                    <QrCode className="w-5 h-5" />
                    <span className="font-medium">Escaneie o QR Code</span>
                  </div>
                  <div className="flex justify-center">
                    {paymentData.pixCopyPaste && !paymentData.qrCodeBase64 && !paymentData.qrCodeUrl ? (
                      <QRCodeSVG value={paymentData.pixCopyPaste} size={192} role="img" aria-label="QR Code PIX para pagamento" />
                    ) : (
                      <img 
                        src={paymentData.qrCodeUrl || `data:image/png;base64,${paymentData.qrCodeBase64}`}
                        alt="QR Code PIX"
                        className="w-48 h-48 border rounded"
                      />
                    )}
                  </div>
                </div>
              )}

              {/* PIX Copy/Paste */}
              {paymentData.pixCopyPaste && (
                <div className="space-y-2">
                  <p className="text-sm text-muted-foreground text-center">
                    Ou copie o código PIX
                  </p>
                  <Button
                    onClick={copyToClipboard}
                    variant="outline"
                    className="w-full"
                    disabled={copied}
                  >
                    {copied ? (
                      <>
                        <Check className="w-4 h-4 mr-2" />
                        Copiado!
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4 mr-2" />
                        Copiar código PIX
                      </>
                    )}
                  </Button>
                </div>
              )}

              {/* Check Payment Button */}
              <Button
                onClick={checkPaymentStatus}
                disabled={checking}
                className="w-full"
              >
                {checking ? (
                  <>
                    <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                    Verificando...
                  </>
                ) : (
                  'Já fiz o pagamento'
                )}
              </Button>
            </div>
          )}

          {paymentStatus === 'approved' && (
            <div className="text-center space-y-4">
              <div className="text-green-600">
                <Check className="w-12 h-12 mx-auto mb-2" />
                <p className="font-semibold">Pagamento aprovado!</p>
                <p className="text-sm">Seus lances foram adicionados à sua conta.</p>
              </div>
            </div>
          )}

          {paymentStatus === 'failed' && (
            <div className="text-center space-y-4">
              <div className="text-red-600">
                <p className="font-semibold">Pagamento não aprovado</p>
                <p className="text-sm">Tente novamente ou entre em contato conosco.</p>
              </div>
              <Button onClick={onClose} variant="outline" className="w-full">
                Fechar
              </Button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};
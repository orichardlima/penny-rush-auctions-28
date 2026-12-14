import { Accessibility, Keyboard, MonitorSpeaker, Settings2, ShieldCheck } from "lucide-react";
import { Link } from "react-router-dom";
import { AccessibilityMenu } from "@/components/AccessibilityMenu";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { SEOHead } from "@/components/SEOHead";

const Acessibilidade = () => {
  return (
    <div className="min-h-screen bg-background flex flex-col">
      <SEOHead
        title="Central de Acessibilidade"
        description="Conheça os recursos de acessibilidade do Show de Lances e configure preferências visuais e de navegação neste aparelho."
      />
      <Header />

      <main className="flex-1 py-10 sm:py-14">
        <div className="container mx-auto px-4 max-w-4xl">
          <header className="mb-10 text-center">
            <Accessibility className="h-12 w-12 mx-auto mb-4 text-primary" aria-hidden="true" />
            <h1 className="text-3xl sm:text-4xl font-bold mb-4">Central de Acessibilidade</h1>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              Recursos para navegar, ler e participar com mais autonomia, usando teclado, leitores de tela ou as preferências do seu aparelho.
            </p>
          </header>

          <div className="space-y-8">
            <section aria-labelledby="recursos-acessibilidade">
              <h2 id="recursos-acessibilidade" className="text-2xl font-semibold mb-4">Recursos disponíveis</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <article className="rounded-lg border bg-card p-5">
                  <Keyboard className="h-6 w-6 mb-3 text-primary" aria-hidden="true" />
                  <h3 className="text-lg font-semibold mb-2">Navegação por teclado</h3>
                  <p className="text-muted-foreground">
                    Use Tab para avançar, Shift + Tab para voltar, Enter ou Espaço para ativar controles e Esc para fechar janelas. O link “Pular para o conteúdo” aparece no início da navegação.
                  </p>
                </article>
                <article className="rounded-lg border bg-card p-5">
                  <MonitorSpeaker className="h-6 w-6 mb-3 text-primary" aria-hidden="true" />
                  <h3 className="text-lg font-semibold mb-2">Leitores de tela</h3>
                  <p className="text-muted-foreground">
                    Botões, campos, erros e resultados possuem nomes e descrições. Nos leilões, os avisos priorizam seu lance, a perda da liderança e o encerramento, sem narrar o cronômetro a cada segundo.
                  </p>
                </article>
                <article className="rounded-lg border bg-card p-5">
                  <Settings2 className="h-6 w-6 mb-3 text-primary" aria-hidden="true" />
                  <h3 className="text-lg font-semibold mb-2">Preferências opcionais</h3>
                  <p className="text-muted-foreground">
                    Texto maior, alto contraste, redução de animações e o atalho L ficam desligados por padrão. Você pode ativar ou desativar cada opção; as escolhas são salvas somente neste aparelho.
                  </p>
                </article>
                <article className="rounded-lg border bg-card p-5">
                  <ShieldCheck className="h-6 w-6 mb-3 text-primary" aria-hidden="true" />
                  <h3 className="text-lg font-semibold mb-2">Preferências do aparelho</h3>
                  <p className="text-muted-foreground">
                    Quando “reduzir movimento” está ativado no sistema do aparelho, as animações são reduzidas automaticamente, mesmo sem ligar a opção do site.
                  </p>
                </article>
              </div>
            </section>

            <section aria-labelledby="configurar-acessibilidade" className="rounded-lg border bg-muted/30 p-6">
              <h2 id="configurar-acessibilidade" className="text-2xl font-semibold mb-3">Configurar neste aparelho</h2>
              <p className="text-muted-foreground mb-4">
                Abra as opções para escolher o que facilita sua navegação. Nenhuma opção opcional é ativada sem sua escolha.
              </p>
              <AccessibilityMenu />
            </section>

            <section aria-labelledby="atalho-leilao">
              <h2 id="atalho-leilao" className="text-2xl font-semibold mb-3">Resumo do leilão com a tecla L</h2>
              <p className="text-muted-foreground">
                O atalho é desligado por padrão e pode ser ligado ou desligado nas opções acima. Depois de ativado, coloque o foco em um leilão e pressione L para ouvir o resumo. Ele não dá lances, não repete anúncios enquanto a tecla estiver pressionada e não interfere em campos de texto ou áreas de edição.
              </p>
            </section>

            <section aria-labelledby="limitacoes-acessibilidade">
              <h2 id="limitacoes-acessibilidade" className="text-2xl font-semibold mb-3">Revisão e limitações</h2>
              <p className="text-muted-foreground">
                As telas foram revisadas com verificações automáticas e testes de teclado. Isso não representa certificação integral: a validação com pessoas usuárias de NVDA, VoiceOver e TalkBack continua sendo necessária. Problemas encontrados nesses testes serão avaliados e corrigidos.
              </p>
            </section>

            <section aria-labelledby="contato-acessibilidade">
              <h2 id="contato-acessibilidade" className="text-2xl font-semibold mb-3">Encontrou uma dificuldade?</h2>
              <p className="text-muted-foreground">
                Conte qual página, aparelho, navegador ou leitor de tela você usou e o que tentou fazer. Não envie senhas, códigos de autenticação, CPF, chave PIX ou código de pagamento.
              </p>
              <Link to="/contato" className="inline-flex mt-4 text-primary underline underline-offset-4">
                Falar com o suporte
              </Link>
            </section>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default Acessibilidade;

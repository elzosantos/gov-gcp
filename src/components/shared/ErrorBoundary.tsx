import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';

export class ErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean }> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Cloud Space render error', error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <main className="flex min-h-screen items-center justify-center bg-background p-6">
          <section className="max-w-md text-center">
            <AlertTriangle className="mx-auto h-10 w-10 text-status-risco-critico" />
            <h1 className="mt-4 text-xl font-semibold">Não foi possível carregar esta visão</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Ocorreu uma falha inesperada na interface. Seus dados simulados não foram alterados.
            </p>
            <Button className="mt-5" onClick={() => window.location.assign('/')}>
              Voltar à Visão Executiva
            </Button>
          </section>
        </main>
      );
    }
    return this.props.children;
  }
}

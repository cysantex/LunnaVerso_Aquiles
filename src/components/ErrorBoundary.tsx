import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): State {
    let friendly = 'Ocorreu um erro inesperado ao carregar o portal.';
    try {
      const parsed = JSON.parse(error.message) as { error?: string; operationType?: string };
      if (parsed.error?.toLowerCase().includes('permission')) {
        friendly = 'Permissão insuficiente para esta operação no banco de dados.';
      } else if (parsed.error) {
        friendly = parsed.error;
      }
    } catch {
      if (error.message) {
        friendly = error.message;
      }
    }
    return { hasError: true, message: friendly };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Portal ErrorBoundary:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          className="min-h-screen flex items-center justify-center p-6"
          style={{ backgroundColor: 'var(--portal-bg)', color: 'var(--portal-text)' }}
        >
          <div
            className="max-w-md w-full p-8 border"
            style={{
              backgroundColor: 'var(--portal-surface)',
              borderColor: 'var(--portal-border)',
            }}
          >
            <h2 className="font-serif text-3xl mb-3">Algo interrompeu a leitura</h2>
            <p className="text-sm leading-relaxed mb-6" style={{ color: 'var(--portal-muted)' }}>
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 text-sm font-medium transition-opacity hover:opacity-90 cursor-pointer"
              style={{
                backgroundColor: 'var(--portal-accent)',
                color: 'var(--portal-accent-fg)',
              }}
            >
              Recarregar portal
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

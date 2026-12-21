import { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = {
    hasError: false,
    errorMessage: '',
  };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      errorMessage: error.message || 'Erro inesperado ao carregar o conteúdo.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      let friendly = 'Algo deu errado ao exibir esta área. Recarregue a página para tentar novamente.';
      if (this.state.errorMessage.includes('Quota exceeded')) {
        friendly = 'O limite diário gratuito de leituras ou gravações do banco de dados foi atingido.';
      } else if (this.state.errorMessage.includes('Missing or insufficient permissions')) {
        friendly = 'Sua conta não possui permissão para realizar esta ação.';
      }

      return (
        <div className="min-h-screen bg-[#070709] text-zinc-100 flex items-center justify-center p-6">
          <div className="max-w-md w-full border border-zinc-800 bg-[#101014] p-8">
            <h2 className="font-display text-2xl font-semibold tracking-tight text-white mb-3">
              Falha temporária
            </h2>
            <p className="text-sm text-zinc-400 leading-relaxed mb-6">{friendly}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 bg-red-600 hover:bg-red-700 text-white text-sm font-semibold transition-colors whitespace-nowrap"
            >
              Recarregar página
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

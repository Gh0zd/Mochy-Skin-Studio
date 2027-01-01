import React from 'react';
import { AlertTriangle, RotateCcw, Trash2 } from 'lucide-react';

const AUTOSAVE_KEY = 'mochy_studio_autosave_v1';

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Error inesperado en la interfaz.',
    };
  }

  componentDidCatch(error: Error): void {
    // Keep silent in production UI while ensuring state transitions cleanly
    if (import.meta.env.DEV) {
      console.error('Mochy Skin Studio ErrorBoundary:', error);
    }
  }

  private handleRetry = (): void => {
    this.setState({ hasError: false, message: '' });
  };

  private handleResetDraft = (): void => {
    try {
      window.localStorage.removeItem(AUTOSAVE_KEY);
    } catch {
      // ignore storage errors
    }
    window.location.reload();
  };

  render(): React.ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="min-h-[100dvh] w-full bg-[var(--studio-bg)] text-[var(--studio-text)] flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-[var(--studio-hover)] border border-[var(--studio-hairline)] rounded-[4px] p-5 space-y-4 shadow-2xl">
          <div className="flex items-start gap-3">
            <div className="p-2 rounded-[8px] bg-amber-500/15 border border-amber-500/40 text-amber-700 dark:text-amber-300 shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div className="space-y-1 min-w-0">
              <h1 className="text-sm font-semibold text-white">
                Ocurrió un error inesperado
              </h1>
              <p className="text-xs text-[var(--studio-text-secondary)] leading-relaxed">
                El editor encontró un problema al dibujar esta vista. Puedes intentar volver o reiniciar el borrador local a un lienzo limpio.
              </p>
            </div>
          </div>

          {this.state.message && (
            <div className="px-3 py-2 rounded-[6px] bg-[var(--studio-bg)] border border-[var(--studio-hairline)] text-[11px] font-mono text-[var(--studio-text)] break-words">
              {this.state.message}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={this.handleResetDraft}
              className="px-3 py-1.5 rounded-[6px] bg-[var(--studio-bg)] hover:bg-rose-50 dark:bg-rose-950/60 border border-[var(--studio-hairline)] hover:border-rose-500/50 text-xs text-[var(--studio-text)] hover:text-rose-800 dark:text-rose-200 flex items-center gap-1.5 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Reiniciar a lienzo limpio</span>
            </button>
            <button
              type="button"
              onClick={this.handleRetry}
              className="px-3.5 py-1.5 rounded-[6px] bg-[var(--studio-accent)] hover:bg-[var(--studio-accent)] text-xs font-medium text-white flex items-center gap-1.5 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reintentar</span>
            </button>
          </div>
        </div>
      </div>
    );
  }
}

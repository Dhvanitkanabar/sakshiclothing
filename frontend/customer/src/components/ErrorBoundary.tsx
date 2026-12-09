import { Component, ErrorInfo, ReactNode } from 'react';
import { AlertCircle, RefreshCw, Home } from 'lucide-react';

interface Props {
  children: ReactNode;
  fallbackTitle?: string;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('[Customer ErrorBoundary] Uncaught render error:', error, errorInfo);
  }

  private handleReload = () => {
    this.setState({ hasError: false, error: null });
    window.location.reload();
  };

  private handleGoHome = () => {
    this.setState({ hasError: false, error: null });
    window.location.href = '/';
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div
          className="min-h-[100dvh] bg-[#FAF8F5] text-[#111111] flex items-center justify-center p-5"
          style={{
            paddingTop: 'calc(var(--safe-top, 0px) + 1.5rem)',
            paddingBottom: 'calc(var(--safe-bottom, 0px) + 1.5rem)',
          }}
        >
          <div className="max-w-md w-full bg-white rounded-3xl border border-[#E8E5DF] shadow-xl p-6 sm:p-8 text-center space-y-5">
            <div className="w-14 h-14 rounded-full bg-[#FDF2F0] text-[#7B1E2B] flex items-center justify-center mx-auto border border-[#7B1E2B]/15">
              <AlertCircle className="w-7 h-7" />
            </div>

            <div className="space-y-2">
              <h2 className="font-serif text-xl sm:text-2xl font-medium text-[#111111]">
                {this.props.fallbackTitle || 'Something went wrong'}
              </h2>
              <p className="text-xs sm:text-sm text-[#5C5855] leading-relaxed">
                We encountered an unexpected display issue while loading this page. Your bag and account remain safe.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-1">
              <button
                type="button"
                onClick={this.handleReload}
                className="w-full sm:w-auto min-h-[44px] flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-[#7B1E2B] hover:bg-[#621721] text-white text-xs font-semibold uppercase tracking-wider shadow-sm transition-all"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Reload Page</span>
              </button>
              <button
                type="button"
                onClick={this.handleGoHome}
                className="w-full sm:w-auto min-h-[44px] flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-[#FAF8F5] border border-[#E8E5DF] text-[#111111] hover:border-[#7B1E2B] text-xs font-semibold uppercase tracking-wider transition-all"
              >
                <Home className="w-3.5 h-3.5" />
                <span>Return Home</span>
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;

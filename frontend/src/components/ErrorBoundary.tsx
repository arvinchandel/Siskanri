import { Component, type ErrorInfo, type ReactNode } from "react";

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: "" };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || "Unexpected UI error." };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("Siskanri UI ErrorBoundary:", error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-cream-100 flex items-center justify-center p-6">
          <div className="pixel-card bg-pastel-coral text-white max-w-md w-full p-6 space-y-4">
            <h1 className="font-display text-xl font-bold">UI RENDER INTERRUPTED</h1>
            <p className="font-mono text-xs bg-white text-ink border-2 border-ink rounded p-3">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="pixel-btn bg-pastel-yellow text-ink"
            >
              Reload Siskanri
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

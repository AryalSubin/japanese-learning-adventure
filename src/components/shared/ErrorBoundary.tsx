import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
  /** Shown above the error details. */
  title?: string;
  /** Resets the boundary when this key changes (e.g. route path). */
  resetKey?: string;
}

interface State {
  error: Error | null;
}

/** Contains rendering errors to one area so the rest of the app keeps working. */
export class ErrorBoundary extends Component<Props, State> {
  override state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  override componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('UI error', error, info.componentStack);
  }

  override componentDidUpdate(prev: Props) {
    if (prev.resetKey !== this.props.resetKey && this.state.error) this.setState({ error: null });
  }

  override render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="page">
        <div className="panel stack" role="alert">
          <h1>{this.props.title ?? 'This page ran into a problem'}</h1>
          <p className="text-soft">
            Your progress is saved in this browser and was not affected. Try again, or go back to the dashboard.
          </p>
          <pre className="sunk small" style={{ whiteSpace: 'pre-wrap', margin: 0 }}>
            {this.state.error.message}
          </pre>
          <div className="row">
            <button type="button" className="btn btn-primary" onClick={() => this.setState({ error: null })}>
              Try again
            </button>
            <a className="btn btn-secondary" href="/">
              Go to dashboard
            </a>
          </div>
        </div>
      </div>
    );
  }
}

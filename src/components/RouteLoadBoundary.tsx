import { Component, type ErrorInfo, type ReactNode } from 'react';
import { Link } from 'react-router-dom';

interface RouteLoadBoundaryProps {
  pathname: string;
  children: ReactNode;
}

/** Recover visibly from failed route downloads, including stale chunks after a deployment. */
export class RouteLoadBoundary extends Component<RouteLoadBoundaryProps, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Journey screen could not be displayed:', error, info.componentStack);
  }

  componentDidUpdate(previous: RouteLoadBoundaryProps) {
    if (this.state.failed && previous.pathname !== this.props.pathname) this.setState({ failed: false });
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <main className="flex min-h-dvh flex-col items-center justify-center gap-6 px-6 text-center">
        <h1 className="font-display text-3xl text-parchment-soft">This stop could not be loaded.</h1>
        <p role="alert" className="max-w-md text-parchment/70">Check your connection, then reload to get the latest journey files. Your saved progress will not be reset.</p>
        <button type="button" className="btn-primary" onClick={() => window.location.reload()}>Reload journey</button>
        <Link to="/" className="btn-ghost">Return to the platform</Link>
      </main>
    );
  }
}

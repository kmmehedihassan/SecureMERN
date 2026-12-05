import { Component } from 'react';

export default class ErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error('UI error:', error, info.componentStack);
  }

  render() {
    if (!this.state.error) return this.props.children;
    const chunkError = /dynamically imported module|Loading chunk/i.test(this.state.error.message);
    return (
      <main className="mx-auto max-w-md px-4 py-24 text-center">
        <h1 className="text-xl font-semibold text-slate-900 dark:text-white">Something went wrong</h1>
        <p className="mt-2 text-sm text-slate-500">
          {chunkError ? 'A new version of the app is available.' : 'An unexpected error occurred. Reloading usually fixes it.'}
        </p>
        <button type="button" className="btn-primary mt-6" onClick={() => window.location.reload()}>Reload page</button>
      </main>
    );
  }
}

import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'An unexpected error occurred.',
    };
  }

  render() {
    if (this.state.hasError) {
      let friendly = 'Something went wrong while syncing with KONNECT.';
      try {
        const parsed = JSON.parse(this.state.message) as { error?: string };
        if (parsed?.error) {
          friendly = parsed.error.includes('Missing or insufficient permissions')
            ? 'Your session lacks permission for this action. Try signing back in.'
            : parsed.error;
        }
      } catch {
        if (this.state.message) friendly = this.state.message;
      }

      return (
        <div className="min-h-screen watery-bg flex items-center justify-center p-6 text-zinc-950 dark:text-zinc-50">
          <div className="max-w-md w-full rounded-3xl bg-white/95 dark:bg-zinc-900/95 border border-sky-200 dark:border-sky-900 p-7 text-center shadow-xl space-y-4">
            <h1 className="font-brand text-xl font-extrabold">KONNECT</h1>
            <p className="text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed">
              {friendly}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold cursor-pointer"
            >
              Reload KONNECT
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

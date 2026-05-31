"use client";

import { Component, type ErrorInfo, type ReactNode } from "react";

interface ErrorBoundaryProps {
  children: ReactNode;
  fallback?: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("ErrorBoundary caught:", error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) return this.props.fallback;
      return (
        <div className="flex min-h-dvh items-center justify-center bg-surface-1 p-8">
          <div className="max-w-md text-center">
            <div className="mx-auto mb-6 flex size-16 items-center justify-center rounded-[var(--radius-xl)] border border-[var(--border-color)] bg-surface-2 text-[var(--error)] shadow-[var(--shadow-xs)]">
              <svg width={30} height={30} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75}>
                <circle cx="12" cy="12" r="10" />
                <path d="M12 8v4M12 16h.01" />
              </svg>
            </div>
            <h1 className="font-display text-xl font-semibold tracking-tight text-fg">
              Something went wrong
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-fg-muted">
              An unexpected error occurred. Try refreshing the page.
            </p>
            <button
              type="button"
              onClick={() => { this.setState({ hasError: false, error: null }); window.location.reload(); }}
              className="mt-8 inline-flex h-11 items-center rounded-[var(--radius-lg)] bg-[var(--brand-primary)] px-5 text-sm font-medium text-white shadow-[var(--shadow-xs)] hover:bg-[var(--brand-hover)]"
            >
              Reload page
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

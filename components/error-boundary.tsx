'use client';

import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { useI18n } from '@/lib/i18n';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

function WorkspaceRecovery({ message, onReload }: { message: string; onReload: () => void }) {
  const { t } = useI18n();
  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-[var(--surface-deep)] text-[var(--text-primary)]">
      <div className="max-w-md w-full rounded-xl border border-[var(--surface-border)] bg-[var(--surface-raised)] p-6 space-y-4">
        <div className="flex items-center gap-3 text-[var(--status-error)]">
          <AlertTriangle className="w-5 h-5 shrink-0" />
          <h2 className="text-lg font-semibold">{t('Workspace recovery required')}</h2>
        </div>
        <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
          {message || t('An unexpected error occurred.')}
        </p>
        <button
          type="button"
          onClick={onReload}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold bg-[var(--brand-primary)] text-[var(--brand-ink)] hover:bg-[var(--brand-primary-hover)] transition-colors"
        >
          <RotateCcw className="w-4 h-4" />
          <span>{t('Reload workspace')}</span>
        </button>
      </div>
    </div>
  );
}

export class AcademyErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let readable = error.message || '';
    try {
      const parsed = JSON.parse(error.message);
      if (parsed?.error) {
        readable = `Data access error (${parsed.operationType || 'operation'}): ${parsed.error}`;
      }
    } catch {
      // Keep plain error message
    }
    return { hasError: true, message: readable };
  }

  render() {
    if (this.state.hasError) {
      return (
        <WorkspaceRecovery
          message={this.state.message}
          onReload={() => this.setState({ hasError: false, message: '' })}
        />
      );
    }
    return this.props.children;
  }
}

import { Component } from 'react';
import type { ErrorInfo, ReactNode } from 'react';

import { Alert } from './ui/Alert';
import { Button } from './ui/Button';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  error: Error | null;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  override state: ErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error };
  }

  override componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Unhandled UI error', error, info.componentStack);
  }

  private handleReset = (): void => {
    this.setState({ error: null });
  };

  override render(): ReactNode {
    const { error } = this.state;
    if (error !== null) {
      return (
        <div className="mx-auto flex min-h-screen max-w-xl items-center px-4">
          <Alert tone="danger" className="w-full" title="Something went wrong">
            <p>{error.message}</p>
            <Button className="mt-4" variant="secondary" onClick={this.handleReset}>
              Try again
            </Button>
          </Alert>
        </div>
      );
    }
    return this.props.children;
  }
}

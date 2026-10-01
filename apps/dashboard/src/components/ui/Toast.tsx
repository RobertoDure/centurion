import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';

import { cn } from '../../lib/cn';
import { Icon } from './Icon';
import type { IconName } from './Icon';

export type ToastVariant = 'success' | 'error' | 'info';

export interface ToastInput {
  title: string;
  description?: string;
  variant?: ToastVariant;
}

interface ToastMessage {
  id: number;
  title: string;
  description?: string;
  variant: ToastVariant;
}

interface ToastContextValue {
  toast: (input: ToastInput) => void;
}

const ToastContext = createContext<ToastContextValue | undefined>(undefined);

const VARIANTS: Record<ToastVariant, { panel: string; icon: IconName; iconClass: string }> = {
  success: {
    panel: 'border-success-200 bg-success-50 text-success-900',
    icon: 'check',
    iconClass: 'bg-success-100 text-success-700',
  },
  error: {
    panel: 'border-danger-200 bg-danger-50 text-danger-900',
    icon: 'alertCircle',
    iconClass: 'bg-danger-100 text-danger-700',
  },
  info: {
    panel: 'border-line bg-surface text-ink',
    icon: 'info',
    iconClass: 'bg-info-50 text-info-700',
  },
};

export function ToastProvider({ children }: { children: ReactNode }) {
  const [messages, setMessages] = useState<ToastMessage[]>([]);
  const counter = useRef(0);

  const toast = useCallback((input: ToastInput) => {
    counter.current += 1;
    const id = counter.current;
    const message: ToastMessage = {
      id,
      title: input.title,
      variant: input.variant ?? 'info',
      ...(input.description !== undefined ? { description: input.description } : {}),
    };
    setMessages((current) => [...current, message]);
    window.setTimeout(() => {
      setMessages((current) => current.filter((entry) => entry.id !== id));
    }, 5000);
  }, []);

  const value = useMemo(() => ({ toast }), [toast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="false"
        className="pointer-events-none fixed bottom-4 right-4 z-50 flex w-80 flex-col gap-2"
      >
        {messages.map((message) => {
          const style = VARIANTS[message.variant];
          return (
            <div
              key={message.id}
              role="status"
              className={cn(
                'pointer-events-auto flex items-start gap-3 rounded-card border px-4 py-3 shadow-raised',
                style.panel,
              )}
            >
              <span
                className={cn(
                  'grid h-6 w-6 shrink-0 place-items-center rounded-full',
                  style.iconClass,
                )}
              >
                <Icon name={style.icon} className="h-3.5 w-3.5" />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-semibold">{message.title}</p>
                {message.description !== undefined && (
                  <p className="mt-0.5 text-xs opacity-80">{message.description}</p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const context = useContext(ToastContext);
  if (context === undefined) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
}

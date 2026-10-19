import type { HTMLAttributes, ReactNode, ThHTMLAttributes } from 'react';

import { cn } from '../../lib/cn';

export interface TableProps {
  children: ReactNode;
  className?: string;
}

export function Table({ children, className }: TableProps) {
  return (
    <div className="overflow-hidden rounded-card border border-line bg-surface shadow-card">
      <div aria-hidden="true" className="bg-brand-gradient h-1 w-full" />
      <div className="overflow-x-auto">
        <table className={cn('min-w-full divide-y divide-line text-left text-sm', className)}>
          {children}
        </table>
      </div>
    </div>
  );
}

export function TableHead({ children }: { children: ReactNode }) {
  return <thead className="bg-navy-50/70">{children}</thead>;
}

export function TableBody({ children }: { children: ReactNode }) {
  return <tbody className="divide-y divide-line">{children}</tbody>;
}

export function TableRow({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <tr className={cn('align-top transition-colors hover:bg-brand-50/60', className)}>
      {children}
    </tr>
  );
}

export function TableHeaderCell({
  children,
  className,
  ...rest
}: ThHTMLAttributes<HTMLTableCellElement>) {
  return (
    <th
      scope="col"
      className={cn(
        'whitespace-nowrap px-4 py-3 text-xs font-semibold uppercase tracking-wide text-strong',
        className,
      )}
      {...rest}
    >
      {children}
    </th>
  );
}

export function TableCell({ children, className, ...rest }: HTMLAttributes<HTMLTableCellElement>) {
  return (
    <td className={cn('px-4 py-3 text-ink-muted', className)} {...rest}>
      {children}
    </td>
  );
}

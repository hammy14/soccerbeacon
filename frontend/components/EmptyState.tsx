import { ReactNode } from 'react';

interface EmptyStateProps {
  icon?: ReactNode;
  message: string;
  children?: ReactNode;
}

/** Shared empty-state block for lists with no data. */
export default function EmptyState({ icon = '⚽', message, children }: EmptyStateProps) {
  return (
    <div className="text-center py-12">
      <div className="text-4xl mb-3 text-gray-300 dark:text-gray-600">{icon}</div>
      <p className="text-gray-500 dark:text-gray-400">{message}</p>
      {children && <div className="mt-4 flex justify-center gap-3">{children}</div>}
    </div>
  );
}

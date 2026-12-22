import { Database } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface DataSourceBadgeProps {
  mode?: 'mock' | 'bff';
  className?: string;
}

export function DataSourceBadge({ mode = 'mock', className }: DataSourceBadgeProps) {
  const isMock = mode === 'mock';

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium',
        isMock
          ? 'border-status-subutilizado/40 bg-status-subutilizado/10 text-status-subutilizado'
          : 'border-status-em-uso/40 bg-status-em-uso/10 text-status-em-uso',
        className,
      )}
    >
      <Database className="h-3 w-3" />
      <span>{isMock ? 'Modo MVP • Dados Simulados' : 'Conectado • BFF BigQuery'}</span>
    </span>
  );
}

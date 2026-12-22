import type { LucideIcon } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';

export interface KpiCardProps {
  title: string;
  value: string;
  subtitle?: string;
  delta?: {
    value: string;
    tone: 'positive' | 'negative' | 'neutral';
  };
  icon?: LucideIcon;
  className?: string;
}

export function KpiCard({
  title,
  value,
  subtitle,
  delta,
  icon: Icon,
  className,
}: KpiCardProps) {
  return (
    <Card className={cn('transition-colors hover:border-primary/40', className)}>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
          {title}
        </CardTitle>
        {Icon && <Icon className="h-4 w-4 text-muted-foreground" />}
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold tracking-tight tabular-nums">{value}</div>
        {(subtitle || delta) && (
          <div className="mt-1.5 flex items-center gap-2 text-xs">
            {delta && (
              <span
                className={cn(
                  'font-medium tabular-nums',
                  delta.tone === 'positive' && 'text-status-em-uso',
                  delta.tone === 'negative' && 'text-status-risco-critico',
                  delta.tone === 'neutral' && 'text-muted-foreground',
                )}
              >
                {delta.value}
              </span>
            )}
            {subtitle && <span className="text-muted-foreground">{subtitle}</span>}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

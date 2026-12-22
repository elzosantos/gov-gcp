import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Ghost,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import type { ComponentType } from 'react';
import { GOVERNANCE_STATUS_META } from '@/engine/governanceEngine';
import { cn } from '@/lib/utils';
import type { GovernanceStatus } from '@/types';

const STATUS_STYLES: Record<
  GovernanceStatus,
  { badgeClass: string; Icon: ComponentType<{ className?: string }> }
> = {
  EM_USO: {
    badgeClass:
      'border-status-em-uso/30 bg-status-em-uso/15 text-status-em-uso',
    Icon: CheckCircle2,
  },
  SUBUTILIZADO: {
    badgeClass:
      'border-status-subutilizado/30 bg-status-subutilizado/15 text-status-subutilizado',
    Icon: AlertTriangle,
  },
  OCIOSO: {
    badgeClass:
      'border-status-ocioso/30 bg-status-ocioso/15 text-status-ocioso',
    Icon: Clock,
  },
  ORFAO: {
    badgeClass:
      'border-status-orfao/30 bg-status-orfao/15 text-status-orfao',
    Icon: Ghost,
  },
  RISCO_CRITICO: {
    badgeClass:
      'border-status-risco-critico/30 bg-status-risco-critico/15 text-status-risco-critico',
    Icon: ShieldAlert,
  },
  CANDIDATO_DESCOMISSIONAMENTO: {
    badgeClass:
      'border-status-descomissionamento/30 bg-status-descomissionamento/15 text-status-descomissionamento',
    Icon: Trash2,
  },
};

export interface StatusBadgeProps {
  status: GovernanceStatus;
  className?: string;
  showIcon?: boolean;
}

export function StatusBadge({ status, className, showIcon = true }: StatusBadgeProps) {
  const meta = GOVERNANCE_STATUS_META[status];
  const { badgeClass, Icon } = STATUS_STYLES[status];

  return (
    <span
      title={meta.description}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium',
        badgeClass,
        className,
      )}
    >
      {showIcon && <Icon className="h-3.5 w-3.5 shrink-0" />}
      <span>{meta.label}</span>
    </span>
  );
}

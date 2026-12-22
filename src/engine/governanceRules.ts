import type {
  GcpResourceBase,
  GovernanceAnnotation,
  GovernanceStatus,
} from '@/types';

export type RiskSeverity = 'CRITICO' | 'ALTO' | 'MEDIO' | 'BAIXO';

export const REQUIRED_LABELS = ['owner', 'env', 'cost_center', 'system'] as const;

export function getMissingRequiredLabels(labels: Record<string, string>): string[] {
  return REQUIRED_LABELS.filter((label) => !labels[label]?.trim()).map(String);
}

export function riskSeverityFromScore(score: number): RiskSeverity {
  if (score >= 80) return 'CRITICO';
  if (score >= 55) return 'ALTO';
  if (score >= 25) return 'MEDIO';
  return 'BAIXO';
}

export function clampScore(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}

export function createGovernanceAnnotation(
  resource: GcpResourceBase,
  options: {
    status?: GovernanceStatus;
    riskScore?: number;
    efficiencyScore?: number;
    estimatedCostUsd?: number;
    savingsUsd?: number;
    reasons?: string[];
    action?: string;
  } = {},
): GovernanceAnnotation {
  const missingRequiredLabels = getMissingRequiredLabels(resource.labels);
  const labelPenalty = missingRequiredLabels.length * 5;
  const riskScore = clampScore((options.riskScore ?? 0) + labelPenalty);
  const efficiencyScore = clampScore((options.efficiencyScore ?? 100) - missingRequiredLabels.length * 4);

  return {
    status: options.status ?? 'EM_USO',
    risk_score: riskScore,
    efficiency_score: efficiencyScore,
    risk_severity: riskSeverityFromScore(riskScore),
    missing_required_labels: missingRequiredLabels,
    estimated_monthly_cost_usd: options.estimatedCostUsd ?? 0,
    potential_monthly_savings_usd: options.savingsUsd ?? 0,
    finding_reasons: [
      ...(options.reasons ?? []),
      ...(missingRequiredLabels.length
        ? [`Labels obrigatórias ausentes: ${missingRequiredLabels.join(', ')}.`]
        : []),
    ],
    recommended_action: options.action ?? 'Nenhuma ação imediata necessária.',
  };
}

export function classifyComputeStatus(resource: {
  status?: string;
  avg_cpu_utilization_30d?: number;
  avg_memory_utilization_30d?: number;
  is_attached?: boolean;
  users?: string[];
}): { status: GovernanceStatus; reasons: string[]; savingsUsd: number } {
  if (resource.status === 'TERMINATED' || resource.status === 'SUSPENDED') {
    return {
      status: 'CANDIDATO_DESCOMISSIONAMENTO',
      reasons: ['Recurso parado há mais de 30 dias.'],
      savingsUsd: 35,
    };
  }
  if (resource.is_attached === false && (resource.users?.length ?? 0) === 0) {
    return {
      status: 'ORFAO',
      reasons: ['Disco desanexado e sem usuários associados.'],
      savingsUsd: 18,
    };
  }
  const cpu = resource.avg_cpu_utilization_30d ?? 100;
  const memory = resource.avg_memory_utilization_30d ?? 100;
  if (cpu < 5 && memory < 10) {
    return {
      status: 'OCIOSO',
      reasons: [`CPU média p95 de ${cpu.toFixed(1)}% nos últimos 30 dias.`],
      savingsUsd: 80,
    };
  }
  if (cpu < 20 || memory < 30) {
    return {
      status: 'SUBUTILIZADO',
      reasons: [`CPU/memória médias baixas: ${cpu.toFixed(1)}% / ${memory.toFixed(1)}%.`],
      savingsUsd: 45,
    };
  }
  return { status: 'EM_USO', reasons: [], savingsUsd: 0 };
}

export interface GovernanceScores {
  healthScore: number;
  finOpsScore: number;
  secOpsScore: number;
  taggingComplianceScore: number;
}

export function calculateAggregateScores(resources: GcpResourceBase[]): GovernanceScores {
  if (!resources.length) {
    return { healthScore: 100, finOpsScore: 100, secOpsScore: 100, taggingComplianceScore: 100 };
  }

  const annotations = resources
    .map((resource) => (resource as GcpResourceBase & { governance?: GovernanceAnnotation }).governance)
    .filter((annotation): annotation is GovernanceAnnotation => Boolean(annotation));

  const average = (values: number[]) =>
    values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 100;

  const efficiency = average(annotations.map((item) => item.efficiency_score));
  const risks = average(annotations.map((item) => item.risk_score));
  const totalSavings = annotations.reduce((sum, item) => sum + item.potential_monthly_savings_usd, 0);
  const compliant = resources.filter(
    (resource) => getMissingRequiredLabels(resource.labels).length === 0,
  ).length;

  return {
    healthScore: clampScore(efficiency),
    finOpsScore: clampScore(efficiency - Math.min(25, totalSavings / 100)),
    secOpsScore: clampScore(100 - risks),
    taggingComplianceScore: clampScore((compliant / resources.length) * 100),
  };
}

import type { GovernanceAnnotation, GovernanceStatus } from '@/types';

export interface GovernanceStatusMeta {
  status: GovernanceStatus;
  label: string;
  description: string;
  severityOrder: number;
}

export const GOVERNANCE_STATUS_META: Record<GovernanceStatus, GovernanceStatusMeta> = {
  EM_USO: {
    status: 'EM_USO',
    label: 'Em Uso',
    description: 'Recurso saudável, utilizado dentro dos parâmetros esperados e em conformidade.',
    severityOrder: 1,
  },
  SUBUTILIZADO: {
    status: 'SUBUTILIZADO',
    label: 'Subutilizado',
    description: 'Recurso ativo com baixa utilização de CPU/memória/tráfego; candidato a rightsizing.',
    severityOrder: 2,
  },
  OCIOSO: {
    status: 'OCIOSO',
    label: 'Ocioso',
    description: 'Recurso provisionado sem consumo significativo no período avaliado.',
    severityOrder: 3,
  },
  ORFAO: {
    status: 'ORFAO',
    label: 'Órfão',
    description: 'Recurso desanexado ou sem vínculo ativo (ex.: disco não montado, IP reservado sem uso).',
    severityOrder: 4,
  },
  CANDIDATO_DESCOMISSIONAMENTO: {
    status: 'CANDIDATO_DESCOMISSIONAMENTO',
    label: 'Descomissionamento',
    description: 'Recurso obsoleto, parado há longo período ou redundante, recomendado para remoção.',
    severityOrder: 5,
  },
  RISCO_CRITICO: {
    status: 'RISCO_CRITICO',
    label: 'Risco Crítico',
    description: 'Exposição severa de segurança, IAM permissivo ou falha crítica de conformidade.',
    severityOrder: 6,
  },
};

/**
 * Motor centralizado de governança (Fundação).
 * Na Etapa 2/3 receberá todas as regras FinOps & SecOps por tipo de recurso.
 */
export function createDefaultAnnotation(
  overrides: Partial<GovernanceAnnotation> = {},
): GovernanceAnnotation {
  return {
    status: 'EM_USO',
    risk_score: 0,
    efficiency_score: 100,
    risk_severity: 'BAIXO',
    missing_required_labels: [],
    estimated_monthly_cost_usd: 0,
    potential_monthly_savings_usd: 0,
    finding_reasons: [],
    recommended_action: 'Nenhuma ação imediata necessária.',
    ...overrides,
  };
}

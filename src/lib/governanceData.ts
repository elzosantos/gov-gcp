import type { GcpResourceBase, GovernanceAnnotation, GovernanceDatasetSnapshot, GovernanceStatus } from '@/types';

export type ResourceWithGovernance = GcpResourceBase & { governance: GovernanceAnnotation };

export const STATUS_LABELS: Record<GovernanceStatus, string> = {
  EM_USO: 'Em uso',
  SUBUTILIZADO: 'Subutilizado',
  OCIOSO: 'Ocioso',
  ORFAO: 'Órfão',
  CANDIDATO_DESCOMISSIONAMENTO: 'Descomissionamento',
  RISCO_CRITICO: 'Risco crítico',
};

export function getGovernedResources(snapshot: GovernanceDatasetSnapshot): ResourceWithGovernance[] {
  const ignored = new Set(['billingExport', 'syncStatus', 'budgets']);
  const resources: ResourceWithGovernance[] = [];
  Object.entries(snapshot).forEach(([key, value]) => {
    if (ignored.has(key) || !Array.isArray(value)) return;
    value.forEach((item) => {
      if (item && typeof item === 'object' && '_cq_id' in item && 'governance' in item && item.governance) {
        resources.push(item as ResourceWithGovernance);
      }
    });
  });
  return resources;
}

export function monthlyBilling(snapshot: GovernanceDatasetSnapshot) {
  const months = new Map<string, number>();
  snapshot.billingExport.forEach((record) => {
    const month = record.usage_start_date.slice(0, 7);
    months.set(month, (months.get(month) ?? 0) + record.net_cost_usd);
  });
  return [...months.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([month, cost]) => ({ month, cost }));
}

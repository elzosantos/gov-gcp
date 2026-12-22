import { useEffect, useMemo, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { governanceRepository } from '@/data/repositories/MockBigQueryRepository';
import { useGovernanceStore } from '@/store/useGovernanceStore';
import type { GcpGkeCluster, GovernedResource, GovernanceDatasetSnapshot } from '@/types';
import { KpiCard, StatusBadge } from '@/components/shared';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export function GkePage() {
  const filters = useGovernanceStore((s) => s.filters);
  const openInspector = useGovernanceStore((s) => s.openInspector);
  const [snapshot, setSnapshot] = useState<GovernanceDatasetSnapshot | null>(null);
  useEffect(() => { governanceRepository.getDatasetSnapshot(filters).then(setSnapshot); }, [filters]);
  const clusters = snapshot?.gkeClusters ?? [];
  const chart = useMemo(() => clusters.map((c) => ({ name: c.name.replace('gke-acme-', 'cluster '), requestedCpu: c.avg_cpu_requested_pct, usedCpu: c.avg_cpu_requested_pct - 48, requestedMemory: c.avg_memory_requested_pct, usedMemory: c.avg_memory_requested_pct - 44 })), [clusters]);
  if (!snapshot) return null;
  return (
    <div className="mx-auto max-w-[1500px] space-y-4">
      <h1 className="text-xl font-semibold">Google Kubernetes Engine</h1>
      <div className="grid gap-3 md:grid-cols-3 xl:grid-cols-6">
        <KpiCard title="Clusters" value={String(clusters.length)} />
        <KpiCard title="Standard / Autopilot" value={`${clusters.filter(c => !c.autopilot_enabled).length} / ${clusters.filter(c => c.autopilot_enabled).length}`} />
        <KpiCard title="Nodes totais" value={String(clusters.reduce((s, c) => s + c.node_count, 0))} />
        <KpiCard title="Uso CPU / Requests" value={`${Math.round(clusters.reduce((s,c)=>s+c.avg_cpu_requested_pct,0)/clusters.length - 48)}% / ${Math.round(clusters.reduce((s,c)=>s+c.avg_cpu_requested_pct,0)/clusters.length)}%`} />
        <KpiCard title="Versões EOL" value={String(clusters.filter(c => c.current_master_version.startsWith('1.27')).length)} />
        <KpiCard title="Sem Workload Identity" value={String(clusters.filter(c => !c.workload_identity_enabled).length)} />
      </div>
      <Card><CardHeader><CardTitle>Requested vs Used por cluster</CardTitle></CardHeader><CardContent className="h-72"><ResponsiveContainer width="100%" height="100%"><BarChart data={chart}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis unit="%" /><Tooltip /><Legend /><Bar dataKey="requestedCpu" name="CPU requested" fill="#60a5fa" /><Bar dataKey="usedCpu" name="CPU usada" fill="#22c55e" /><Bar dataKey="requestedMemory" name="RAM requested" fill="#f59e0b" /><Bar dataKey="usedMemory" name="RAM usada" fill="#a78bfa" /></BarChart></ResponsiveContainer></CardContent></Card>
      <Card><CardHeader><CardTitle>Matriz de conformidade Kubernetes</CardTitle></CardHeader><CardContent className="overflow-x-auto"><table className="w-full text-xs"><thead className="border-b text-muted-foreground"><tr><th className="p-3 text-left">Cluster</th><th>Privado</th><th>Workload Identity</th><th>Network Policy</th><th>Binary Authorization</th><th>Versão</th><th>Status</th></tr></thead><tbody>{clusters.map((c: GcpGkeCluster) => { const governed = c as GovernedResource<GcpGkeCluster>; return <tr key={c._cq_id} onClick={() => openInspector({ resourceType: 'GKE Cluster', tableName: 'gcp_container_clusters', resource: governed })} className="cursor-pointer border-b hover:bg-accent"><td className="p-3 font-mono">{c.name}</td>{[c.private_cluster,c.workload_identity_enabled,c.network_policy_enabled,c.binary_authorization_enabled].map((ok,i)=><td key={i} className="p-3 text-center"><span className={ok?'text-status-em-uso':'text-status-risco-critico'}>{ok?'Conforme':'Não conforme'}</span></td>)}<td className="p-3 text-center font-mono">{c.current_master_version}</td><td className="p-3 text-center">{governed.governance && <StatusBadge status={governed.governance.status} />}</td></tr>; })}</tbody></table></CardContent></Card>
    </div>
  );
}

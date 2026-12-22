import { useEffect, useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis } from 'recharts';
import { governanceRepository } from '@/data/repositories/MockBigQueryRepository';
import { useGovernanceStore } from '@/store/useGovernanceStore';
import type { GovernedResource, GcpSqlInstance, GovernanceDatasetSnapshot } from '@/types';
import { KpiCard, StatusBadge } from '@/components/shared';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export function SqlPage() {
  const filters = useGovernanceStore((s) => s.filters);
  const openInspector = useGovernanceStore((s) => s.openInspector);
  const [snapshot, setSnapshot] = useState<GovernanceDatasetSnapshot | null>(null);
  useEffect(() => { governanceRepository.getDatasetSnapshot(filters).then(setSnapshot); }, [filters]);
  if (!snapshot) return null;
  const rows = snapshot.sqlInstances;
  const engines = rows.reduce<Record<string, number>>((acc, r) => {
    const engine = r.database_version.startsWith('POSTGRES') ? 'PostgreSQL' : r.database_version.startsWith('MYSQL') ? 'MySQL' : 'SQL Server';
    acc[engine]=(acc[engine]??0)+1; return acc;
  }, {});
  return (
    <div className="mx-auto max-w-[1500px] space-y-4">
      <h1 className="text-xl font-semibold">Cloud SQL</h1>
      <div className="grid gap-3 md:grid-cols-3 xl:grid-cols-7">
        <KpiCard title="Instâncias" value={String(rows.length)} />
        <KpiCard title="Storage" value={`${rows.reduce((s,r)=>s+r.storage_size_gb,0)} GB`} />
        <KpiCard title="Custo estimado" value={`US$ ${rows.reduce((s,r)=>s+(((r as GovernedResource<GcpSqlInstance>).governance?.estimated_monthly_cost_usd) ?? 0),0).toFixed(0)}`} />
        <KpiCard title="IP público" value={String(rows.filter(r=>r.has_public_ip).length)} />
        <KpiCard title="Sem HA" value={String(rows.filter(r=>r.availability_type==='ZONAL').length)} />
        <KpiCard title="Sem Backup/PITR" value={String(rows.filter(r=>!r.backup_enabled).length)} />
        <KpiCard title="Subutilizadas" value={String(rows.filter(r=>r.avg_cpu_utilization_30d<5).length)} />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card><CardHeader><CardTitle>Distribuição por engine</CardTitle></CardHeader><CardContent className="h-72"><ResponsiveContainer width="100%" height="100%"><BarChart data={Object.entries(engines).map(([name,value])=>({name,value}))}><CartesianGrid strokeDasharray="3 3"/><XAxis dataKey="name"/><YAxis/><Tooltip/><Bar dataKey="value" fill="#60a5fa"/></BarChart></ResponsiveContainer></CardContent></Card>
        <Card><CardHeader><CardTitle>CPU vs conexões ativas</CardTitle></CardHeader><CardContent className="h-72"><ResponsiveContainer width="100%" height="100%"><ScatterChart><CartesianGrid/><XAxis dataKey="cpu" name="CPU" unit="%"/><YAxis dataKey="connections" name="Conexões"/><Tooltip/><Scatter data={rows.map(r=>({cpu:r.avg_cpu_utilization_30d,connections:r.active_connections_avg_30d,name:r.name}))} fill="#f97316"/></ScatterChart></ResponsiveContainer></CardContent></Card>
      </div>
      <Card><CardHeader><CardTitle>Instâncias Cloud SQL</CardTitle></CardHeader><CardContent className="overflow-x-auto p-0"><table className="w-full text-xs"><thead className="border-b text-muted-foreground"><tr><th className="p-3 text-left">Instância</th><th>Engine</th><th>HA</th><th>CPU</th><th>Conexões</th><th>Riscos</th><th>Status</th></tr></thead><tbody>{rows.map(r=>{const governed=r as GovernedResource<GcpSqlInstance>;const risks=[r.has_public_ip&&r.authorized_networks.includes('0.0.0.0/0')?'IP público + 0.0.0.0/0':'',!r.require_ssl?'SSL não obrigatório':'',!r.backup_enabled?'Sem PITR':''].filter(Boolean);return <tr key={r._cq_id} onClick={()=>openInspector({resourceType:'Cloud SQL',tableName:'gcp_sql_instances',resource:governed})} className="cursor-pointer border-b hover:bg-accent"><td className="p-3 font-mono">{r.name}</td><td className="p-3 text-center">{r.database_version}</td><td className="p-3 text-center">{r.availability_type}</td><td className="p-3 text-center tabular-nums">{r.avg_cpu_utilization_30d}%</td><td className="p-3 text-center tabular-nums">{r.active_connections_avg_30d}</td><td className="p-3">{risks.map(x=><span key={x} className="mr-1 inline-block rounded bg-status-risco-critico/15 px-2 py-1 text-status-risco-critico">{x}</span>)}</td><td className="p-3 text-center">{governed.governance&&<StatusBadge status={governed.governance.status}/>}</td></tr>})}</tbody></table></CardContent></Card>
    </div>
  );
}

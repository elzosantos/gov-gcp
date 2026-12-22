import { useEffect, useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { governanceRepository } from '@/data/repositories/MockBigQueryRepository';
import { useGovernanceStore } from '@/store/useGovernanceStore';
import type { GcpStorageBucket, GovernedResource, GovernanceDatasetSnapshot } from '@/types';
import { KpiCard, StatusBadge } from '@/components/shared';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export function StoragePage() {
  const filters = useGovernanceStore((s) => s.filters);
  const openInspector = useGovernanceStore((s) => s.openInspector);
  const [snapshot, setSnapshot] = useState<GovernanceDatasetSnapshot | null>(null);
  useEffect(() => { governanceRepository.getDatasetSnapshot(filters).then(setSnapshot); }, [filters]);
  if (!snapshot) return null;
  const buckets = snapshot.storageBuckets;
  const volume = buckets.reduce((s,b)=>s+b.size_gb,0);
  const classes = ['STANDARD','NEARLINE','COLDLINE','ARCHIVE'].map(name=>({name,value:buckets.filter(b=>b.storage_class===name).reduce((s,b)=>s+b.size_gb,0)}));
  return (
    <div className="mx-auto max-w-[1500px] space-y-4">
      <h1 className="text-xl font-semibold">Cloud Storage</h1>
      <div className="grid gap-3 md:grid-cols-3 xl:grid-cols-6">
        <KpiCard title="Volume total" value={`${(volume/1024).toFixed(1)} TB`} />
        <KpiCard title="Buckets" value={String(buckets.length)} />
        <KpiCard title="Buckets públicos" value={String(buckets.filter(b=>b.is_publicly_accessible).length)} />
        <KpiCard title="Sem Lifecycle" value={String(buckets.filter(b=>b.lifecycle_rules_count===0).length)} />
        <KpiCard title="Sem UBLA" value={String(buckets.filter(b=>!b.uniform_bucket_level_access).length)} />
        <KpiCard title="Standard frios" value={String(buckets.filter(b=>b.storage_class==='STANDARD' && b.lifecycle_rules_count===0).length)} />
      </div>
      <Card><CardHeader><CardTitle>Volume por Storage Class</CardTitle></CardHeader><CardContent className="h-72"><ResponsiveContainer width="100%" height="100%"><BarChart data={classes}><CartesianGrid strokeDasharray="3 3"/><XAxis dataKey="name"/><YAxis/><Tooltip/><Bar dataKey="value" name="GB" fill="#60a5fa"/></BarChart></ResponsiveContainer></CardContent></Card>
      <Card><CardHeader><CardTitle>Buckets Cloud Storage</CardTitle></CardHeader><CardContent className="overflow-x-auto p-0"><table className="w-full text-xs"><thead className="border-b text-muted-foreground"><tr><th className="p-3 text-left">Bucket</th><th>Projeto</th><th>Classe</th><th>Volume</th><th>Lifecycle</th><th>UBLA</th><th>Último acesso estimado</th><th>Economia mensal</th><th>Status</th></tr></thead><tbody>{buckets.map(b=>{const governed=b as GovernedResource<GcpStorageBucket>;const cold=b.storage_class==='STANDARD' && b.lifecycle_rules_count===0;const savings=cold?b.size_gb*0.012:0;return <tr key={b._cq_id} onClick={()=>openInspector({resourceType:'Cloud Storage Bucket',tableName:'gcp_storage_buckets',resource:governed})} className="cursor-pointer border-b hover:bg-accent"><td className="p-3 font-mono">{b.name}</td><td className="p-3 text-center font-mono">{b.project_id}</td><td className="p-3 text-center">{b.storage_class}</td><td className="p-3 text-center tabular-nums">{b.size_gb} GB</td><td className="p-3 text-center">{b.lifecycle_rules_count?`${b.lifecycle_rules_count} regra(s)`:'Ausente'}</td><td className="p-3 text-center">{b.uniform_bucket_level_access?'Ativo':'Ausente'}</td><td className="p-3 text-center">{cold?'>90 dias':'<90 dias'}</td><td className="p-3 text-center font-semibold text-status-em-uso tabular-nums">US$ {savings.toFixed(2)}</td><td className="p-3 text-center">{governed.governance&&<StatusBadge status={governed.governance.status}/>}</td></tr>})}</tbody></table></CardContent></Card>
    </div>
  );
}

import { useEffect, useMemo, useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis } from 'recharts';
import { governanceRepository } from '@/data/repositories/MockBigQueryRepository';
import { useGovernanceStore } from '@/store/useGovernanceStore';
import type { GovernanceDatasetSnapshot } from '@/types';
import type { GovernedResource } from '@/types';
import { KpiCard, StatusBadge } from '@/components/shared';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export function ComputePage() {
  const filters = useGovernanceStore((s) => s.filters);
  const openInspector = useGovernanceStore((s) => s.openInspector);
  const [snapshot, setSnapshot] = useState<GovernanceDatasetSnapshot | null>(null);
  const [tab, setTab] = useState('VMs');
  const [chip, setChip] = useState('');
  useEffect(() => { governanceRepository.getDatasetSnapshot(filters).then(setSnapshot); }, [filters]);
  const rows = useMemo(() => {
    if (!snapshot) return [];
    let data: Array<Record<string, unknown>> = tab === 'VMs'
      ? snapshot.computeInstances as unknown as Array<Record<string, unknown>>
      : tab === 'Discos & Snapshots'
        ? [...snapshot.computeDisks, ...snapshot.computeSnapshots] as unknown as Array<Record<string, unknown>>
        : tab === 'IPs'
          ? snapshot.computeAddresses as unknown as Array<Record<string, unknown>>
          : [...snapshot.cloudRunServices, ...snapshot.cloudFunctions] as unknown as Array<Record<string, unknown>>;
    if (chip === 'CPU abaixo de 5%') data = data.filter((x) => 'avg_cpu_utilization_30d' in x && Number(x.avg_cpu_utilization_30d) < 5);
    if (chip === 'Com IP Público') data = data.filter((x) => 'has_public_ip' in x && x.has_public_ip);
    if (chip === 'Spot') data = data.filter((x) => 'is_spot' in x && x.is_spot);
    if (chip === 'Órfãos') data = data.filter((x) => {
      const governance = x.governance as { status?: string } | undefined;
      return governance?.status === 'ORFAO';
    });
    if (chip === 'Sem tráfego 30d') data = data.filter((x) => ('requests_30d' in x && Number(x.requests_30d) === 0) || ('invocations_30d' in x && Number(x.invocations_30d) === 0));
    return data;
  }, [snapshot, tab, chip]);

  if (!snapshot) return null;
  const vms = snapshot.computeInstances;
  const machineFamilies = vms.reduce<Record<string, number>>((acc, vm) => {
    const family = vm.machine_type.split('-')[0] ?? vm.machine_type;
    acc[family] = (acc[family] ?? 0) + 1; return acc;
  }, {});
  const orphanGb = snapshot.computeDisks.filter((d) => !d.is_attached).reduce((s, d) => s + d.size_gb, 0);

  return (
    <div className="mx-auto max-w-[1500px] space-y-4">
      <h1 className="text-xl font-semibold">Compute & Serverless</h1>
      <div className="flex flex-wrap gap-2">
        {['VMs', 'Discos & Snapshots', 'IPs', 'Cloud Run & Functions'].map((x) => <button key={x} onClick={() => setTab(x)} className={`rounded-md border px-3 py-1.5 text-xs ${tab === x ? 'border-primary bg-primary/10 text-primary' : 'text-muted-foreground'}`}>{x}</button>)}
      </div>
      <div className="grid gap-3 md:grid-cols-3 xl:grid-cols-7">
        <KpiCard title="vCPU / RAM" value={`${vms.reduce((s, v) => s + v.vcpus, 0)} / ${vms.reduce((s, v) => s + v.memory_gb, 0)} GB`} />
        <KpiCard title="Running / Terminated" value={`${vms.filter(v => v.status === 'RUNNING').length} / ${vms.filter(v => v.status === 'TERMINATED').length}`} />
        <KpiCard title="Spot / On-Demand" value={`${vms.filter(v => v.is_spot).length} / ${vms.filter(v => !v.is_spot).length}`} />
        <KpiCard title="Discos órfãos" value={`${orphanGb} GB`} />
        <KpiCard title="Snapshots >180d" value={String(snapshot.computeSnapshots.filter(s => s.creation_timestamp < '2026-06-01').length)} />
        <KpiCard title="IPs não associados" value={String(snapshot.computeAddresses.filter(a => a.status === 'RESERVED').length)} />
        <KpiCard title="Cloud Run sem tráfego" value={String(snapshot.cloudRunServices.filter(r => r.requests_30d === 0).length)} />
      </div>
      <div className="flex flex-wrap gap-2">{['CPU abaixo de 5%', 'Com IP Público', 'Spot', 'Órfãos', 'Sem tráfego 30d'].map(x => <button key={x} onClick={() => setChip(chip === x ? '' : x)} className={`rounded-full border px-3 py-1 text-xs ${chip === x ? 'border-primary bg-primary/10 text-primary' : 'text-muted-foreground'}`}>{x}</button>)}</div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card><CardHeader><CardTitle>CPU p95 vs Memória média</CardTitle></CardHeader><CardContent className="h-72"><ResponsiveContainer width="100%" height="100%"><ScatterChart><CartesianGrid /><XAxis dataKey="cpu" name="CPU" unit="%" /><YAxis dataKey="memory" name="Memória" unit="%" /><Tooltip /><Scatter data={vms.map(v => ({ cpu: v.avg_cpu_utilization_30d, memory: v.avg_memory_utilization_30d, name: v.name }))} fill="#60a5fa" /></ScatterChart></ResponsiveContainer></CardContent></Card>
        <Card><CardHeader><CardTitle>Distribuição por Machine Type</CardTitle></CardHeader><CardContent className="h-72"><ResponsiveContainer width="100%" height="100%"><BarChart data={Object.entries(machineFamilies).map(([name, value]) => ({ name, value }))}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis /><Tooltip /><Bar dataKey="value" fill="#22c55e" /></BarChart></ResponsiveContainer></CardContent></Card>
      </div>
      <Card><CardHeader><CardTitle>{tab}</CardTitle></CardHeader><CardContent className="overflow-x-auto p-0"><table className="w-full text-xs"><thead className="border-b text-muted-foreground"><tr><th className="p-3 text-left">Nome</th><th>Projeto</th><th>Localização</th><th>Status</th><th className="text-left">Evidência</th></tr></thead><tbody>{rows.map((item) => { const r = item as unknown as GovernedResource; return <tr key={r._cq_id} onClick={() => openInspector({ resourceType: tab, tableName: tab, resource: r })} className="cursor-pointer border-b hover:bg-accent"><td className="p-3 font-mono">{r.name}</td><td className="p-3 text-center font-mono">{r.project_id}</td><td className="p-3 text-center">{r.region ?? r.location}</td><td className="p-3 text-center">{r.governance && <StatusBadge status={r.governance.status} />}</td><td className="p-3">{r.governance?.finding_reasons.join('; ')}</td></tr>; })}</tbody></table></CardContent></Card>
    </div>
  );
}

import { useEffect, useMemo, useState } from 'react';
import { governanceRepository } from '@/data/repositories/MockBigQueryRepository';
import { useGovernanceStore } from '@/store/useGovernanceStore';
import type { GovernanceDatasetSnapshot } from '@/types';
import { KpiCard, StatusBadge } from '@/components/shared';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export function NetworkVitalsPage() {
  const filters=useGovernanceStore(s=>s.filters);
  const openInspector=useGovernanceStore(s=>s.openInspector);
  const [data,setData]=useState<GovernanceDatasetSnapshot|null>(null);
  const [tab,setTab]=useState('Rede & Exposição');
  useEffect(()=>{governanceRepository.getDatasetSnapshot(filters).then(setData)},[filters]);
  const rows=useMemo(()=>{
    if(!data)return[];
    if(tab==='Rede & Exposição')return [...data.vpcNetworks,...data.firewallRules,...data.loadBalancers,...data.cloudNats] as unknown as Array<Record<string,unknown>>;
    if(tab==='BigQuery')return data.bigQueryDatasets as unknown as Array<Record<string,unknown>>;
    if(tab==='Artifact Registry')return data.artifactRegistryRepos as unknown as Array<Record<string,unknown>>;
    if(tab==='Mensageria & Cache')return [...data.pubSubSubscriptions,...data.memorystoreInstances] as unknown as Array<Record<string,unknown>>;
    return [...data.loggingSinks,...data.budgets] as unknown as Array<Record<string,unknown>>;
  },[data,tab]);
  if(!data)return null;
  const exposed=data.firewallRules.filter(r=>r.is_open_to_internet);
  return <div className="mx-auto max-w-[1500px] space-y-4">
    <h1 className="text-xl font-semibold">Rede & Recursos Vitais</h1>
    <div className="flex flex-wrap gap-2">{['Rede & Exposição','BigQuery','Artifact Registry','Mensageria & Cache','Logging & Budgets'].map(x=><button key={x} onClick={()=>setTab(x)} className={`rounded-md border px-3 py-1.5 text-xs ${tab===x?'border-primary bg-primary/10 text-primary':'text-muted-foreground'}`}>{x}</button>)}</div>
    <div className="grid gap-3 md:grid-cols-3 xl:grid-cols-6">
      {tab==='Rede & Exposição'?[
        <KpiCard key="1" title="VPC / Shared VPC" value={String(data.vpcNetworks.length)} />,
        <KpiCard key="2" title="Firewall 0.0.0.0/0" value={String(exposed.length)} />,
        <KpiCard key="3" title="LB sem backend" value={String(data.loadBalancers.filter(x=>x.healthy_backends_count===0).length)} />,
        <KpiCard key="4" title="Cloud NAT ociosos" value={String(data.cloudNats.filter(x=>x.egress_gb_30d===0).length)} />,
        <KpiCard key="5" title="Portas críticas" value={String(exposed.filter(r=>r.allowed_ports.some(p=>['22','3389','5432','3306'].includes(p))).length)} />,
        <KpiCard key="6" title="VPC sem Flow Logs" value={String(data.vpcNetworks.filter(x=>x.flow_logs_coverage_pct<50).length)} />,
      ]:tab==='BigQuery'?[
        <KpiCard key="1" title="Datasets" value={String(data.bigQueryDatasets.length)} />,
        <KpiCard key="2" title="Dados estimados" value={`${(data.bigQueryDatasets.reduce((s,x)=>s+x.total_bytes,0)/1024/1024/1024/1024).toFixed(1)} TB`} />,
        <KpiCard key="3" title="Públicos" value={String(data.bigQueryDatasets.filter(x=>x.is_public_access).length)} />,
        <KpiCard key="4" title="Sem consultas 90d" value={String(data.bigQueryDatasets.filter(x=>x.queries_30d===0).length)} />,
        <KpiCard key="5" title="Sem expiração" value={String(data.bigQueryDatasets.filter(x=>x.default_table_expiration_ms===null).length)} />,
      ]:tab==='Artifact Registry'?[
        <KpiCard key="1" title="Repositórios" value={String(data.artifactRegistryRepos.length)} />,
        <KpiCard key="2" title="Volume" value={`${data.artifactRegistryRepos.reduce((s,x)=>s+x.size_gb,0)} GB`} />,
        <KpiCard key="3" title="Vulnerabilidades críticas" value={String(data.artifactRegistryRepos.reduce((s,x)=>s+x.critical_cves_count,0))} />,
      ]:<KpiCard key="1" title="Recursos monitorados" value={String(rows.length)} />}
    </div>
    <Card><CardHeader><CardTitle>{tab}</CardTitle></CardHeader><CardContent className="overflow-x-auto p-0"><table className="w-full text-xs"><thead className="border-b text-muted-foreground"><tr><th className="p-3 text-left">Recurso</th><th>Projeto</th><th>Detalhe</th><th>Classificação</th></tr></thead><tbody>{rows.map(r=>{
      const governed=r as {governance?:{status:'EM_USO'|'SUBUTILIZADO'|'OCIOSO'|'ORFAO'|'RISCO_CRITICO'|'CANDIDATO_DESCOMISSIONAMENTO';finding_reasons:string[]}};
      const critical='allowed_ports' in r && Boolean(r.is_open_to_internet);
      return <tr key={String(r._cq_id)} onClick={()=>openInspector({resourceType:'Recurso vital',tableName:tab,resource:r as never})} className="cursor-pointer border-b hover:bg-accent"><td className="p-3 font-mono">{String(r.name)}</td><td className="p-3 text-center">{String(r.project_id)}</td><td className="p-3">{governed.governance?.finding_reasons.join('; ')||('allowed_ports' in r?`0.0.0.0/0 portas ${String(r.allowed_ports)}`:'')}</td><td className="p-3">{governed.governance&&<StatusBadge status={governed.governance.status}/>} {critical&&<span className="ml-2 rounded bg-status-risco-critico/15 px-2 py-1 font-bold text-status-risco-critico">EXPOSTO</span>}</td></tr>
    })}</tbody></table></CardContent></Card>
  </div>;
}

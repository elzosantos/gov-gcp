import { useEffect, useMemo, useState } from 'react';
import { governanceRepository } from '@/data/repositories/MockBigQueryRepository';
import { useGovernanceStore } from '@/store/useGovernanceStore';
import type { GovernanceDatasetSnapshot } from '@/types';
import { KpiCard, StatusBadge } from '@/components/shared';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export function SecretsPage() {
  const filters = useGovernanceStore((s) => s.filters);
  const user = useGovernanceStore((s) => s.user);
  const openInspector = useGovernanceStore((s) => s.openInspector);
  const [data,setData]=useState<GovernanceDatasetSnapshot|null>(null);
  const [tab,setTab]=useState('Secret Manager');
  const [chip,setChip]=useState('');
  useEffect(()=>{governanceRepository.getDatasetSnapshot(filters).then(setData)},[filters]);
  const restricted = user.role === 'FinOps Lead';
  const rows = useMemo(()=> {
    if(!data)return[];
    let r: Array<Record<string,unknown>> = tab==='Secret Manager'?data.secretManagerSecrets as unknown as Array<Record<string,unknown>>:tab==='API Keys'?data.apiKeys as unknown as Array<Record<string,unknown>>:data.kmsKeys as unknown as Array<Record<string,unknown>>;
    if(chip==='API Keys Irrestritas')r=r.filter(x=>'has_api_restrictions' in x&&!x.has_api_restrictions);
    if(chip==='Sem rotação')r=r.filter(x=>'rotation_period_days' in x&&x.rotation_period_days===null);
    if(chip==='Mais de 180d sem troca')r=r.filter(x=>('days_since_rotation' in x&&Number(x.days_since_rotation)>180)||('age_days' in x&&Number(x.age_days)>180));
    if(chip==='Versões acumuladas')r=r.filter(x=>'enabled_versions_count' in x&&Number(x.enabled_versions_count)>8);
    return r;
  },[data,tab,chip]);
  if(!data)return null;
  return <div className="mx-auto max-w-[1500px] space-y-4">
    <h1 className="text-xl font-semibold">Secrets & API Keys</h1>
    {restricted&&<div className="rounded-lg border border-status-subutilizado/40 bg-status-subutilizado/10 px-4 py-2 text-xs">Resumo estatístico: metadados sensíveis de acesso ficam ocultos para o perfil FinOps.</div>}
    <div className="grid gap-3 md:grid-cols-3 xl:grid-cols-7">
      <KpiCard title="Secrets" value={String(data.secretManagerSecrets.length)} />
      <KpiCard title="Sem rotação" value={String(data.secretManagerSecrets.filter(x=>x.rotation_period_days===null).length)} />
      <KpiCard title="Versões antigas Enabled" value={String(data.secretManagerSecrets.reduce((s,x)=>s+Math.max(0,x.enabled_versions_count-2),0))} />
      <KpiCard title="Sem TTL" value={String(data.secretManagerSecrets.filter(x=>x.rotation_period_days===null).length)} />
      <KpiCard title="Sem labels" value={String(data.secretManagerSecrets.filter(x=>Object.keys(x.labels).length<4).length)} />
      <KpiCard title="API Keys" value={String(data.apiKeys.length)} />
      <KpiCard title="API Keys irrestritas" value={String(data.apiKeys.filter(x=>!x.has_api_restrictions&&!x.has_app_restrictions).length)} />
    </div>
    <div className="flex flex-wrap gap-2">{['Secret Manager','API Keys','Cloud KMS'].map(x=><button key={x} onClick={()=>setTab(x)} className={`rounded-md border px-3 py-1.5 text-xs ${tab===x?'border-primary bg-primary/10 text-primary':'text-muted-foreground'}`}>{x}</button>)}</div>
    <div className="flex flex-wrap gap-2">{['API Keys Irrestritas','Sem rotação','Mais de 180d sem troca','Versões acumuladas'].map(x=><button key={x} onClick={()=>setChip(chip===x?'':x)} className={`rounded-full border px-3 py-1 text-xs ${chip===x?'border-primary text-primary':'text-muted-foreground'}`}>{x}</button>)}</div>
    <Card><CardHeader><CardTitle>{tab}</CardTitle></CardHeader><CardContent className="overflow-x-auto p-0"><table className="w-full text-xs"><thead className="border-b text-muted-foreground"><tr><th className="p-3 text-left">Nome</th><th>Projeto</th><th>Detalhe seguro</th><th>Data / versão</th><th>Status</th></tr></thead><tbody>{rows.map(r=>{
      const detail='replication_type' in r?`Replicação: ${r.replication_type}`:'has_api_restrictions' in r?`API restrictions: ${r.has_api_restrictions?'Sim':'NÃO'}`:'protection_level' in r?`Proteção: ${r.protection_level}`:'';
      const dateVersion='days_since_rotation' in r?`${r.days_since_rotation}d sem troca`:'age_days' in r?`${r.age_days}d de idade`:'enabled_versions_count' in r?`${r.enabled_versions_count} versões Enabled`:'';
      const governed=r as {governance?:{status:'EM_USO'|'SUBUTILIZADO'|'OCIOSO'|'ORFAO'|'RISCO_CRITICO'|'CANDIDATO_DESCOMISSIONAMENTO'}};
      return <tr key={String(r._cq_id)} onClick={()=>openInspector({resourceType:'Secrets',tableName:tab,resource:r as never})} className="cursor-pointer border-b hover:bg-accent"><td className="p-3 font-mono">{String(r.name)}</td><td className="p-3 text-center">{String(r.project_id)}</td><td className="p-3">{restricted&&tab==='Secret Manager'?'Metadados agregados':detail}</td><td className="p-3 text-center">{dateVersion}</td><td className="p-3 text-center">{governed.governance&&<StatusBadge status={governed.governance.status}/>}</td></tr>
    })}</tbody></table></CardContent></Card>
  </div>;
}

import { useEffect, useState } from 'react';
import { governanceRepository } from '@/data/repositories/MockBigQueryRepository';
import type { ExtSyncStatusRecord } from '@/types';
import { KpiCard } from '@/components/shared';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

const SQL_EXAMPLE = `CREATE OR REPLACE VIEW \`acme_governance.vw_governanca_recursos\` AS
SELECT 'compute' AS tipo, _cq_id, project_id, name, status
FROM \`acme_governance.gcp_compute_instances\`
UNION ALL
SELECT 'storage', _cq_id, project_id, name, 'EM_USO'
FROM \`acme_governance.gcp_storage_buckets\`;

-- Extensões
SELECT * FROM \`acme_governance.ext_gcp_billing_export\`;
SELECT * FROM \`acme_governance.ext_gemini_licenses\`;`;

export function DataSyncPage() {
  const [rows,setRows]=useState<ExtSyncStatusRecord[]>([]);
  const [tab,setTab]=useState('Tabelas');
  useEffect(()=>{governanceRepository.getSyncStatus().then(setRows)},[]);
  const ok=rows.filter(r=>r.sync_status==='SUCCESS'||r.sync_status==='OK').length;
  const bad=rows.length-ok;
  const origin=(table:string)=>table.includes('gemini')?'Admin SDK'
    :table.includes('billing')?'Billing Export':table.includes('sync')?'CloudQuery GCP Plugin':table.includes('monitoring')?'Cloud Monitoring':'CloudQuery GCP Plugin';
  return <div className="mx-auto max-w-[1500px] space-y-4">
    <h1 className="text-xl font-semibold">Status Sync BigQuery</h1>
    <div className="grid gap-3 md:grid-cols-3 xl:grid-cols-5">
      <KpiCard title="Tabelas monitoradas" value={String(rows.length)} />
      <KpiCard title="Saudáveis" value={String(ok)} />
      <KpiCard title="Atrasadas / erro" value={String(bad)} />
      <KpiCard title="Registros no mock" value={rows.reduce((s,r)=>s+r.rows_synced,0).toLocaleString('pt-BR')} />
      <KpiCard title="Última janela" value={rows[0]?new Date(rows[0].last_sync_at).toLocaleString('pt-BR'):'—'} />
    </div>
    <div className="flex gap-2"><button onClick={()=>setTab('Tabelas')} className={`rounded-md border px-3 py-1.5 text-xs ${tab==='Tabelas'?'border-primary text-primary':''}`}>Tabelas</button><button onClick={()=>setTab('Schema')} className={`rounded-md border px-3 py-1.5 text-xs ${tab==='Schema'?'border-primary text-primary':''}`}>Schema & Query de Exemplo</button></div>
    {tab==='Tabelas'?<Card><CardHeader><CardTitle>Ingestão CloudQuery / ext_*</CardTitle></CardHeader><CardContent className="overflow-x-auto p-0"><table className="w-full text-xs"><thead className="border-b text-muted-foreground"><tr><th className="p-3 text-left">Tabela</th><th>Origem futura</th><th>Linhas</th><th>Duração</th><th>Última atualização</th><th>Status</th></tr></thead><tbody>{rows.map(r=><tr key={r.table_name} className="border-b"><td className="p-3 font-mono">{r.table_name}</td><td className="p-3">{origin(r.table_name)}</td><td className="p-3 text-center tabular-nums">{r.rows_synced}</td><td className="p-3 text-center tabular-nums">{r.duration_seconds}s</td><td className="p-3 text-center tabular-nums">{new Date(r.last_sync_at).toLocaleString('pt-BR')}</td><td className="p-3 text-center"><span className={`rounded px-2 py-1 ${r.sync_status==='SUCCESS'||r.sync_status==='OK'?'bg-status-em-uso/15 text-status-em-uso':r.sync_status==='ATRASADO'||r.sync_status==='PARTIAL'?'bg-status-subutilizado/15 text-status-subutilizado':'bg-status-risco-critico/15 text-status-risco-critico'}`}>{r.sync_status}</span></td></tr>)}</tbody></table></CardContent></Card>
    :<Card><CardHeader><CardTitle>View consolidada ilustrativa</CardTitle></CardHeader><CardContent><pre className="overflow-auto rounded-lg border bg-background p-4 font-mono text-xs">{SQL_EXAMPLE}</pre></CardContent></Card>}
  </div>;
}

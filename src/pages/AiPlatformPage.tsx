import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Cpu, ExternalLink } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { governanceRepository } from '@/data/repositories/MockBigQueryRepository';
import { useGovernanceStore } from '@/store/useGovernanceStore';
import type {
  GcpVertexAiEndpoint,
  GcpVertexAiNotebook,
  GcpVertexAgent,
  GcpVertexVectorIndex,
  GovernedResource,
  GovernanceDatasetSnapshot,
} from '@/types';
import { DataSourceBadge, KpiCard, StatusBadge } from '@/components/shared';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export function AiPlatformPage() {
  const filters = useGovernanceStore((s) => s.filters);
  const openInspector = useGovernanceStore((s) => s.openInspector);
  const currency = useGovernanceStore((s) => s.currency);
  const rate = useGovernanceStore((s) => s.usdToBrlRate);
  const [snapshot, setSnapshot] = useState<GovernanceDatasetSnapshot | null>(null);
  const [tab, setTab] = useState('Endpoints & Modelos');

  useEffect(() => { governanceRepository.getDatasetSnapshot(filters).then(setSnapshot); }, [filters]);

  const view = useMemo(() => {
    if (!snapshot) return null;
    const endpoints = snapshot.vertexAiEndpoints as GovernedResource<GcpVertexAiEndpoint>[];
    const notebooks = snapshot.vertexAiNotebooks as GovernedResource<GcpVertexAiNotebook>[];
    const agents = snapshot.vertexAgents as GovernedResource<GcpVertexAgent>[];
    const indexes = snapshot.vertexVectorIndexes as GovernedResource<GcpVertexVectorIndex>[];
    const gpuIdle = endpoints.filter((item) => item.accelerator_count > 0 && item.predictions_30d === 0);
    const endpointCost = endpoints.reduce((sum, item) => sum + (item.governance?.estimated_monthly_cost_usd ?? 0), 0);
    const notebookCost = notebooks.reduce((sum, item) => sum + item.monthly_cost_usd, 0);
    const agentCost = agents.reduce((sum, item) => sum + item.estimated_cost_usd_30d, 0);
    const vectorCost = indexes.reduce((sum, item) => sum + item.estimated_monthly_cost_usd, 0);
    const costData = [
      { workload: 'Endpoints GPU', cost: endpointCost },
      { workload: 'Workbench', cost: notebookCost },
      { workload: 'Agentes', cost: agentCost },
      { workload: 'Vector Search', cost: vectorCost },
    ];
    const agentData = agents.map((agent) => ({
      name: agent.name.replace('agent-acme-', 'A'),
      requests: agent.requests_30d,
      latency: agent.avg_latency_ms,
    }));
    const idleCallout = [...gpuIdle, ...notebooks.filter((item) => item.state === 'RUNNING' && item.idle_days > 7)] as unknown as Array<{
      name: string; governance?: { potential_monthly_savings_usd: number };
    }>;
    return { endpoints, notebooks, agents, indexes, gpuIdle, idleCallout, costData, agentData };
  }, [snapshot]);

  if (!snapshot || !view) return null;
  const formatUsd = (value: number) => currency === 'BRL'
    ? new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value * rate)
    : new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(value);

  return (
    <div className="mx-auto max-w-[1500px] space-y-4">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold">AI Platform / Vertex AI</h1>
          <p className="mt-1 text-sm text-muted-foreground">Workloads de IA, GPU, agentes e Vector Search</p>
        </div>
        <DataSourceBadge mode="mock" />
      </div>
      <div className="text-[11px] text-muted-foreground">
        Origem futura: <span className="font-mono">gcp_aiplatform_*</span> via CloudQuery
      </div>

      {view.idleCallout.length > 0 && (
        <button
          onClick={() => openInspector({
            resourceType: 'Vertex AI',
            tableName: 'gcp_aiplatform_*',
            resource: view.idleCallout[0] as never,
          })}
          className="flex w-full items-center gap-3 rounded-lg border border-status-risco-critico/40 bg-status-risco-critico/10 px-4 py-3 text-left"
        >
          <AlertTriangle className="h-5 w-5 shrink-0 text-status-risco-critico" />
          <div className="flex-1">
            <p className="text-sm font-semibold">GPU ou Workbench ativo sem uso econômico identificado</p>
            <p className="text-xs text-muted-foreground">Economia potencial estimada: {formatUsd(view.idleCallout.reduce((sum, item) => sum + (item.governance?.potential_monthly_savings_usd ?? 0), 0))}/mês</p>
          </div>
          <ExternalLink className="h-4 w-4" />
        </button>
      )}

      <div className="grid gap-3 md:grid-cols-3 xl:grid-cols-6">
        <KpiCard title="Endpoints ativos / ociosos" value={`${view.endpoints.filter((x) => x.predictions_30d > 0).length} / ${view.gpuIdle.length}`} />
        <KpiCard title="Nós GPU sem tráfego" value={String(view.gpuIdle.reduce((sum, item) => sum + item.accelerator_count, 0))} />
        <KpiCard title="Workbench ligados" value={String(view.notebooks.filter((x) => x.state === 'RUNNING').length)} />
        <KpiCard title="Agentes em execução" value={String(view.agents.filter((x) => x.requests_30d > 0).length)} />
        <KpiCard title="Chamadas 30d" value={view.agents.reduce((sum, x) => sum + x.requests_30d, 0).toLocaleString('pt-BR')} />
        <KpiCard title="Custo mensal IA" value={formatUsd(view.costData.reduce((sum, x) => sum + x.cost, 0))} />
      </div>

      <div className="flex gap-2 overflow-x-auto">
        {['Endpoints & Modelos', 'Workbench / Notebooks', 'Agentes & Reasoning Engine', 'Vector Search & Quotas'].map((item) => (
          <button key={item} onClick={() => setTab(item)} className={`rounded-md border px-3 py-1.5 text-xs ${tab === item ? 'border-primary bg-primary/10 text-primary' : 'text-muted-foreground'}`}>{item}</button>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Custo estimado por workload IA</CardTitle></CardHeader>
          <CardContent className="h-72"><ResponsiveContainer width="100%" height="100%"><BarChart data={view.costData}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="workload" tick={{ fontSize: 10 }} /><YAxis /><Tooltip formatter={(value) => formatUsd(Number(value))} /><Bar dataKey="cost" name="Custo mensal" fill="#60a5fa" /></BarChart></ResponsiveContainer></CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Requisições 30d vs latência</CardTitle></CardHeader>
          <CardContent className="h-72"><ResponsiveContainer width="100%" height="100%"><LineChart data={view.agentData}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" /><YAxis yAxisId="left" /><YAxis yAxisId="right" orientation="right" /><Tooltip /><Legend /><Line yAxisId="left" type="monotone" dataKey="requests" name="Requisições" stroke="#22c55e" /><Line yAxisId="right" type="monotone" dataKey="latency" name="Latência ms" stroke="#f97316" /></LineChart></ResponsiveContainer></CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><CardTitle>{tab}</CardTitle></CardHeader>
        <CardContent className="overflow-x-auto p-0">
          <table className="w-full text-xs">
            <thead className="border-b text-muted-foreground"><tr><th className="p-3 text-left">Recurso</th><th>Projeto</th><th>Utilização</th><th>Custo mensal</th><th>Status</th></tr></thead>
            <tbody>
              {(tab === 'Endpoints & Modelos' ? [...view.endpoints, ...snapshot.vertexAiModels] :
                tab === 'Workbench / Notebooks' ? view.notebooks :
                tab === 'Agentes & Reasoning Engine' ? view.agents : view.indexes).map((item) => (
                <tr
                  key={item._cq_id}
                  onClick={() => openInspector({ resourceType: 'Vertex AI', tableName: tab, resource: item })}
                  className="cursor-pointer border-b hover:bg-accent"
                >
                  <td className="p-3 font-mono">{item.name}</td>
                  <td className="p-3 text-center font-mono">{item.project_id}</td>
                  <td className="p-3 text-center">{'predictions_30d' in item ? `${item.predictions_30d.toLocaleString('pt-BR')} chamadas` : 'idle_days' in item ? `${item.idle_days} dias ocioso` : 'requests_30d' in item ? `${item.requests_30d.toLocaleString('pt-BR')} requests` : 'Vector index'}</td>
                  <td className="p-3 text-center tabular-nums">{formatUsd((item as unknown as { governance?: { estimated_monthly_cost_usd: number }; monthly_cost_usd?: number; estimated_cost_usd_30d?: number; estimated_monthly_cost_usd?: number }).governance?.estimated_monthly_cost_usd ?? ('monthly_cost_usd' in item ? item.monthly_cost_usd : 'estimated_cost_usd_30d' in item ? item.estimated_cost_usd_30d : 'estimated_monthly_cost_usd' in item ? item.estimated_monthly_cost_usd : 0))}</td>
                  <td className="p-3 text-center">{(item as unknown as { governance?: { status: Parameters<typeof StatusBadge>[0]['status'] } }).governance && <StatusBadge status={(item as unknown as { governance: { status: Parameters<typeof StatusBadge>[0]['status'] } }).governance.status} />}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
      <div className="flex items-center gap-2 text-xs text-muted-foreground"><Cpu className="h-3.5 w-3.5" />Valores estimados e workloads fictícios para demonstração.</div>
    </div>
  );
}

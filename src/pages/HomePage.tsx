import { useEffect, useMemo, useState } from 'react';
import { Gauge, Landmark, Layers3, ShieldAlert, Tags, TrendingDown } from 'lucide-react';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis, Cell } from 'recharts';
import { governanceRepository } from '@/data/repositories/MockBigQueryRepository';
import { calculateAggregateScores, REQUIRED_LABELS } from '@/engine/governanceRules';
import { getGovernedResources, monthlyBilling, STATUS_LABELS } from '@/lib/governanceData';
import { formatCurrency, formatNumber } from '@/lib/formatters';
import { useGovernanceStore } from '@/store/useGovernanceStore';
import type { GovernanceDatasetSnapshot, GovernanceStatus } from '@/types';
import { KpiCard } from '@/components/shared';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useNavigate } from 'react-router-dom';

const COLORS: Record<GovernanceStatus, string> = {
  EM_USO: '#22c55e',
  SUBUTILIZADO: '#f59e0b',
  OCIOSO: '#f97316',
  ORFAO: '#a78bfa',
  CANDIDATO_DESCOMISSIONAMENTO: '#ec4899',
  RISCO_CRITICO: '#ef4444',
};

export function HomePage() {
  const navigate = useNavigate();
  const filters = useGovernanceStore((state) => state.filters);
  const currency = useGovernanceStore((state) => state.currency);
  const rate = useGovernanceStore((state) => state.usdToBrlRate);
  const [snapshot, setSnapshot] = useState<GovernanceDatasetSnapshot | null>(null);

  useEffect(() => {
    let active = true;
    governanceRepository.getDatasetSnapshot(filters).then((value) => {
      if (active) setSnapshot(value);
    });
    return () => { active = false; };
  }, [filters]);

  const data = useMemo(() => {
    if (!snapshot) return null;
    const resources = getGovernedResources(snapshot);
    const statusCounts = resources.reduce((acc, resource) => {
      acc[resource.governance.status] = (acc[resource.governance.status] ?? 0) + 1;
      return acc;
    }, {} as Record<GovernanceStatus, number>);
    const statusData = (Object.keys(STATUS_LABELS) as GovernanceStatus[]).map((status) => ({
      status,
      name: STATUS_LABELS[status],
      value: statusCounts[status] ?? 0,
      fill: COLORS[status],
    }));
    const savings = resources.reduce((sum, item) => sum + item.governance.potential_monthly_savings_usd, 0);
    const cost = resources.reduce((sum, item) => sum + item.governance.estimated_monthly_cost_usd, 0);
    const efficiency = resources.length
      ? resources.reduce((sum, item) => sum + item.governance.efficiency_score, 0) / resources.length
      : 100;
    const critical = resources.filter((item) => item.governance.risk_severity === 'CRITICO').length;
    const compliant = resources.filter((item) =>
      REQUIRED_LABELS.every((label) => Boolean(item.labels[label]?.trim())),
    ).length;
    const labels = resources.length ? (compliant / resources.length) * 100 : 100;
    const scores = calculateAggregateScores(resources);

    const projectMap = new Map<string, { cost: number; savings: number }>();
    resources.forEach((item) => {
      const current = projectMap.get(item.project_id) ?? { cost: 0, savings: 0 };
      current.cost += item.governance.estimated_monthly_cost_usd;
      current.savings += item.governance.potential_monthly_savings_usd;
      projectMap.set(item.project_id, current);
    });
    const topProjects = [...projectMap.entries()]
      .map(([project, values]) => ({ project, custo: values.cost, economia: values.savings }))
      .sort((a, b) => b.custo - a.custo).slice(0, 8);

    const months = monthlyBilling(snapshot);
    const latestCost = months.at(-1)?.cost ?? cost;
    const wasteTrend = months.map((month, index) => ({
      month: month.month,
      custo: month.cost,
      desperdicio: month.cost * (0.08 + index * 0.012),
    }));

    const quickWins = [...resources]
      .sort((a, b) =>
        b.governance.potential_monthly_savings_usd - a.governance.potential_monthly_savings_usd,
      ).slice(0, 5);

    const categoryData = [
      ['Compute', resources.filter((item) => 'machine_type' in item || 'disk_type' in item)],
      ['Cloud SQL', resources.filter((item) => 'database_version' in item)],
      ['GKE', resources.filter((item) => 'node_pools_count' in item)],
      ['AI Platform', resources.filter((item) => 'accelerator_type' in item || 'idle_days' in item)],
      ['Storage', resources.filter((item) => 'storage_class' in item)],
      ['Licenças Gemini', resources.filter((item) => 'department' in item)],
      ['BigQuery', resources.filter((item) => 'dataset_id' in item)],
      ['Rede/Outros', resources.filter((item) => !(
        'machine_type' in item || 'disk_type' in item || 'database_version' in item ||
        'node_pools_count' in item || 'accelerator_type' in item || 'idle_days' in item ||
        'storage_class' in item || 'department' in item || 'dataset_id' in item
      ))],
    ].map(([name, items]) => ({
      categoria: name as string,
      custo: (items as typeof resources).reduce((sum, item) => sum + item.governance.estimated_monthly_cost_usd, 0),
    }));

    return { resources, statusData, savings, cost, efficiency, critical, labels, scores, topProjects, wasteTrend, latestCost, quickWins, categoryData };
  }, [snapshot]);

  if (!snapshot || !data) {
    return <div className="py-16 text-center text-sm text-muted-foreground">Carregando dados simulados...</div>;
  }

  const projects = [...new Set(data.resources.map((item) => item.project_id))];
  const alertProjects = [...new Set(data.resources.filter((item) =>
    item.governance.status === 'RISCO_CRITICO',
  ).map((item) => item.project_id))];
  const budget = data.latestCost * 1.08;

  return (
    <div className="mx-auto max-w-[1600px] space-y-5">
      <div className="relative overflow-hidden rounded-xl bg-[#0b1f5c] px-7 py-8 text-white shadow-sm">
        <div className="absolute inset-y-0 right-0 w-1/3 opacity-20" style={{ background: 'radial-gradient(circle at 70% 40%, #5a8cff 0, transparent 55%)' }} />
        <div className="relative flex items-end justify-between">
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-blue-200">Cloud Space</p>
          <h1 className="text-3xl font-bold">Visão Executiva</h1>
          <p className="mt-2 text-sm text-blue-100">Acme Cloud Corp • Organização fictícia • Dados simulados</p>
        </div>
        <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs text-white">
          Valores fictícios estimados para o MVP
        </span>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-7">
        <KpiCard title="Recursos" value={formatNumber(data.resources.length)} delta={{ value: '+4,2%', tone: 'neutral' }} subtitle="vs. mês anterior" icon={Layers3} />
        <KpiCard title="Projetos" value={`${projects.length} / ${alertProjects.length}`} subtitle="ativos / alertas" icon={Landmark} />
        <KpiCard title="Custo mensal" value={formatCurrency(data.cost, currency, rate)} delta={{ value: `${formatCurrency(budget - data.cost, currency, rate)} margem`, tone: 'neutral' }} subtitle="vs orçamento" icon={Gauge} />
        <KpiCard title="Economia potencial" value={formatCurrency(data.savings, currency, rate)} subtitle="Valores fictícios estimados para o MVP" icon={TrendingDown} />
        <KpiCard title="Eficiência" value={`${formatNumber(data.efficiency, 1)}%`} subtitle="taxa média" icon={Gauge} />
        <div onClick={() => {
          useGovernanceStore.getState().setFilters({ statuses: ['RISCO_CRITICO'] });
          navigate('/iam');
        }} className="cursor-pointer">
          <KpiCard title="Alertas críticos" value={String(data.critical)} subtitle="clique para SecOps" icon={ShieldAlert} className="h-full" />
        </div>
        <KpiCard title="Compliance labels" value={`${formatNumber(data.labels, 1)}%`} subtitle="owner, env, cost_center, system" icon={Tags} />
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        {[
          ['Health', data.scores.healthScore, 'Média da eficiência dos recursos.'],
          ['FinOps', data.scores.finOpsScore, 'Eficiência média menos impacto proporcional da economia identificada.'],
          ['SecOps', data.scores.secOpsScore, '100 menos o risco médio dos recursos.'],
        ].map(([name, score, formula]) => (
          <Card key={String(name)} title={String(formula)}>
            <CardContent className="flex items-center justify-between pt-5">
              <span className="text-sm font-medium">Score {name}</span>
              <span className="text-2xl font-bold tabular-nums" title={String(formula)}>{formatNumber(Number(score), 0)}</span>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 xl:grid-cols-12">
        <Card className="xl:col-span-3">
          <CardHeader><CardTitle>Recursos por status</CardTitle></CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={data.statusData} dataKey="value" nameKey="name" innerRadius={58} outerRadius={88} onClick={(entry) => useGovernanceStore.getState().setFilters({ statuses: [entry.status] })}>
                  {data.statusData.map((entry) => <Cell key={entry.status} fill={entry.fill} />)}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="xl:col-span-5">
          <CardHeader><CardTitle>Custo vs desperdício (6 meses)</CardTitle></CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.wasteTrend}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip formatter={(value) => formatCurrency(Number(value), currency, rate)} />
                <Area type="monotone" dataKey="custo" name="Custo" stroke="#60a5fa" fill="#60a5fa" fillOpacity={0.18} />
                <Area type="monotone" dataKey="desperdicio" name="Desperdício" stroke="#f97316" fill="#f97316" fillOpacity={0.12} />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="xl:col-span-4">
          <CardHeader><CardTitle>Top projetos: custo vs economia</CardTitle></CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.topProjects} layout="vertical" margin={{ left: 18 }}>
                <XAxis type="number" hide />
                <YAxis type="category" dataKey="project" width={120} tick={{ fontSize: 10 }} />
                <Tooltip formatter={(value) => formatCurrency(Number(value), currency, rate)} />
                <Legend />
                <Bar dataKey="custo" name="Custo" fill="#60a5fa" />
                <Bar dataKey="economia" name="Economia" fill="#22c55e" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 xl:grid-cols-12">
        <Card className="xl:col-span-3">
          <CardHeader><CardTitle>Custo por categoria</CardTitle></CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.categoryData} layout="vertical" margin={{ left: 18 }}>
                <XAxis type="number" hide />
                <YAxis type="category" dataKey="categoria" width={105} tick={{ fontSize: 9 }} />
                <Tooltip formatter={(value) => formatCurrency(Number(value), currency, rate)} />
                <Bar dataKey="custo" name="Custo" fill="#60a5fa" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="xl:col-span-6">
          <CardHeader><CardTitle>Matriz de saúde por projeto</CardTitle></CardHeader>
          <CardContent className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="text-muted-foreground">
                <tr><th className="py-2 text-left">Projeto</th><th>Health</th><th>FinOps</th><th>SecOps</th><th>Labels</th><th>Ociosos</th></tr>
              </thead>
              <tbody>
                {projects.map((project) => {
                  const items = data.resources.filter((item) => item.project_id === project);
                  const scores = calculateAggregateScores(items);
                  const idle = items.filter((item) => ['OCIOSO', 'ORFAO', 'CANDIDATO_DESCOMISSIONAMENTO'].includes(item.governance.status)).length;
                  return (
                    <tr key={project} className="cursor-pointer border-t hover:bg-accent" onClick={() => useGovernanceStore.getState().setFilters({ projectIds: [project] })}>
                      <td className="py-2.5 font-mono">{project}</td>
                      {[scores.healthScore, scores.finOpsScore, scores.secOpsScore, scores.taggingComplianceScore].map((score, index) =>
                        <td key={index} className="py-2 text-center"><span className={`rounded px-2 py-1 ${score < 50 ? 'bg-status-risco-critico/20 text-status-risco-critico' : score < 75 ? 'bg-status-subutilizado/20 text-status-subutilizado' : 'bg-status-em-uso/20 text-status-em-uso'}`}>{score}</span></td>,
                      )}
                      <td className="py-2 text-center tabular-nums">{idle}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </CardContent>
        </Card>

        <Card className="xl:col-span-3">
          <CardHeader><CardTitle>Quick Wins prioritários</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {data.quickWins.map((item) => (
              <button key={item._cq_id} className="flex w-full items-center justify-between rounded-md border px-3 py-2 text-left hover:bg-accent" onClick={() => useGovernanceStore.getState().openInspector({ resourceType: 'Recurso', tableName: 'governance', resource: item })}>
                <div className="min-w-0 pr-2">
                  <p className="truncate text-xs font-medium">{item.name}</p>
                  <p className="truncate text-[11px] text-muted-foreground">{item.governance.recommended_action}</p>
                </div>
                <span className="shrink-0 text-xs font-semibold text-status-em-uso tabular-nums">{formatCurrency(item.governance.potential_monthly_savings_usd, currency, rate)}</span>
              </button>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

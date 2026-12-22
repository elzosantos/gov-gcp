import { useState } from 'react';
import { Copy, X } from 'lucide-react';
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Button } from '@/components/ui/button';
import { formatCurrency } from '@/lib/formatters';
import { useGovernanceStore } from '@/store/useGovernanceStore';
import { StatusBadge } from './StatusBadge';
import { REQUIRED_LABELS } from '@/engine/governanceRules';

const TABS = ['Resumo', 'Métricas', 'Relacionamentos', 'JSON'] as const;

export function ResourceInspectorDrawer() {
  const inspector = useGovernanceStore((s) => s.inspector);
  const closeInspector = useGovernanceStore((s) => s.closeInspector);
  const currency = useGovernanceStore((s) => s.currency);
  const usdToBrlRate = useGovernanceStore((s) => s.usdToBrlRate);
  const [tab, setTab] = useState<(typeof TABS)[number]>('Resumo');

  if (!inspector) return null;

  const { resource, resourceType, tableName } = inspector;
  const gov = resource.governance;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-xs">
      <aside className="flex h-full w-full max-w-lg flex-col border-l bg-card text-card-foreground shadow-2xl">
        <header className="flex items-start justify-between border-b px-5 py-4">
          <div className="min-w-0">
            <p className="text-xs font-mono text-muted-foreground">
              {resourceType} • {tableName}
            </p>
            <h2 className="mt-1 truncate text-base font-semibold">{resource.name}</h2>
            <p className="mt-0.5 text-xs text-muted-foreground font-mono">
              {resource.project_id}
            </p>
          </div>
          <Button variant="ghost" size="icon" onClick={closeInspector} aria-label="Fechar inspetor">
            <X className="h-4 w-4" />
          </Button>
        </header>

        <nav className="flex border-b px-3">
          {TABS.map((item) => (
            <button
              key={item}
              onClick={() => setTab(item)}
              className={`flex-1 border-b-2 px-2 py-3 text-xs font-medium ${
                tab === item ? 'border-primary text-primary' : 'border-transparent text-muted-foreground'
              }`}
            >
              {item}
            </button>
          ))}
        </nav>

        <div className="flex-1 space-y-5 overflow-y-auto p-5 text-sm">
          {tab === 'Resumo' && gov && (
            <section className="space-y-3 rounded-lg border bg-background/60 p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-muted-foreground">
                  Diagnóstico de Governança
                </span>
                <StatusBadge status={gov.status} />
              </div>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-muted-foreground">Custo Mensal Est.</span>
                  <p className="mt-0.5 font-semibold tabular-nums">
                    {formatCurrency(gov.estimated_monthly_cost_usd, currency, usdToBrlRate)}
                  </p>
                </div>
                <div>
                  <span className="text-muted-foreground">Economia Potencial</span>
                  <p className="mt-0.5 font-semibold text-status-em-uso tabular-nums">
                    {formatCurrency(gov.potential_monthly_savings_usd, currency, usdToBrlRate)}
                  </p>
                </div>
              </div>
              {gov.finding_reasons.length > 0 && (
                <div>
                  <span className="text-xs text-muted-foreground">Evidências</span>
                  <ul className="mt-1 list-disc space-y-1 pl-4 text-xs">
                    {gov.finding_reasons.map((reason) => (
                      <li key={reason}>{reason}</li>
                    ))}
                  </ul>
                </div>
              )}
              <div>
                <span className="text-xs text-muted-foreground">Ação Recomendada</span>
                <p className="mt-0.5 text-xs font-medium">{gov.recommended_action}</p>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div><span className="text-muted-foreground">Risco</span><p className="font-medium">{gov.risk_severity}</p></div>
                <div><span className="text-muted-foreground">Eficiência</span><p className="font-medium tabular-nums">{gov.efficiency_score}/100</p></div>
              </div>
            </section>
          )}

          {tab === 'Métricas' && (
            <section className="space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Métricas simuladas • 30 dias</h3>
              <div className="h-56 rounded-lg border p-3">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={[
                    { day: 'D1', cpu: 18, ram: 42, trafego: 12 },
                    { day: 'D7', cpu: 24, ram: 46, trafego: 18 },
                    { day: 'D14', cpu: 16, ram: 51, trafego: 22 },
                    { day: 'D21', cpu: 31, ram: 48, trafego: 16 },
                    { day: 'D30', cpu: 20, ram: 44, trafego: 28 },
                  ]}>
                    <XAxis dataKey="day" />
                    <YAxis />
                    <Tooltip />
                    <Area type="monotone" dataKey="cpu" name="CPU %" stroke="#60a5fa" fill="#60a5fa" fillOpacity={0.12} />
                    <Area type="monotone" dataKey="ram" name="RAM %" stroke="#22c55e" fill="#22c55e" fillOpacity={0.08} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
              <p className="text-xs text-muted-foreground">CPU, RAM, IOPS e tráfego são representações simuladas quando o recurso não expõe essas métricas no contrato.</p>
            </section>
          )}

          {tab === 'Relacionamentos' && (
            <section className="space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Relacionamentos</h3>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="rounded border px-2 py-1">{resource.project_id}</span>
                <span>→</span>
                <span className="rounded border px-2 py-1">{resourceType}</span>
                <span>→</span>
                <span className="rounded border px-2 py-1">{resource.region ?? resource.location ?? 'global'}</span>
              </div>
              <div className="rounded-lg border p-3">
                <p className="mb-2 text-xs font-medium">Labels</p>
                {REQUIRED_LABELS.map((label) => (
                  <div key={label} className="flex justify-between border-b py-1.5 text-xs last:border-0">
                    <span className="font-mono">{label}</span>
                    <span className={resource.labels[label] ? 'text-status-em-uso' : 'text-status-risco-critico'}>
                      {resource.labels[label] ?? 'ausente'}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}

          {tab === 'JSON' && (
          <section className="space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              JSON Bruto CloudQuery
            </h3>
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigator.clipboard?.writeText(JSON.stringify(resource, null, 2))}
            >
              <Copy className="mr-2 h-3.5 w-3.5" />Copiar JSON
            </Button>
            <pre className="max-h-72 overflow-auto rounded-lg border bg-background p-3 font-mono text-xs">
              {JSON.stringify(resource, null, 2)}
            </pre>
          </section>
          )}

        </div>
      </aside>
    </div>
  );
}

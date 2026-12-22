import { useEffect, useMemo, useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { governanceRepository } from '@/data/repositories/MockBigQueryRepository';
import { useGovernanceStore } from '@/store/useGovernanceStore';
import type { GovernanceDatasetSnapshot } from '@/types';
import { KpiCard } from '@/components/shared';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export function IamPage() {
  const filters = useGovernanceStore((s) => s.filters);
  const openInspector = useGovernanceStore((s) => s.openInspector);
  const [data, setData] = useState<GovernanceDatasetSnapshot | null>(null);
  const [tab, setTab] = useState('Políticas & Riscos');
  useEffect(() => { governanceRepository.getDatasetSnapshot(filters).then(setData); }, [filters]);
  const roles = useMemo(() => data ? [
    { name: 'Primitive', value: data.iamPolicyBindings.filter((x) => x.is_primitive_role).length },
    { name: 'Predefined', value: data.iamPolicyBindings.filter((x) => !x.is_primitive_role && !x.role.startsWith('roles/custom')).length },
    { name: 'Custom', value: data.iamPolicyBindings.filter((x) => x.role.includes('custom')).length },
  ] : [], [data]);
  const keyAge = useMemo(() => data ? [
    { name: '0–30d', value: data.serviceAccountKeys.filter((x) => x.age_days <= 30).length },
    { name: '31–90d', value: data.serviceAccountKeys.filter((x) => x.age_days > 30 && x.age_days <= 90).length },
    { name: '91–180d', value: data.serviceAccountKeys.filter((x) => x.age_days > 90 && x.age_days <= 180).length },
    { name: '>180d', value: data.serviceAccountKeys.filter((x) => x.age_days > 180).length },
  ] : [], [data]);
  if (!data) return null;
  const principals = new Set(data.iamPolicyBindings.map((x) => x.member)).size;
  const dormant = data.serviceAccounts.filter((x) => !x.last_authenticated_at);
  const rows = tab === 'Políticas & Riscos' ? data.iamPolicyBindings
    : tab === 'Service Accounts' ? data.serviceAccounts
    : tab === 'Chaves User-Managed' ? data.serviceAccountKeys : data.serviceAccounts.filter((x) => dormant.includes(x));

  return (
    <div className="mx-auto max-w-[1500px] space-y-4">
      <h1 className="text-xl font-semibold">IAM & Chaves</h1>
      <div className="grid gap-3 md:grid-cols-3 xl:grid-cols-7">
        <KpiCard title="Principals" value={String(principals)} />
        <KpiCard title="Primitive roles" value={String(data.iamPolicyBindings.filter((x) => x.is_primitive_role).length)} />
        <KpiCard title="Exposições públicas" value={String(data.iamPolicyBindings.filter((x) => x.member_type === 'allUsers' || x.member_type === 'allAuthenticatedUsers').length)} />
        <KpiCard title="Contas externas" value={String(data.iamPolicyBindings.filter((x) => x.is_external_member).length)} />
        <KpiCard title="Service Accounts" value={String(data.serviceAccounts.length)} />
        <KpiCard title="Chaves ativas" value={String(data.serviceAccountKeys.filter((x) => x.key_type === 'USER_MANAGED').length)} />
        <KpiCard title="Chaves >90d" value={String(data.serviceAccountKeys.filter((x) => x.age_days > 90).length)} />
      </div>
      <div className="flex gap-2">{['Políticas & Riscos','Service Accounts','Chaves User-Managed','Identidades Dormentes'].map((x)=><button key={x} onClick={()=>setTab(x)} className={`rounded-md border px-3 py-1.5 text-xs ${tab===x?'border-primary bg-primary/10 text-primary':'text-muted-foreground'}`}>{x}</button>)}</div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card><CardHeader><CardTitle>Distribuição de Roles</CardTitle></CardHeader><CardContent className="h-64"><ResponsiveContainer width="100%" height="100%"><BarChart data={roles}><CartesianGrid strokeDasharray="3 3"/><XAxis dataKey="name"/><YAxis/><Tooltip/><Bar dataKey="value" fill="#60a5fa"/></BarChart></ResponsiveContainer></CardContent></Card>
        <Card><CardHeader><CardTitle>Idade das chaves SA</CardTitle></CardHeader><CardContent className="h-64"><ResponsiveContainer width="100%" height="100%"><BarChart data={keyAge}><CartesianGrid strokeDasharray="3 3"/><XAxis dataKey="name"/><YAxis/><Tooltip/><Bar dataKey="value" fill="#f97316"/></BarChart></ResponsiveContainer></CardContent></Card>
      </div>
      <Card><CardHeader><CardTitle>{tab}</CardTitle></CardHeader><CardContent className="overflow-x-auto p-0"><table className="w-full text-xs"><thead className="border-b text-muted-foreground"><tr><th className="p-3 text-left">Usuário / Principal</th><th>Projeto</th><th>Permissão / Papel</th><th>Alerta</th></tr></thead><tbody>{rows.map((row) => {
        const r = row as unknown as { _cq_id: string; name: string; project_id: string; [key: string]: unknown };
        const primitive = Boolean(r.is_primitive_role);
        const dormantItem = 'last_authenticated_at' in r && !r.last_authenticated_at;
        const principal = 'member' in r ? String(r.member) : 'email' in r ? String(r.email) : 'service_account_email' in r ? String(r.service_account_email) : r.name;
        const roleName = 'role' in r ? String(r.role) : String(r.roles_count ?? '') ;
        const adminRole = 'role' in r && (
          String(r.role).toLowerCase() === 'roles/owner'
          || String(r.role).toLowerCase() === 'roles/editor'
          || String(r.role).toLowerCase().includes('admin')
        );
        const alert = adminRole ? 'ALERTA: acesso administrativo' : primitive ? 'Risco: primitive role' : dormantItem ? 'Dormente há mais de 60d' : 'Revisão periódica';
        return <tr key={r._cq_id} onClick={()=>openInspector({resourceType:'IAM',tableName:'gcp_iam',resource:r as never})} className="cursor-pointer border-b hover:bg-accent">
          <td className="p-3 font-mono">{principal}</td>
          <td className="p-3 text-center">{r.project_id}</td>
          <td className="p-3 font-mono">{roleName === '' ? 'Não informado' : roleName}</td>
          <td className="p-3"><span className={`inline-flex rounded-md px-2 py-1 text-[11px] font-semibold ${adminRole?'bg-status-risco-critico text-white':primitive||dormantItem?'text-status-risco-critico':'text-muted-foreground'}`}>{alert}</span></td>
        </tr>;
      })}</tbody></table></CardContent></Card>
    </div>
  );
}

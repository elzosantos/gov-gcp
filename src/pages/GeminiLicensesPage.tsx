import { useEffect, useMemo, useState } from 'react';
import { Download, Search } from 'lucide-react';
import { ColumnDef, flexRender, getCoreRowModel, getPaginationRowModel, getSortedRowModel, useReactTable } from '@tanstack/react-table';
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { governanceRepository } from '@/data/repositories/MockBigQueryRepository';
import { useGovernanceStore } from '@/store/useGovernanceStore';
import type { ExtGeminiLicense, GovernanceAnnotation, GovernanceDatasetSnapshot } from '@/types';
import { DataSourceBadge, KpiCard, StatusBadge } from '@/components/shared';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

type LicenseRow = ExtGeminiLicense & { governance: GovernanceAnnotation };

export function GeminiLicensesPage() {
  const filters = useGovernanceStore((s) => s.filters);
  const user = useGovernanceStore((s) => s.user);
  const openInspector = useGovernanceStore((s) => s.openInspector);
  const currency = useGovernanceStore((s) => s.currency);
  const rate = useGovernanceStore((s) => s.usdToBrlRate);
  const markForReview = useGovernanceStore((s) => s.markForReview);
  const [snapshot, setSnapshot] = useState<GovernanceDatasetSnapshot | null>(null);
  const [search, setSearch] = useState('');
  const [quick, setQuick] = useState('');
  const [selected, setSelected] = useState<Record<string, boolean>>({});

  useEffect(() => { governanceRepository.getDatasetSnapshot(filters).then(setSnapshot); }, [filters]);

  const rows = useMemo(() => (snapshot?.geminiLicenses ?? []).map((item) => item as LicenseRow), [snapshot]);
  const filtered = useMemo(() => rows.filter((row) => {
    const matchesSearch = `${row.user_email} ${row.department} ${row.sku_name}`.toLowerCase().includes(search.toLowerCase());
    const matchesQuick =
      !quick ||
      (quick === 'Inativas >30d' && row.days_inactive > 30) ||
      (quick === 'Inativas >60d' && row.days_inactive > 60) ||
      (quick === 'Órfãs / Desligados' && row.governance.status === 'ORFAO') ||
      (quick === 'Alto Engajamento' && row.days_inactive <= 7);
    return matchesSearch && matchesQuick;
  }), [rows, search, quick]);

  const formatUsd = (value: number) => currency === 'BRL'
    ? new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value * rate)
    : new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(value);
  const canAct = user.role === 'FinOps Lead' || user.role === 'Cloud Architect';
  const isReader = user.role === 'Viewer';
  const hideEmail = (email: string) => isReader ? `${email.slice(0, 2)}•••@${email.split('@')[1]}` : email;

  const columns = useMemo<ColumnDef<LicenseRow>[]>(() => [
    {
      id: 'select',
      header: ({ table }) => <input type="checkbox" checked={table.getIsAllPageRowsSelected()} onChange={table.getToggleAllPageRowsSelectedHandler()} />,
      cell: ({ row }) => <input type="checkbox" checked={row.getIsSelected()} onChange={row.getToggleSelectedHandler()} />,
    },
    { accessorKey: 'user_email', header: 'Usuário', cell: ({ getValue }) => <span className="font-mono text-xs">{hideEmail(String(getValue()))}</span> },
    { accessorKey: 'department', header: 'Departamento' },
    { accessorKey: 'sku_name', header: 'SKU', cell: ({ getValue }) => <span className="text-xs">{String(getValue())}</span> },
    { accessorKey: 'assigned_at', header: 'Atribuída em', cell: ({ getValue }) => <span className="tabular-nums">{new Date(String(getValue())).toLocaleDateString('pt-BR')}</span> },
    { accessorKey: 'last_active_at', header: 'Último uso', cell: ({ getValue }) => <span className="tabular-nums">{getValue() ? new Date(String(getValue())).toLocaleDateString('pt-BR') : 'Nunca / desconhecido'}</span> },
    { accessorKey: 'days_inactive', header: 'Sem acesso', cell: ({ getValue }) => <span className="tabular-nums">{String(getValue())} dias</span> },
    { accessorKey: 'governance.status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue<LicenseRow['governance']['status']>()} /> },
  ], [isReader]);

  const table = useReactTable({
    data: filtered,
    columns,
    state: { rowSelection: selected },
    onRowSelectionChange: setSelected,
    getRowId: (row) => row._cq_id,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize: 15 } },
  });

  if (!snapshot) return null;
  const active = rows.filter((row) => row.days_inactive <= 30).length;
  const low = rows.filter((row) => row.days_inactive > 30 && row.days_inactive <= 60).length;
  const inactive30 = rows.filter((row) => row.days_inactive > 30 && row.days_inactive <= 60).length;
  const inactive60 = rows.filter((row) => row.days_inactive > 60).length;
  const orphan = rows.filter((row) => row.governance.status === 'ORFAO').length;
  const monthlySavings = rows.filter((row) => row.days_inactive > 30).reduce((sum, row) => sum + row.monthly_cost_usd, 0);
  const adoption = rows.length ? (active / rows.length) * 100 : 0;
  const statusData = [
    { status: 'Ativa', value: rows.filter((row) => row.days_inactive <= 30).length },
    { status: 'Baixo uso', value: low },
    { status: 'Inativa 30–60d', value: inactive30 },
    { status: 'Inativa >60d', value: inactive60 },
    { status: 'Órfã', value: orphan },
  ];
  const departments = ['TI', 'Engenharia', 'Produto', 'Jurídico', 'Operações', 'Comercial'];
  const departmentData = departments.map((department) => {
    const list = rows.filter((row) => row.department === department);
    return { department, adoção: list.length ? (list.filter((row) => row.days_inactive <= 30).length / list.length) * 100 : 0 };
  });
  const skuData = [...new Set(rows.map((row) => row.sku_name))].map((sku) => {
    const list = rows.filter((row) => row.sku_name === sku);
    return { sku, adoção: list.length ? (list.filter((row) => row.days_inactive <= 30).length / list.length) * 100 : 0 };
  });
  const trendData = [7, 6, 5, 4, 3, 2].map((monthsAgo) => ({
    month: `M-${monthsAgo}`,
    adoção: Math.max(55, adoption - monthsAgo * 2.5),
  }));
  const selectedRows = table.getSelectedRowModel().rows.map((row) => row.original);
  const selectedSavings = selectedRows.reduce((sum, row) => sum + row.monthly_cost_usd, 0);

  const exportCsv = () => {
    const header = ['Email', 'Departamento', 'SKU', 'Atribuição', 'Último uso', 'Dias sem acesso', 'Economia mensal USD'];
    const lines = filtered.map((row) => [row.user_email, row.department, row.sku_name, row.assigned_at, row.last_active_at ?? '', row.days_inactive, row.days_inactive > 30 ? row.monthly_cost_usd : 0]);
    const csv = '\uFEFF' + [header, ...lines].map((line) => line.map((value) => `"${String(value).replaceAll('"', '""')}"`).join(';')).join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'cloud-space-realocacao-gemini.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="mx-auto max-w-[1500px] space-y-4">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold">Licenças Gemini</h1>
          <p className="mt-1 text-sm text-muted-foreground">Adoção, inatividade e realocação de licenças</p>
        </div>
        <div className="flex items-center gap-2">
          {isReader && <span className="rounded border px-2 py-1 text-[11px] text-status-subutilizado">PII restrita</span>}
          <DataSourceBadge mode="mock" />
        </div>
      </div>
      <div className="text-[11px] text-muted-foreground">Origem futura: <span className="font-mono">ext_gemini_licenses</span> via Admin SDK / Licensing API</div>

      <div className="grid gap-3 md:grid-cols-3 xl:grid-cols-7">
        <KpiCard title="Contratadas / atribuídas" value={`${rows.length} / ${rows.length}`} />
        <KpiCard title="Ativas 30d" value={String(active)} />
        <KpiCard title="Baixo uso" value={String(low)} />
        <KpiCard title="Inativas >30d / >60d" value={`${inactive30} / ${inactive60}`} />
        <KpiCard title="Contas órfãs" value={String(orphan)} />
        <KpiCard title="Adoção" value={`${adoption.toFixed(1)}%`} />
        <KpiCard title="Economia anual projetada" value={formatUsd(monthlySavings * 12)} />
      </div>

      <div className="grid gap-4 lg:grid-cols-4">
        <Card><CardHeader><CardTitle>Licenças por status</CardTitle></CardHeader><CardContent className="h-72"><ResponsiveContainer width="100%" height="100%"><BarChart data={statusData} layout="vertical"><CartesianGrid strokeDasharray="3 3" /><XAxis type="number" /><YAxis type="category" dataKey="status" width={100} tick={{ fontSize: 10 }} /><Tooltip /><Bar dataKey="value" fill="#60a5fa" /></BarChart></ResponsiveContainer></CardContent></Card>
        <Card><CardHeader><CardTitle>Adoção por departamento</CardTitle></CardHeader><CardContent className="h-72"><ResponsiveContainer width="100%" height="100%"><BarChart data={departmentData}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="department" tick={{ fontSize: 9 }} /><YAxis unit="%" /><Tooltip /><Bar dataKey="adoção" fill="#22c55e" /></BarChart></ResponsiveContainer></CardContent></Card>
        <Card><CardHeader><CardTitle>Adoção por SKU</CardTitle></CardHeader><CardContent className="h-72"><ResponsiveContainer width="100%" height="100%"><BarChart data={skuData}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="sku" tick={{ fontSize: 8 }} /><YAxis unit="%" /><Tooltip /><Bar dataKey="adoção" fill="#f59e0b" /></BarChart></ResponsiveContainer></CardContent></Card>
        <Card><CardHeader><CardTitle>Tendência mensal</CardTitle></CardHeader><CardContent className="h-72"><ResponsiveContainer width="100%" height="100%"><LineChart data={trendData}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="month" /><YAxis unit="%" /><Tooltip /><Line type="monotone" dataKey="adoção" name="Adoção mensal" stroke="#a78bfa" /></LineChart></ResponsiveContainer></CardContent></Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <CardTitle>780 usuários fictícios com licença</CardTitle>
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-2 rounded-md border px-3"><Search className="h-3.5 w-3.5 text-muted-foreground" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Email, departamento ou SKU" className="h-9 w-48 bg-transparent text-xs outline-none" /></div>
              <Button size="sm" variant="outline" onClick={exportCsv}><Download className="mr-2 h-4 w-4" />Exportar lista</Button>
            </div>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">{['Inativas >30d', 'Inativas >60d', 'Órfãs / Desligados', 'Alto Engajamento'].map((item) => <button key={item} onClick={() => setQuick(quick === item ? '' : item)} className={`rounded-full border px-3 py-1 text-xs ${quick === item ? 'border-primary bg-primary/10 text-primary' : 'text-muted-foreground'}`}>{item}</button>)}</div>
        </CardHeader>
        <CardContent className="overflow-x-auto p-0">
          <table className="w-full min-w-[1050px] text-sm">
            <thead className="border-b bg-muted/30 text-xs text-muted-foreground">{table.getHeaderGroups().map((headerGroup) => <tr key={headerGroup.id}>{headerGroup.headers.map((header) => <th key={header.id} className="px-3 py-2.5 text-left">{flexRender(header.column.columnDef.header, header.getContext())}</th>)}</tr>)}</thead>
            <tbody>{table.getRowModel().rows.map((row) => <tr key={row.id} onClick={() => openInspector({ resourceType: 'Licença Gemini', tableName: 'ext_gemini_licenses', resource: row.original })} className="cursor-pointer border-b hover:bg-accent">{row.getVisibleCells().map((cell) => <td key={cell.id} className="px-3 py-2.5">{flexRender(cell.column.columnDef.cell, cell.getContext())}</td>)}</tr>)}</tbody>
          </table>
          <div className="flex items-center justify-between border-t px-3 py-2 text-xs"><span>{table.getRowModel().rows.length} usuários nesta página</span><div className="flex gap-2"><Button size="sm" variant="outline" onClick={() => table.previousPage()} disabled={!table.getCanPreviousPage()}>Anterior</Button><Button size="sm" variant="outline" onClick={() => table.nextPage()} disabled={!table.getCanNextPage()}>Próxima</Button></div></div>
        </CardContent>
      </Card>

      {selectedRows.length > 0 && (
        <div className="fixed bottom-5 left-1/2 z-40 flex w-[calc(100%-2rem)] max-w-xl -translate-x-1/2 items-center justify-between rounded-lg border bg-card p-3 shadow-2xl">
          <div><p className="text-xs text-muted-foreground">Simulador de realocação • {selectedRows.length} licenças</p><p className="font-bold tabular-nums">{formatUsd(selectedSavings)} / mês</p></div>
          <Button size="sm" disabled={!canAct} title={!canAct ? 'Disponível para FinOps Lead ou Cloud Architect' : ''} onClick={() => markForReview(selectedRows.map((row) => row._cq_id))}>Candidata a revogação</Button>
        </div>
      )}
    </div>
  );
}

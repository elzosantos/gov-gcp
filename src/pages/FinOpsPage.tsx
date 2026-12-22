import { useEffect, useMemo, useState } from 'react';
import {
  ColumnDef,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  SortingState,
  useReactTable,
} from '@tanstack/react-table';
import { Download, Search } from 'lucide-react';
import { governanceRepository } from '@/data/repositories/MockBigQueryRepository';
import { getGovernedResources, ResourceWithGovernance } from '@/lib/governanceData';
import { formatCurrency, formatNumber } from '@/lib/formatters';
import { useGovernanceStore } from '@/store/useGovernanceStore';
import type { GovernanceDatasetSnapshot } from '@/types';
import { EmptyState, StatusBadge } from '@/components/shared';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

type WasteRow = ResourceWithGovernance & { idleDays: number; category: string };

export function FinOpsPage() {
  const filters = useGovernanceStore((state) => state.filters);
  const currency = useGovernanceStore((state) => state.currency);
  const rate = useGovernanceStore((state) => state.usdToBrlRate);
  const user = useGovernanceStore((state) => state.user);
  const markForReview = useGovernanceStore((state) => state.markForReview);
  const [snapshot, setSnapshot] = useState<GovernanceDatasetSnapshot | null>(null);
  const [tab, setTab] = useState('Todos');
  const [search, setSearch] = useState('');
  const [sorting, setSorting] = useState<SortingState>([{ id: 'saving', desc: true }]);
  const [rowSelection, setRowSelection] = useState<Record<string, boolean>>({});

  useEffect(() => {
    let active = true;
    governanceRepository.getDatasetSnapshot(filters).then((value) => {
      if (active) setSnapshot(value);
    });
    return () => { active = false; };
  }, [filters]);

  const rows = useMemo<WasteRow[]>(() => {
    if (!snapshot) return [];
    const resources = getGovernedResources(snapshot);
    return resources
      .filter((item) => ['SUBUTILIZADO', 'OCIOSO', 'ORFAO', 'CANDIDATO_DESCOMISSIONAMENTO'].includes(item.governance.status))
      .map((item) => {
        let category = 'Outros';
        if ('machine_type' in item) category = 'VMs & Compute';
        if ('disk_type' in item) category = 'Discos & Snapshots';
        if ('database_version' in item) category = 'Cloud SQL';
        if ('storage_class' in item) category = 'Storage';
        if ('accelerator_type' in item || 'idle_days' in item) category = 'AI/GPU & GKE';
        if ('department' in item) category = 'Licenças Gemini';
        if ('version_count' in item) category = 'AI/GPU & GKE';
        return {
          ...item,
          category,
          idleDays:
            'days_inactive' in item ? Number(item.days_inactive)
              : 'idle_days' in item ? Number(item.idle_days)
              : item.governance.status === 'CANDIDATO_DESCOMISSIONAMENTO' ? 90
              : item.governance.status === 'ORFAO' ? 120
              : 45,
        };
      });
  }, [snapshot]);

  const filteredRows = useMemo(() => rows.filter((row) => {
    const matchesTab =
      tab === 'Todos' ||
      (tab === 'VMs & Discos/Snapshots/IPs' && ['VMs & Compute', 'Discos & Snapshots'].includes(row.category)) ||
      (tab === 'Cloud SQL & Storage' && ['Cloud SQL', 'Storage'].includes(row.category)) ||
      (tab === 'AI/GPU & GKE' && row.category === 'AI/GPU & GKE') ||
      (tab === 'Licenças Gemini' && row.category === 'Licenças Gemini');
    const matchesSearch = `${row.name} ${row.project_id} ${row.governance.recommended_action}`.toLowerCase().includes(search.toLowerCase());
    return matchesTab && matchesSearch;
  }), [rows, tab, search]);

  const columns = useMemo<ColumnDef<WasteRow>[]>(() => [
    {
      id: 'select',
      header: ({ table }) => (
        <input
          type="checkbox"
          checked={table.getIsAllPageRowsSelected()}
          onChange={table.getToggleAllPageRowsSelectedHandler()}
          aria-label="Selecionar todas"
        />
      ),
      cell: ({ row }) => (
        <input
          type="checkbox"
          checked={row.getIsSelected()}
          onChange={row.getToggleSelectedHandler()}
          aria-label={`Selecionar ${row.original.name}`}
        />
      ),
    },
    { accessorKey: 'name', header: 'Recurso', cell: ({ row }) => (
      <button className="text-left" onClick={() => useGovernanceStore.getState().openInspector({ resourceType: row.original.category, tableName: 'governance-resource', resource: row.original })}>
        <span className="block font-mono text-xs font-medium">{row.original.name}</span>
        <span className="block text-[11px] text-muted-foreground">{row.original.project_id}</span>
      </button>
    ) },
    { accessorKey: 'category', header: 'Categoria' },
    { accessorKey: 'idleDays', header: 'Dias ocioso', cell: ({ getValue }) => <span className="tabular-nums">{formatNumber(Number(getValue()), 0)}</span> },
    { id: 'saving', accessorFn: (row) => row.governance.potential_monthly_savings_usd, header: 'Economia/mês', cell: ({ getValue }) => <span className="font-semibold text-status-em-uso tabular-nums">{formatCurrency(Number(getValue()), currency, rate)}</span>, sortingFn: 'basic' },
    { accessorFn: (row) => row.governance.status, header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue() as WasteRow['governance']['status']} /> },
    { accessorFn: (row) => row.governance.recommended_action, header: 'Ação recomendada', cell: ({ getValue }) => <span className="text-xs">{String(getValue())}</span> },
  ], [currency, rate]);

  const table = useReactTable({
    data: filteredRows,
    columns,
    state: { sorting, rowSelection },
    onSortingChange: setSorting,
    onRowSelectionChange: setRowSelection,
    getRowId: (row) => row._cq_id,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize: 12 } },
  });

  const selected = table.getSelectedRowModel().rows.map((row) => row.original);
  const selectedSavings = selected.reduce((sum, row) => sum + row.governance.potential_monthly_savings_usd, 0);
  const totalCost = snapshot
    ? getGovernedResources(snapshot).reduce((sum, item) => sum + item.governance.estimated_monthly_cost_usd, 0)
    : 0;
  const reduction = totalCost > 0 ? (selectedSavings / totalCost) * 100 : 0;
  const canAct = user.role === 'FinOps Lead';

  const exportCsv = () => {
    const header = ['Nome', 'Projeto', 'Categoria', 'Dias ocioso', 'Economia mensal USD', 'Status', 'Ação'];
    const lines = filteredRows.map((row) => [
      row.name,
      row.project_id,
      row.category,
      row.idleDays,
      row.governance.potential_monthly_savings_usd,
      row.governance.status,
      row.governance.recommended_action,
    ]);
    const csv = '\uFEFF' + [header, ...lines].map((line) =>
      line.map((value) => `"${String(value).replaceAll('"', '""')}"`).join(';'),
    ).join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'cloud-scope-finops.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  const tabs = ['Todos', 'VMs & Discos/Snapshots/IPs', 'Cloud SQL & Storage', 'AI/GPU & GKE', 'Licenças Gemini'];

  return (
    <div className="mx-auto max-w-[1600px] space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold">FinOps & Ociosidade</h1>
          <p className="mt-1 text-sm text-muted-foreground">Foco em desperdício, rightsizing e descomissionamento</p>
        </div>
        <Button variant="outline" size="sm" onClick={exportCsv}><Download className="mr-2 h-4 w-4" />Exportar CSV</Button>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Card><CardContent className="pt-5"><p className="text-xs text-muted-foreground">Desperdício mensal</p><p className="mt-1 text-xl font-bold tabular-nums">{formatCurrency(rows.reduce((sum, row) => sum + row.governance.potential_monthly_savings_usd, 0), currency, rate)}</p><p className="mt-1 text-[11px] text-muted-foreground">Valores fictícios estimados para o MVP</p></CardContent></Card>
        <Card><CardContent className="pt-5"><p className="text-xs text-muted-foreground">Recursos candidatos</p><p className="mt-1 text-xl font-bold tabular-nums">{formatNumber(rows.length, 0)}</p></CardContent></Card>
        <Card><CardContent className="pt-5"><p className="text-xs text-muted-foreground">Projeto legado</p><p className="mt-1 text-sm font-semibold">corp-portal-legado</p><p className="mt-1 text-[11px] text-status-descomissionamento">Migração/descomissionamento</p></CardContent></Card>
        <Card><CardContent className="pt-5"><p className="text-xs text-muted-foreground">Linha de corte</p><p className="mt-1 text-xl font-bold tabular-nums">30 dias</p></CardContent></Card>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <CardTitle>Alocação e desperdício</CardTitle>
            <div className="flex items-center gap-2 rounded-md border px-3">
              <Search className="h-3.5 w-3.5 text-muted-foreground" />
              <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Buscar..." className="h-9 bg-transparent text-xs outline-none" />
            </div>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {tabs.map((item) => (
              <button key={item} onClick={() => setTab(item)} className={`rounded-md border px-3 py-1.5 text-xs ${tab === item ? 'border-primary bg-primary/10 text-primary' : 'text-muted-foreground hover:bg-accent'}`}>
                {item}
              </button>
            ))}
          </div>
        </CardHeader>
        <CardContent className="overflow-x-auto p-0">
          {filteredRows.length === 0 ? (
            <EmptyState
              title="Nenhum desperdício encontrado"
              description="Os filtros atuais não retornaram recursos. Limpe a busca e os filtros rápidos para ampliar a análise."
              action={<Button size="sm" variant="outline" onClick={() => { setSearch(''); setTab('Todos'); useGovernanceStore.getState().resetFilters(); }}>Limpar filtros</Button>}
            />
          ) : (
          <table className="w-full min-w-[1050px] text-sm">
            <thead className="border-b bg-muted/30 text-xs text-muted-foreground">
              {table.getHeaderGroups().map((headerGroup) => (
                <tr key={headerGroup.id}>{headerGroup.headers.map((header) => (
                  <th key={header.id} className="px-3 py-2.5 text-left">
                    {header.isPlaceholder ? null : (
                      <button onClick={header.column.getToggleSortingHandler()} className="flex items-center gap-1">
                        {flexRender(header.column.columnDef.header, header.getContext())}
                        {{ asc: ' ↑', desc: ' ↓' }[header.column.getIsSorted() as string] ?? ''}
                      </button>
                    )}
                  </th>
                ))}</tr>
              ))}
            </thead>
            <tbody>
              {table.getRowModel().rows.map((row) => (
                <tr key={row.id} className="border-b last:border-0 hover:bg-accent/40">
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id} className="px-3 py-2.5">{flexRender(cell.column.columnDef.cell, cell.getContext())}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          )}
          {filteredRows.length > 0 && (
          <div className="flex items-center justify-between border-t px-3 py-2 text-xs">
            <span>{table.getRowModel().rows.length} itens nesta página</span>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" onClick={() => table.previousPage()} disabled={!table.getCanPreviousPage()}>Anterior</Button>
              <Button size="sm" variant="outline" onClick={() => table.nextPage()} disabled={!table.getCanNextPage()}>Próxima</Button>
            </div>
          </div>
          )}
        </CardContent>
      </Card>

      {selected.length > 0 && (
        <div className="fixed bottom-5 left-1/2 z-40 flex w-[calc(100%-2rem)] max-w-3xl -translate-x-1/2 items-center justify-between gap-4 rounded-lg border bg-card p-3 shadow-2xl">
          <div>
            <p className="text-xs text-muted-foreground">Simulador de Economia • {selected.length} selecionados</p>
            <p className="text-lg font-bold tabular-nums">{formatCurrency(selectedSavings, currency, rate)} / mês</p>
            <p className="text-xs text-status-em-uso tabular-nums">{formatCurrency(selectedSavings * 12, currency, rate)} / ano • {formatNumber(reduction, 1)}% do custo filtrado</p>
          </div>
          <Button
            size="sm"
            disabled={!canAct}
            title={canAct ? '' : 'Disponível para perfil FinOps Lead'}
            onClick={() => markForReview(selected.map((row) => row._cq_id))}
          >
            Marcar para Revisão
          </Button>
        </div>
      )}
    </div>
  );
}

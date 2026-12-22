import { useEffect, useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import { governanceRepository } from '@/data/repositories/MockBigQueryRepository';
import { useGovernanceStore } from '@/store/useGovernanceStore';
import type { GcpResourceBase, GovernanceAnnotation, GovernanceDatasetSnapshot } from '@/types';

interface SearchResult {
  resource: GcpResourceBase & { governance?: GovernanceAnnotation };
  resourceType: string;
  tableName: string;
}

export function GlobalSearch({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [query, setQuery] = useState('');
  const [items, setItems] = useState<SearchResult[]>([]);
  const openInspector = useGovernanceStore((state) => state.openInspector);

  useEffect(() => {
    if (!open) return;
    let active = true;
    governanceRepository.getDatasetSnapshot().then((snapshot) => {
      if (!active) return;
      const ignored = new Set(['billingExport', 'syncStatus']);
      const results: SearchResult[] = [];
      (Object.entries(snapshot) as [keyof GovernanceDatasetSnapshot, unknown][]).forEach(([key, value]) => {
        if (ignored.has(key) || !Array.isArray(value)) return;
        value.forEach((resource) => {
          if (resource && typeof resource === 'object' && 'name' in resource && '_cq_id' in resource) {
            const typed = resource as GcpResourceBase & { governance?: GovernanceAnnotation };
            results.push({ resource: typed, resourceType: key, tableName: String(key) });
          }
        });
      });
      setItems(results);
    });
    return () => { active = false; };
  }, [open]);

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return items.slice(0, 20);
    return items.filter((item) =>
      `${item.resource.name} ${item.resource.project_id} ${item.resource._cq_id} ${item.resourceType}`
        .toLowerCase()
        .includes(term),
    ).slice(0, 30);
  }, [items, query]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-start justify-center bg-black/60 p-4 pt-[12vh] backdrop-blur-sm" onMouseDown={onClose}>
      <div className="w-full max-w-xl overflow-hidden rounded-lg border bg-card shadow-2xl" onMouseDown={(event) => event.stopPropagation()}>
        <div className="flex items-center gap-3 border-b px-4">
          <Search className="h-4 w-4 text-muted-foreground" />
          <input
            autoFocus
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Buscar projeto, recurso ou ID..."
            className="h-12 flex-1 bg-transparent text-sm outline-none"
          />
          <button onClick={onClose} className="text-muted-foreground" aria-label="Fechar busca">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="max-h-[420px] overflow-y-auto p-2">
          {filtered.length === 0 ? (
            <p className="px-3 py-8 text-center text-sm text-muted-foreground">Nenhum recurso encontrado.</p>
          ) : filtered.map((item) => (
            <button
              key={item.resource._cq_id}
              className="flex w-full items-center justify-between rounded-md px-3 py-2 text-left hover:bg-accent"
              onClick={() => {
                openInspector({ resourceType: item.resourceType, tableName: item.tableName, resource: item.resource });
                onClose();
              }}
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{item.resource.name}</p>
                <p className="truncate font-mono text-xs text-muted-foreground">{item.resource.project_id}</p>
              </div>
              <span className="ml-3 text-xs text-muted-foreground">{item.resourceType}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

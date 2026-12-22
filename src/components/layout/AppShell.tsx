import {
  DollarSign,
  LayoutDashboard,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Server,
  Boxes,
  Database,
  HardDrive,
  BrainCircuit,
  BadgeCheck,
  KeyRound,
  LockKeyhole,
  Network,
  RefreshCw,
  Settings,
  Sun,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { DataSourceBadge, GlobalSearch, PageSkeleton, ResourceInspectorDrawer } from '@/components/shared';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useGovernanceStore } from '@/store/useGovernanceStore';
import type { LucideIcon } from 'lucide-react';
import { ACME_PROJECT_IDS, GCP_REGIONS } from '@/data/seed';
import sebraeLogo from '@/assets/logo-sebrae.jpg';

const NAV_ITEMS: Array<{ to: string; label: string; icon: LucideIcon; disabled?: boolean }> = [
  { to: '/', label: 'Visão Inicial', icon: LayoutDashboard },
  { to: '/finops', label: 'FinOps & Ociosidade', icon: DollarSign },
  { to: '/compute', label: 'Compute & Serverless', icon: Server },
  { to: '/gke', label: 'GKE', icon: Boxes },
  { to: '/sql', label: 'Cloud SQL', icon: Database },
  { to: '/storage', label: 'Cloud Storage', icon: HardDrive },
  { to: '/ai-platform', label: 'AI Platform / Vertex AI', icon: BrainCircuit },
  { to: '/gemini-licenses', label: 'Licenças Gemini', icon: BadgeCheck },
  { to: '/iam', label: 'IAM & Chaves', icon: KeyRound },
  { to: '/secrets', label: 'Secrets & API Keys', icon: LockKeyhole },
  { to: '/network-vitals', label: 'Rede & Recursos Vitais', icon: Network },
  { to: '/data-sync', label: 'Status Sync BigQuery', icon: RefreshCw },
];

export function AppShell() {
  const [searchOpen, setSearchOpen] = useState(false);
  const location = useLocation();
  const [routeLoading, setRouteLoading] = useState(false);
  const theme = useGovernanceStore((s) => s.theme);
  const toggleTheme = useGovernanceStore((s) => s.toggleTheme);
  const currency = useGovernanceStore((s) => s.currency);
  const toggleCurrency = useGovernanceStore((s) => s.toggleCurrency);
  const user = useGovernanceStore((s) => s.user);
  const sidebarCollapsed = useGovernanceStore((s) => s.sidebarCollapsed);
  const toggleSidebar = useGovernanceStore((s) => s.toggleSidebar);
  const projectIds = useGovernanceStore((s) => s.filters.projectIds);
  const setFilters = useGovernanceStore((s) => s.setFilters);
  const selectedProject = projectIds.length === 1 ? projectIds[0] : '';
  const regionIds = useGovernanceStore((s) => s.filters.regions);
  const selectedRegion = regionIds.length === 1 ? regionIds[0] : '';

  useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener('keydown', handleShortcut);
    return () => window.removeEventListener('keydown', handleShortcut);
  }, []);

  useEffect(() => {
    setRouteLoading(true);
    const timer = window.setTimeout(() => setRouteLoading(false), 180);
    return () => window.clearTimeout(timer);
  }, [location.pathname]);

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      <aside
        className={cn(
          'flex flex-col border-r border-[#102b72] bg-[#0b1f5c] text-white transition-all duration-200',
          sidebarCollapsed ? 'w-16' : 'w-64',
        )}
      >
        <div className="flex h-14 items-center justify-between border-b px-4">
          <NavLink
            to="/"
            className="flex min-w-0 items-center gap-2.5 overflow-hidden"
            title="Ir para Visão Inicial"
          >
            <div className="flex h-8 w-20 shrink-0 items-center justify-center overflow-hidden rounded-md bg-[#090d3c]">
              <img src={sebraeLogo} alt="Logo Sebrae" className="h-full w-full object-contain" />
            </div>
            {!sidebarCollapsed && (
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold leading-none">Cloud Space</p>
                <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                  Governança
                </p>
              </div>
            )}
          </NavLink>
          <Button
            variant="ghost"
            size="icon"
            onClick={toggleSidebar}
            aria-label="Alternar barra lateral"
            className="h-8 w-8 shrink-0 text-white hover:bg-white/10 hover:text-white"
          >
            {sidebarCollapsed ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <PanelLeftClose className="h-4 w-4" />
            )}
          </Button>
        </div>

        <nav className="flex-1 space-y-1 p-2.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            if (item.disabled) {
              return (
                <div
                  key={item.to}
                  className="flex cursor-not-allowed items-center gap-3 rounded-md px-3 py-2 text-xs font-medium text-muted-foreground/50"
                  title="Disponível nas próximas etapas"
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                </div>
              );
            }
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-3 rounded-md px-3 py-2 text-xs font-medium transition-colors',
                    isActive
                      ? 'bg-[#1746bd] text-white'
                      : 'text-white/70 hover:bg-white/10 hover:text-white',
                  )
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
              </NavLink>
            );
          })}
        </nav>

        <div className="border-t border-white/10 p-2.5">
          <NavLink
            to="/settings"
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 rounded-md px-3 py-2 text-xs font-medium transition-colors',
                isActive
                  ? 'bg-[#1746bd] text-white'
                  : 'text-white/70 hover:bg-white/10 hover:text-white',
              )
            }
          >
            <Settings className="h-4 w-4 shrink-0" />
            {!sidebarCollapsed && <span className="truncate">Configurações</span>}
          </NavLink>
        </div>
      </aside>

      <div className="flex flex-1 flex-col min-w-0">
        <header className="flex h-14 items-center justify-between border-b bg-card/60 px-6 backdrop-blur-xs">
          <div className="flex items-center gap-3">
            <DataSourceBadge mode="mock" />
            <span className="hidden text-xs text-muted-foreground sm:inline">
              Etapa 1 • Fundação Arquitetural
            </span>
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="project-filter" className="hidden text-[11px] text-muted-foreground md:block">
              Projeto
            </label>
            <select
              id="project-filter"
              value={selectedProject}
              onChange={(event) =>
                setFilters({ projectIds: event.target.value ? [event.target.value] : [] })
              }
              className="h-9 max-w-44 rounded-md border bg-background px-2 text-xs font-mono outline-none transition-colors focus:border-primary"
              aria-label="Filtrar por projeto"
            >
              <option value="">Todos os projetos</option>
              {ACME_PROJECT_IDS.map((projectId) => (
                <option key={projectId} value={projectId}>
                  {projectId}
                </option>
              ))}
            </select>
            <label htmlFor="region-filter" className="hidden text-[11px] text-muted-foreground md:block">
              Região
            </label>
            <select
              id="region-filter"
              value={selectedRegion}
              onChange={(event) =>
                setFilters({ regions: event.target.value ? [event.target.value] : [] })
              }
              className="h-9 max-w-44 rounded-md border bg-background px-2 text-xs font-mono outline-none transition-colors focus:border-primary"
              aria-label="Filtrar por região GCP"
            >
              <option value="">Todas as regiões</option>
              {GCP_REGIONS.map((region) => (
                <option key={region} value={region}>
                  {region}
                </option>
              ))}
            </select>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setSearchOpen(true)}
              className="hidden gap-2 sm:flex"
            >
              <Search className="h-3.5 w-3.5" />
              Buscar
              <kbd className="rounded border bg-muted px-1.5 py-0.5 font-mono text-[10px]">Ctrl K</kbd>
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={toggleCurrency}
              className="tabular-nums font-mono text-xs"
              title="Alternar moeda de exibição"
            >
              {currency === 'BRL' ? 'R$ (BRL)' : 'US$ (USD)'}
            </Button>
            <div className="hidden items-center gap-2 border-l pl-3 sm:flex">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-secondary text-xs font-semibold">
                {user.avatarInitials}
              </div>
              <div className="min-w-0">
                <p className="max-w-28 truncate text-xs font-medium">{user.name}</p>
                <p className="truncate text-[10px] text-muted-foreground">{user.role}</p>
              </div>
            </div>
            <Button
              variant="outline"
              size="icon"
              onClick={toggleTheme}
              aria-label="Alternar tema claro/escuro"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </Button>
          </div>
        </header>

        <main className="flex-1 p-6">
          {routeLoading ? <PageSkeleton /> : <Outlet />}
        </main>
      </div>

      <ResourceInspectorDrawer />
      <GlobalSearch open={searchOpen} onClose={() => setSearchOpen(false)} />
    </div>
  );
}

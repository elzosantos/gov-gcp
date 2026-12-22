import { create } from 'zustand';
import type {
  CurrencyCode,
  GcpResourceBase,
  GlobalFilters,
  GovernanceAnnotation,
  MockUserSession,
} from '@/types';

export type ThemeMode = 'dark' | 'light';

export interface InspectedResource {
  resourceType: string;
  tableName: string;
  resource: GcpResourceBase & { governance?: GovernanceAnnotation };
}

interface GovernanceStoreState {
  user: MockUserSession;
  theme: ThemeMode;
  currency: CurrencyCode;
  usdToBrlRate: number;
  filters: GlobalFilters;
  inspector: InspectedResource | null;
  sidebarCollapsed: boolean;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  setCurrency: (currency: CurrencyCode) => void;
  toggleCurrency: () => void;
  setFilters: (partial: Partial<GlobalFilters>) => void;
  resetFilters: () => void;
  openInspector: (item: InspectedResource) => void;
  closeInspector: () => void;
  toggleSidebar: () => void;
  reviewItems: Record<string, { reviewedAt: string; reviewer: string }>;
  reviewHistory: Array<{ resourceId: string; action: string; at: string; reviewer: string }>;
  markForReview: (resourceIds: string[]) => void;
}

const DEFAULT_FILTERS: GlobalFilters = {
  projectIds: [],
  regions: [],
  environments: [],
  statuses: [],
  searchQuery: '',
  dateRangeDays: 30,
};

function syncDocumentTheme(theme: ThemeMode) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  if (theme === 'dark') {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }
}

export const useGovernanceStore = create<GovernanceStoreState>((set) => ({
  user: {
    id: 'usr-finops-01',
    name: 'Marina Costa',
    email: 'marina.costa@cloudpulse.example',
    role: 'FinOps Lead',
    organization: 'CloudPulse Corp (Fictício)',
    avatarInitials: 'MC',
  },
  theme: 'dark',
  currency: 'BRL',
  usdToBrlRate: 5.85,
  filters: DEFAULT_FILTERS,
  inspector: null,
  sidebarCollapsed: false,

  setTheme: (theme) => {
    syncDocumentTheme(theme);
    set({ theme });
  },

  toggleTheme: () =>
    set((state) => {
      const next: ThemeMode = state.theme === 'dark' ? 'light' : 'dark';
      syncDocumentTheme(next);
      return { theme: next };
    }),

  setCurrency: (currency) => set({ currency }),

  toggleCurrency: () =>
    set((state) => ({ currency: state.currency === 'BRL' ? 'USD' : 'BRL' })),

  setFilters: (partial) =>
    set((state) => ({
      filters: { ...state.filters, ...partial },
    })),

  resetFilters: () => set({ filters: DEFAULT_FILTERS }),

  openInspector: (inspector) => set({ inspector }),

  closeInspector: () => set({ inspector: null }),

  toggleSidebar: () => set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
  reviewItems: {},
  reviewHistory: [],
  markForReview: (resourceIds) =>
    set((state) => {
      const at = new Date().toISOString();
      const entries = Object.fromEntries(
        resourceIds.map((resourceId) => [
          resourceId,
          { reviewedAt: at, reviewer: state.user.name },
        ]),
      );
      return {
        reviewItems: { ...state.reviewItems, ...entries },
        reviewHistory: [
          ...resourceIds.map((resourceId) => ({
            resourceId,
            action: 'Marcado para revisão',
            at,
            reviewer: state.user.name,
          })),
          ...state.reviewHistory,
        ].slice(0, 100),
      };
    }),
}));

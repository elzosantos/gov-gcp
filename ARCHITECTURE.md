# ARCHITECTURE.md — CloudPulse Governance

## 1. Visão Geral

O **CloudPulse Governance** é um console executivo de Governança GCP, **FinOps** e **SecOps**.
Na fase atual (**MVP Frontend**), a aplicação roda **100% no browser**, sem backend real e sem chamadas diretas a APIs externas ou ao BigQuery. Todos os dados são fictícios e sinalizados na interface como **"Modo MVP • Dados Simulados"**.

A arquitetura foi projetada desde o primeiro dia para permitir a transição limpa para produção, onde um **BFF (Backend for Frontend)** em **Cloud Run** executará queries parametrizadas no **BigQuery** populado pelo **CloudQuery** (`gcp_*`) e por pipelines complementares (`ext_*`).

---

## 2. Stack Tecnológica

| Camada | Tecnologia | Uso |
| --- | --- | --- |
| UI & Runtime | React 18 + TypeScript (`strict: true`) | Componentização tipada e segura |
| Build | Vite | Dev server rápido e bundle otimizado |
| Estilização | Tailwind CSS + componentes estilo shadcn/ui | Design System Light/Dark WCAG AA, `tabular-nums` |
| Ícones | `lucide-react` | Iconografia técnica consistente |
| Roteamento | `react-router-dom` | Navegação entre visões executivas e operacionais |
| Visualização | `recharts` | Gráficos interativos FinOps e SecOps |
| Tabelas Densas | `@tanstack/react-table` | Ordenação, paginação e seleção em massa |
| Estado Global | `zustand` | Auth mockada, filtros globais, moeda (`BRL`/`USD`), tema (`dark`/`light`) e inspetor |
| Datas & Locale | `date-fns` (`pt-BR`) | Formatação de timestamps e distâncias temporais |

---

## 3. Padrão Repository & Isolamento de Dados

**Regra arquitetural inviolável:** componentes React, páginas e hooks **nunca** importam dados mockados diretamente nem conhecem detalhes de SQL/BigQuery. Todo acesso a dados passa pela interface `IGovernanceRepository` (`src/data/repositories/IGovernanceRepository.ts`).

```
[Páginas & Componentes]
         │
         ▼
[IGovernanceRepository]  ◄── Contrato único de leitura
    ├── MockBigQueryRepository (MVP atual: lê seed determinístico com delay simulado)
    └── RestApiGovernanceRepository (Futuro: fetch/axios para BFF Cloud Run)
                                         │
                                         ▼
                                [BFF Cloud Run (REST/JSON)]
                                         │
                                         ▼
                                [BigQuery: gcp_* + ext_*]
```

### Como será feita a troca pelo BFF real

1. Criar `src/data/repositories/RestApiGovernanceRepository.ts` implementando `IGovernanceRepository`.
2. Cada método fará chamadas HTTP autenticadas (ex.: `GET /api/v1/compute/instances?project=...`) para o BFF no Cloud Run, protegido por Identity-Aware Proxy (IAP) ou OIDC/JWT.
3. O BFF executará SQL parametrizado (ou views materializadas) no BigQuery juntando tabelas `gcp_*` (CloudQuery) com `ext_gcp_billing_export` e métricas de Cloud Monitoring.
4. No ponto de injeção, alternar a implementação por `VITE_DATA_MODE=mock|api` e `VITE_API_BASE_URL`. O valor padrão do MVP é `mock`; componentes React não precisam conhecer a implementação.
5. Nenhuma página, tabela, gráfico ou regra de UI precisará ser reescrita.

---

## 4. Convenção de Pastas

```text
src/
├── components/
│   ├── charts/          # Wrappers Recharts padronizados (tema, tooltip, moeda)
│   ├── layout/          # AppShell, Sidebar, Topbar, filtros globais
│   ├── shared/          # StatusBadge, KpiCard, EmptyState, DataSourceBadge, ResourceInspectorDrawer
│   └── ui/              # Primitivos estilo shadcn/ui (Button, Badge, Card, Input, etc.)
├── data/
│   ├── repositories/    # IGovernanceRepository e implementações (Mock / futuro REST)
│   └── seed/            # Gerador determinístico de dados fictícios (Etapa 3)
├── engine/              # Motor centralizado de regras FinOps/SecOps, scoring e status
├── lib/                 # Utilitários (cn, formatadores de moeda/número/data pt-BR)
├── pages/               # Páginas de rota (Visão Executiva, FinOps, SecOps, Sync, etc.)
├── store/               # Store global Zustand (useGovernanceStore)
└── types/               # Contratos TypeScript fiéis ao schema CloudQuery (gcp_* / ext_*)
```

---

## 5. Design System & Semântica de Status

- **Tipografia:** `Inter` para UI e `JetBrains Mono` para IDs, projetos, IPs e payloads.
- **Números alinhados:** classe `.tabular-nums` (`font-variant-numeric: tabular-nums`) obrigatória em custos, percentuais, contadores, IPs e datas.
- **Cores semânticas de governança (Light e Dark com contraste WCAG AA):**
  - `EM_USO` — Verde
  - `SUBUTILIZADO` — Âmbar
  - `OCIOSO` — Laranja
  - `ORFAO` — Roxo / Slate alerta
  - `CANDIDATO_DESCOMISSIONAMENTO` — Magenta / Vermelho suave
  - `RISCO_CRITICO` — Vermelho

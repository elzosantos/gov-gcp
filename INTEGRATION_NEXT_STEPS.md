# Próximos passos de integração real

## 1. Troca do repository

Nenhum componente visual deve acessar BigQuery diretamente. O frontend continuará usando `IGovernanceRepository`.

Criar `src/data/repositories/RestApiGovernanceRepository.ts` e implementar todos os métodos de `IGovernanceRepository` usando HTTP autenticado para o BFF.

Ponto de troca recomendado:

```ts
export const governanceRepository: IGovernanceRepository =
  import.meta.env.VITE_DATA_MODE === 'api'
    ? new RestApiGovernanceRepository(import.meta.env.VITE_API_BASE_URL)
    : new MockBigQueryRepository();
```

## 2. Variáveis de ambiente

| Variável | Valores | Padrão |
| --- | --- | --- |
| `VITE_DATA_MODE` | `mock` ou `api` | `mock` |
| `VITE_API_BASE_URL` | URL base HTTPS do BFF, por exemplo `https://governance-bff.example.run.app` | obrigatório no modo `api` |

Nunca colocar service accounts, tokens, senhas ou certificados no Vite.

## 3. Contrato REST esperado

| Endpoint | Resposta esperada |
| --- | --- |
| `GET /api/v1/overview` | snapshot agregado para KPIs, scores e gráficos |
| `GET /api/v1/resources` | coleção paginada ou filtrada de recursos |
| `GET /api/v1/finops/waste` | recursos ociosos, órfãos e candidatos a rightsizing |
| `GET /api/v1/gemini-licenses` | licenças atribuídas, uso e metadados de adoção |
| `GET /api/v1/sync-status` | estado das tabelas gcp_* e ext_* |

Filtros globais podem ser enviados como query params: `projectIds`, `regions`, `environments`, `statuses`, `searchQuery` e `dateRangeDays`. O backend deve serializar respostas nos tipos existentes em `src/types/cloudquery.ts`.

## 4. Segurança em produção

- Proteger o BFF com Google Cloud IAP ou OIDC; validar identidade, grupos e claims no backend.
- Usar uma conta de serviço read-only dedicada ao BFF, com escopo mínimo por projeto/dataset.
- Não permitir SQL arbitrário vindo do browser.
- Usar queries parametrizadas e views materializadas para evitar scans amplos no BigQuery.
- Separar dados PII, mascarar emails para roles não autorizadas e aplicar auditoria server-side.
- Configurar CORS estrito, HTTPS, timeouts, limites de payload e retry controlado.

## 5. Estrutura documental CloudQuery

Esqueleto independente de provisionamento:

```yaml
kind: source
spec:
  name: gcp-acme
  path: cloudquery/plugin/gcp
  destinations: [bigquery-governance]
  spec:
    project_ids:
      - corp-prod-core
      - corp-prod-ecommerce
    tables:
      - gcp_compute_instances
      - gcp_compute_disks
      - gcp_sql_instances
      - gcp_storage_buckets
      - gcp_container_clusters
      - gcp_iam_policy_bindings
```

Tabelas complementares não pertencem ao plugin GCP e precisam de pipelines próprios:

- **Billing Export**: `ext_gcp_billing_export`
- **Cloud Monitoring / Recommender**: utilização, desperdício e métricas externas
- **Admin SDK / Licensing API**: `ext_gemini_licenses`
- **Budgets**: `ext_budget_alerts`
- **Status de sincronização**: `ext_sync_status`

Cada pipeline deve escrever `_cq_sync_time`, metadados de execução e chaves estáveis compatíveis com o contrato existente.

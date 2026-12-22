import { createGovernanceAnnotation, classifyComputeStatus } from '@/engine/governanceRules';
import type {
  ExtBillingExportRecord,
  ExtGeminiLicense,
  ExtSyncStatusRecord,
  GcpApiKey,
  GcpArtifactRegistryRepo,
  GcpBigQueryDataset,
  GcpCloudFunction,
  GcpCloudNat,
  GcpCloudRunService,
  GcpComputeAddress,
  GcpComputeDisk,
  GcpComputeInstance,
  GcpComputeSnapshot,
  GcpFirewallRule,
  GcpGkeCluster,
  GcpIamPolicyBinding,
  GcpKmsKey,
  GcpLoadBalancer,
  GcpLoggingSink,
  GcpMemorystoreInstance,
  GcpPubSubSubscription,
  GcpPubSubTopic,
  GcpResourceBase,
  GcpSecretManagerSecret,
  GcpServiceAccount,
  GcpServiceAccountKey,
  GcpSqlInstance,
  GcpStorageBucket,
  GcpVertexAiEndpoint,
  GcpVertexAiModel,
  GcpVertexAiNotebook,
  GcpVertexAgent,
  GcpVertexVectorIndex,
  GcpVpcNetwork,
  GcpVpcSubnet,
  GovernanceDatasetSnapshot,
} from '@/types';

export const ACME_FOLDERS = [
  { name: 'Produção Core', projects: ['corp-prod-core', 'corp-prod-ecommerce'] },
  { name: 'IA & Inovação', projects: ['corp-ai-agentspace', 'corp-ai-experiments'] },
  { name: 'Plataformas Legadas', projects: ['corp-portal-legado', 'corp-erp-bridge'] },
  { name: 'Dados & Analytics', projects: ['corp-data-lake-prod', 'corp-bi-sandbox'] },
  { name: 'Shared & Segurança', projects: ['corp-shared-vpc', 'corp-sec-governance'] },
] as const;

export const ACME_PROJECT_IDS = ACME_FOLDERS.flatMap((folder) => [...folder.projects]);
export const GCP_REGIONS = ['southamerica-east1', 'us-central1', 'us-east1', 'europe-west1'] as const;
const SYNC_TIME = '2026-12-22T12:00:00.000Z';
const SEED = 0xC10D1234;

function mulberry32(seed: number) {
  let value = seed >>> 0;
  return () => {
    value += 0x6D2B79F5;
    let result = value;
    result = Math.imul(result ^ (result >>> 15), result | 1);
    result ^= result + Math.imul(result ^ (result >>> 7), result | 61);
    return ((result ^ (result >>> 14)) >>> 0) / 4294967296;
  };
}

const random = mulberry32(SEED);
const int = (min: number, max: number) => Math.floor(random() * (max - min + 1)) + min;
const pick = <T>(values: readonly T[]): T => values[Math.floor(random() * values.length)] as T;
const fixed = (value: number, digits = 1) => Number(value.toFixed(digits));

function labels(project: string, i: number): Record<string, string> {
  const env = project.includes('sandbox') || project.includes('experiments') ? 'sandbox'
    : project.includes('legado') || project.includes('bridge') ? 'staging'
    : project.includes('shared') || project.includes('governance') ? 'shared' : 'prod';
  const result: Record<string, string> = {
    env,
    squad: pick(['core-platform', 'commerce', 'ai-lab', 'data', 'security']),
  };
  if (i % 4 !== 0) result.owner = pick(['finops.acme', 'platform.acme', 'data.acme', 'security.acme']);
  if (i % 5 !== 0) result.cost_center = `cc-${100 + (i % 8)}`;
  if (i % 7 !== 0) result.system = pick(['billing', 'erp', 'portal', 'analytics', 'agentspace']);
  return result;
}

function base(table: string, index: number, project = ACME_PROJECT_IDS[index % ACME_PROJECT_IDS.length] as string) {
  const region = pick(GCP_REGIONS);
  return {
    _cq_id: `cq-${table}-${String(index + 1).padStart(4, '0')}`,
    _cq_parent_id: null,
    _cq_source_name: 'gcp-acme-cloudquery',
    _cq_sync_time: SYNC_TIME,
    project_id: project,
    name: '',
    region,
    location: region,
    labels: labels(project, index),
  };
}

function annotate<T extends GcpResourceBase>(resource: T, options: Parameters<typeof createGovernanceAnnotation>[1] = {}): T & { governance: ReturnType<typeof createGovernanceAnnotation> } {
  return { ...resource, governance: createGovernanceAnnotation(resource, options) };
}

export function createSeedSnapshot(): GovernanceDatasetSnapshot {
  const computeInstances: GcpComputeInstance[] = [];
  for (let i = 0; i < 35; i++) {
    const project = ACME_PROJECT_IDS[i % ACME_PROJECT_IDS.length] as string;
    const region = pick(GCP_REGIONS);
    const machineType = pick(['n2-standard-4', 'n2-standard-8', 'e2-medium', 'c2-standard-4', 'g2-standard-4']);
    const status = i % 9 === 0 ? 'TERMINATED' : i % 17 === 0 ? 'SUSPENDED' : 'RUNNING';
    const cpu = i % 8 === 0 ? int(2, 5) : i % 3 === 0 ? int(8, 18) : int(25, 72);
    const memory = i % 8 === 0 ? int(4, 9) : int(30, 85);
    const item = {
      ...base('compute-instance', i, project),
      name: `vm-acme-${String(i + 1).padStart(2, '0')}`,
      region,
      zone: `${region}-${pick(['a', 'b', 'c'])}`,
      machine_type: machineType,
      status: status as GcpComputeInstance['status'],
      cpu_platform: pick(['Intel Ice Lake', 'AMD Milan', 'Intel Cascade Lake']),
      vcpus: machineType.includes('medium') ? 2 : machineType.includes('g2') ? 4 : 4,
      memory_gb: machineType.includes('e2') ? 4 : 16,
      is_spot: i % 6 === 0,
      has_public_ip: i % 11 === 0,
      external_ip: i % 11 === 0 ? `34.${int(100, 210)}.${int(10, 220)}.${int(10, 220)}` : null,
      internal_ip: `10.${int(10, 80)}.${int(1, 240)}.${int(10, 220)}`,
      network_name: project.includes('shared') ? 'vpc-shared-acme' : 'vpc-acme-main',
      service_account_email: i % 13 === 0 ? null : `sa-${i}@${project}.iam.gserviceaccount.com`,
      creation_timestamp: '2024-01-15T10:00:00Z',
      last_start_timestamp: '2026-12-20T08:30:00Z',
      avg_cpu_utilization_30d: cpu,
      avg_memory_utilization_30d: memory,
      network_egress_gb_30d: int(5, 260),
    };
    const classified = classifyComputeStatus(item);
    const cost = machineType.includes('g2') ? 420 : machineType.includes('n2') ? 180 : 85;
    computeInstances.push(annotate(item, {
      status: classified.status,
      riskScore: item.has_public_ip ? 35 : 8,
      efficiencyScore: cpu < 20 ? 25 : 85,
      estimatedCostUsd: cost,
      savingsUsd: classified.savingsUsd,
      reasons: cpu < 20 ? [`CPU média p95 de ${cpu.toFixed(1)}% nos últimos 30 dias.`] : classified.reasons,
      action: classified.status === 'EM_USO' ? 'Monitorar utilização.' : 'Redimensionar ou desativar a instância.',
    }));
  }

  const computeDisks: GcpComputeDisk[] = [];
  for (let i = 0; i < 55; i++) {
    const project = ACME_PROJECT_IDS[i % ACME_PROJECT_IDS.length] as string;
    const orphan = i < 12;
    const region = pick(GCP_REGIONS);
    const size = pick([20, 50, 100, 200, 500]);
    const item = {
      ...base('compute-disk', i, project),
      name: `disk-acme-${String(i + 1).padStart(2, '0')}`,
      zone: `${region}-${pick(['a', 'b', 'c'])}`,
      region,
      disk_type: pick(['pd-standard', 'pd-balanced', 'pd-ssd', 'pd-extreme', 'hyperdisk-balanced'] as const),
      size_gb: size,
      status: 'READY' as const,
      users: orphan ? [] : [`projects/${project}/zones/${region}-a/instances/vm-acme-${i % 35 + 1}`],
      is_attached: !orphan,
      last_attach_timestamp: orphan ? null : '2026-11-10T10:00:00Z',
      last_detach_timestamp: orphan ? '2026-09-01T10:00:00Z' : null,
      snapshot_schedule: i % 6 === 0 ? null : `policy-acme-${i % 5}`,
      encryption_type: i % 9 === 0 ? 'CMEK' as const : 'GOOGLE_MANAGED' as const,
    };
    const classified = classifyComputeStatus(item);
    computeDisks.push(annotate(item, {
      status: classified.status,
      efficiencyScore: orphan ? 10 : 88,
      estimatedCostUsd: fixed(size * 0.08),
      savingsUsd: orphan ? fixed(size * 0.08) : 0,
      reasons: classified.reasons,
      action: orphan ? 'Confirmar propriedade e excluir após retenção.' : 'Manter disco anexado.',
    }));
  }

  const computeSnapshots: GcpComputeSnapshot[] = [];
  for (let i = 0; i < 25; i++) {
    const project = ACME_PROJECT_IDS[i % ACME_PROJECT_IDS.length] as string;
    const old = i % 5 === 0;
    const region = pick(GCP_REGIONS);
    const item = {
      ...base('compute-snapshot', i, project),
      name: `snapshot-acme-${String(i + 1).padStart(2, '0')}`,
      region,
      source_disk: `disk-acme-${String((i % 55) + 1).padStart(2, '0')}`,
      disk_size_gb: pick([50, 100, 200, 500]),
      storage_bytes: int(10, 500) * 1024 * 1024,
      status: 'READY' as const,
      creation_timestamp: old ? '2025-01-10T10:00:00Z' : '2026-11-10T10:00:00Z',
      auto_created: i % 3 === 0,
      source_disk_exists: i % 7 !== 0,
    };
    computeSnapshots.push(annotate(item, {
      status: old ? 'CANDIDATO_DESCOMISSIONAMENTO' : 'EM_USO',
      efficiencyScore: old ? 15 : 90,
      estimatedCostUsd: fixed(item.disk_size_gb * 0.026),
      savingsUsd: old ? fixed(item.disk_size_gb * 0.026) : 0,
      reasons: old ? ['Snapshot criado há mais de 365 dias.'] : [],
      action: old ? 'Excluir snapshot obsoleto após validar retenção.' : 'Manter conforme política.',
    }));
  }

  const computeAddresses: GcpComputeAddress[] = [];
  for (let i = 0; i < 18; i++) {
    const project = ACME_PROJECT_IDS[i % ACME_PROJECT_IDS.length] as string;
    const region = pick(GCP_REGIONS);
    const inUse = i >= 6;
    const item = {
      ...base('compute-address', i, project),
      name: `address-acme-${String(i + 1).padStart(2, '0')}`,
      region,
      address: `35.${int(180, 220)}.${int(10, 240)}.${int(10, 240)}`,
      address_type: 'EXTERNAL' as const,
      ip_version: 'IPV4' as const,
      status: inUse ? 'IN_USE' as const : 'RESERVED' as const,
      users: inUse ? [`projects/${project}/global/forwardingRules/lb-${i}`] : [],
      network_tier: i % 5 === 0 ? 'STANDARD' as const : 'PREMIUM' as const,
      creation_timestamp: '2025-03-10T10:00:00Z',
    };
    computeAddresses.push(annotate(item, {
      status: inUse ? 'EM_USO' : 'ORFAO',
      efficiencyScore: inUse ? 90 : 10,
      estimatedCostUsd: inUse ? 0 : 7,
      savingsUsd: inUse ? 0 : 7,
      reasons: inUse ? [] : ['IP estático externo reservado sem associação.'],
      action: inUse ? 'Monitorar associação.' : 'Liberar endereço reservado não associado.',
    }));
  }

  const cloudRunServices: GcpCloudRunService[] = [];
  for (let i = 0; i < 22; i++) {
    const project = ACME_PROJECT_IDS[i % ACME_PROJECT_IDS.length] as string;
    const requests = i % 8 === 0 ? 0 : int(500, 90000);
    const region = pick(GCP_REGIONS);
    const item = {
      ...base('cloudrun-service', i, project),
      name: `run-acme-${String(i + 1).padStart(2, '0')}`,
      region,
      uri: `https://run-acme-${i + 1}-${project}.${region}.run.app`,
      ingress: i % 10 === 0 ? 'INGRESS_TRAFFIC_INTERNAL_ONLY' as const : 'INGRESS_TRAFFIC_ALL' as const,
      allows_unauthenticated: i % 12 === 0,
      min_instances: i % 7 === 0 ? 2 : 0,
      max_instances: pick([10, 20, 50]),
      cpu_limit: '1000m',
      memory_limit: '512Mi',
      last_deployed_at: '2026-10-01T10:00:00Z',
      requests_30d: requests,
      error_rate_30d: i % 13 === 0 ? 4.2 : fixed(random() * 1.2),
    };
    cloudRunServices.push(annotate(item, {
      status: requests === 0 ? 'OCIOSO' : i % 13 === 0 ? 'RISCO_CRITICO' : 'EM_USO',
      riskScore: item.allows_unauthenticated ? 55 : item.error_rate_30d > 3 ? 65 : 10,
      efficiencyScore: requests === 0 ? 15 : 82,
      estimatedCostUsd: item.min_instances > 0 ? 42 : 18,
      savingsUsd: requests === 0 ? 18 : 0,
      reasons: requests === 0 ? ['Sem tráfego nos últimos 60 dias.'] : item.allows_unauthenticated ? ['Serviço exposto sem autenticação.'] : [],
      action: requests === 0 ? 'Remover ou escalar a zero.' : item.allows_unauthenticated ? 'Exigir autenticação/IAM.' : 'Monitorar.',
    }));
  }

  const cloudFunctions: GcpCloudFunction[] = [];
  for (let i = 0; i < 15; i++) {
    const project = ACME_PROJECT_IDS[i % ACME_PROJECT_IDS.length] as string;
    const invocations = i % 5 === 0 ? 0 : int(100, 120000);
    const item = {
      ...base('cloud-function', i, project),
      name: `function-acme-${String(i + 1).padStart(2, '0')}`,
      runtime: pick(['nodejs20', 'python312', 'java21', 'go122']),
      generation: i % 4 === 0 ? 'GEN_1' as const : 'GEN_2' as const,
      trigger_type: pick(['HTTP', 'PUBSUB', 'STORAGE', 'EVENTARC'] as const),
      ingress_settings: i % 8 === 0 ? 'ALLOW_ALL' as const : 'ALLOW_INTERNAL_ONLY' as const,
      allows_unauthenticated: i % 8 === 0,
      available_memory_mb: pick([256, 512, 1024]),
      timeout_seconds: 60,
      invocations_30d: invocations,
      last_invoked_at: invocations === 0 ? null : '2026-12-20T10:00:00Z',
    };
    cloudFunctions.push(annotate(item, {
      status: invocations === 0 ? 'CANDIDATO_DESCOMISSIONAMENTO' : item.allows_unauthenticated ? 'RISCO_CRITICO' : 'EM_USO',
      riskScore: item.allows_unauthenticated ? 70 : invocations === 0 ? 20 : 5,
      efficiencyScore: invocations === 0 ? 10 : 88,
      estimatedCostUsd: invocations === 0 ? 8 : 18,
      savingsUsd: invocations === 0 ? 8 : 0,
      reasons: invocations === 0 ? ['Versão sem tráfego há mais de 60 dias.'] : item.allows_unauthenticated ? ['Função HTTP permite acesso não autenticado.'] : [],
      action: invocations === 0 ? 'Descomissionar função sem uso.' : 'Aplicar princípio de menor privilégio.',
    }));
  }

  const memorystoreInstances: GcpMemorystoreInstance[] = [];
  for (let i = 0; i < 5; i++) {
    const project = ACME_PROJECT_IDS[i % ACME_PROJECT_IDS.length] as string;
    const idle = i === 1 || i === 4;
    const item = {
      ...base('memorystore', i, project),
      name: `redis-acme-${i + 1}`,
      engine: 'REDIS' as const,
      tier: i % 2 === 0 ? 'STANDARD_HA' as const : 'BASIC' as const,
      memory_size_gb: pick([8, 16, 32, 64]),
      version: 'REDIS_7_0',
      auth_enabled: i % 4 !== 0,
      transit_encryption_mode: i % 3 === 0 ? 'DISABLED' as const : 'SERVER_AUTHENTICATION' as const,
      avg_hit_ratio_30d: idle ? int(5, 18) : int(70, 98),
      connections_avg_30d: idle ? int(0, 2) : int(20, 500),
    };
    memorystoreInstances.push(annotate(item, idle ? {
      status: 'OCIOSO',
      riskScore: item.transit_encryption_mode === 'DISABLED' ? 70 : 20,
      efficiencyScore: 15,
      estimatedCostUsd: 280,
      savingsUsd: 280,
      reasons: ['Instância Redis ociosa com baixa taxa de acertos e poucas conexões.'],
      action: 'Redimensionar ou desativar a instância.',
    } : item.transit_encryption_mode === 'DISABLED' ? {
      status: 'RISCO_CRITICO',
      riskScore: 75,
      reasons: ['Transit encryption está desabilitado.'],
      action: 'Habilitar SERVER_AUTHENTICATION.',
    } : {}));
  }

  const artifactRegistryRepos: GcpArtifactRegistryRepo[] = [];
  for (let i = 0; i < 10; i++) {
    const project = ACME_PROJECT_IDS[i % ACME_PROJECT_IDS.length] as string;
    const item = {
      ...base('artifact-registry', i, project),
      name: `registry-acme-${i + 1}`,
      format: i % 3 === 0 ? 'PYTHON' as const : i % 2 === 0 ? 'DOCKER' as const : 'MAVEN' as const,
      mode: i % 7 === 0 ? 'REMOTE_REPOSITORY' as const : 'STANDARD_REPOSITORY' as const,
      size_gb: int(5, 900),
      packages_count: int(20, 500),
      cleanup_policy_enabled: i % 4 !== 0,
      vulnerability_scanning_enabled: i % 5 !== 0,
      critical_cves_count: i % 6 === 0 ? int(3, 20) : int(0, 2),
    };
    artifactRegistryRepos.push(annotate(item, {
      status: item.critical_cves_count > 2 ? 'RISCO_CRITICO' : item.cleanup_policy_enabled ? 'EM_USO' : 'SUBUTILIZADO',
      riskScore: item.critical_cves_count > 2 ? 85 : item.vulnerability_scanning_enabled ? 15 : 45,
      efficiencyScore: item.cleanup_policy_enabled ? 85 : 35,
      reasons: [
        ...(item.critical_cves_count > 2 ? [`Repositório possui ${item.critical_cves_count} CVEs críticas.`] : []),
        ...(!item.cleanup_policy_enabled ? ['Sem política de limpeza de tags antigas.'] : []),
      ],
      action: item.critical_cves_count > 2 ? 'Bloquear imagens vulneráveis e recriar versões.' : 'Configurar limpeza e scans.',
    }));
  }

  const loggingSinks: GcpLoggingSink[] = [];
  for (let i = 0; i < 10; i++) {
    const project = ACME_PROJECT_IDS[i % ACME_PROJECT_IDS.length] as string;
    const auditSinkMissing = i === 7;
    const item = {
      ...base('logging-sink', i, project),
      name: auditSinkMissing ? 'sink-audit-central-missing' : `sink-acme-${i + 1}`,
      destination: auditSinkMissing ? 'logging.googleapis.com' : `bigquery.googleapis.com/projects/acme-central/datasets/logs_${i}`,
      filter: auditSinkMissing ? 'cloudaudit.googleapis.com' : 'severity >= WARNING',
      disabled: i === 9,
      include_children: i % 3 === 0,
      exported_gb_30d: int(5, 900),
    };
    loggingSinks.push(annotate(item, auditSinkMissing ? {
      status: 'RISCO_CRITICO',
      riskScore: 90,
      reasons: ['Projeto sem export central de audit log.'],
      action: 'Criar sink central de audit logs.',
    } : item.disabled ? {
      status: 'SUBUTILIZADO',
      riskScore: 35,
      reasons: ['Sink de logging desabilitado.'],
      action: 'Reativar ou remover sink obsoleto.',
    } : {}));
  }

  const budgets: import('@/types').ExtBudgetAlert[] = [];
  for (let i = 0; i < 10; i++) {
    const project = ACME_PROJECT_IDS[i % ACME_PROJECT_IDS.length] as string;
    const missingBudget = i === 3 || i === 8;
    budgets.push(annotate({
      ...base('budget-alert', i, project),
      name: missingBudget ? `budget-missing-${project}` : `budget-acme-${project}`,
      budget_name: missingBudget ? 'NÃO CONFIGURADO' : `billing/budgets/acme-${i}`,
      amount_usd: int(5000, 80000),
      alert_threshold_pct: 80,
      actual_spend_usd: int(3000, 90000),
      alert_enabled: !missingBudget,
      forecast_exceeded: missingBudget,
    }, missingBudget ? {
      status: 'RISCO_CRITICO',
      riskScore: 85,
      reasons: ['Projeto sem budget alert configurado.'],
      action: 'Criar budget e canais de alerta.',
    } : {}));
  }

  const billingExport: ExtBillingExportRecord[] = [];
  const services = [
    ['Compute Engine', 'N1/N2 custom instance'],
    ['Cloud SQL', 'SQL instance usage'],
    ['Vertex AI', 'GPU and prediction usage'],
    ['Cloud Storage', 'Standard storage'],
  ] as const;
  let billingIndex = 0;
  for (let month = 0; month < 6; month++) {
    const monthDate = `2026-${String(7 + month).padStart(2, '0')}-01`;
    for (let projectIndex = 0; projectIndex < ACME_PROJECT_IDS.length; projectIndex++) {
      const project = ACME_PROJECT_IDS[projectIndex] as string;
      for (const [service, sku] of services) {
        const cost = int(1800, 26000) * (month === 5 ? 1.12 : 1);
        billingExport.push({
          _cq_id: `cq-billing-${String(billingIndex++).padStart(5, '0')}`,
          _cq_parent_id: null,
          _cq_source_name: 'billing-export-simulated',
          _cq_sync_time: SYNC_TIME,
          billing_account_id: 'fict-billing-acme-0001',
          project_id: project,
          service_description: service,
          sku_description: sku,
          usage_start_date: monthDate,
          region: pick(GCP_REGIONS),
          cost_usd: cost,
          credits_usd: fixed(cost * 0.04),
          net_cost_usd: fixed(cost * 0.96),
          labels: labels(project, billingIndex),
        });
      }
    }
  }

  const syncStatus: ExtSyncStatusRecord[] = [];
  const syncTables = [
    'gcp_compute_instances', 'gcp_compute_disks', 'gcp_compute_snapshots', 'gcp_compute_addresses',
    'gcp_cloudrun_services', 'gcp_cloudfunctions_functions', 'gcp_sql_instances', 'gcp_storage_buckets',
    'gcp_bigquery_datasets', 'gcp_container_clusters', 'gcp_aiplatform_endpoints', 'ext_gemini_licenses',
    'gcp_iam_policy_bindings', 'gcp_iam_service_accounts', 'gcp_iam_service_account_keys',
    'gcp_secretmanager_secrets', 'gcp_apikeys_keys', 'gcp_kms_crypto_keys', 'gcp_compute_networks',
    'gcp_compute_subnetworks', 'gcp_compute_firewalls', 'gcp_compute_routers_nats',
    'gcp_compute_forwarding_rules', 'gcp_pubsub_topics', 'gcp_artifactregistry_repositories',
    'gcp_logging_sinks', 'ext_gcp_billing_export', 'ext_sync_status',
  ];
  syncTables.forEach((table, i) => {
    syncStatus.push({
      table_name: table,
      source_plugin: table.startsWith('ext_gemini') ? 'admin-sdk'
        : table.startsWith('ext_gcp_billing') ? 'billing-export'
        : table.startsWith('ext_sync') ? 'cloudquery-gcp'
        : i % 9 === 0 ? 'cloud-monitoring' : 'cloudquery-gcp',
      last_sync_at: i === 7 ? '2026-12-21T08:30:00Z' : SYNC_TIME,
      sync_status: i === 7 ? 'ERRO_SIMULADO' : i === 19 ? 'ATRASADO' : 'SUCCESS',
      rows_synced: int(20, 400),
      duration_seconds: fixed(random() * 8 + 0.2),
    });
  });

  return {
    computeInstances,
    computeDisks,
    computeSnapshots,
    computeAddresses,
    cloudRunServices,
    cloudFunctions,
    sqlInstances,
    storageBuckets,
    bigQueryDatasets,
    gkeClusters,
    memorystoreInstances,
    vertexAiEndpoints,
    vertexAiNotebooks,
    vertexAiModels,
    vertexVectorIndexes,
    vertexAgents,
    geminiLicenses,
    iamPolicyBindings,
    serviceAccounts,
    serviceAccountKeys,
    secretManagerSecrets,
    apiKeys,
    kmsKeys,
    vpcNetworks,
    vpcSubnets,
    firewallRules,
    cloudNats,
    loadBalancers,
    pubSubTopics,
    pubSubSubscriptions,
    artifactRegistryRepos,
    loggingSinks,
    budgets,
    billingExport,
    syncStatus,
  };
}

  const sqlInstances: GcpSqlInstance[] = [];
  for (let i = 0; i < 12; i++) {
    const project = ACME_PROJECT_IDS[i % ACME_PROJECT_IDS.length] as string;
    const region = pick(GCP_REGIONS);
    const cpu = i % 4 === 0 ? int(2, 5) : int(20, 75);
    const publicIp = i % 5 === 0;
    const item = {
      ...base('sql-instance', i, project),
      name: `sql-acme-${String(i + 1).padStart(2, '0')}`,
      region,
      database_version: pick(['POSTGRES_15', 'MYSQL_8_0', 'SQLSERVER_2022_STANDARD']),
      tier: i % 6 === 0 ? 'db-custom-2-7680' : 'db-n1-standard-2',
      state: 'RUNNABLE' as const,
      availability_type: i % 3 === 0 ? 'REGIONAL' as const : 'ZONAL' as const,
      storage_size_gb: pick([100, 250, 500, 1000]),
      storage_auto_resize: i % 4 !== 0,
      backup_enabled: i % 5 !== 0,
      require_ssl: i % 7 !== 0,
      has_public_ip: publicIp,
      authorized_networks: publicIp ? ['0.0.0.0/0'] : ['10.0.0.0/8'],
      avg_cpu_utilization_30d: cpu,
      active_connections_avg_30d: i % 4 === 0 ? pick([0, 1, 2]) : int(8, 90),
    };
    const publicRisk = publicIp || item.authorized_networks.includes('0.0.0.0/0');
    sqlInstances.push(annotate(item, {
      status: cpu < 5 ? 'SUBUTILIZADO' : publicRisk ? 'RISCO_CRITICO' : 'EM_USO',
      riskScore: publicRisk ? 85 : i % 5 === 0 ? 60 : 10,
      efficiencyScore: cpu < 5 ? 20 : 82,
      estimatedCostUsd: item.availability_type === 'REGIONAL' ? 260 : 130,
      savingsUsd: cpu < 5 ? 90 : 0,
      reasons: [
        ...(cpu < 5 ? [`CPU média de ${cpu}% nos últimos 30 dias e poucas conexões.`] : []),
        ...(publicRisk ? ['Cloud SQL expõe IP público com rede autorizada 0.0.0.0/0.'] : []),
      ],
      action: publicRisk ? 'Remover IP público e restringir authorized networks.' : cpu < 5 ? 'Redimensionar tier ou desativar HA.' : 'Monitorar.',
    }));
  }

  const storageBuckets: GcpStorageBucket[] = [];
  for (let i = 0; i < 28; i++) {
    const project = ACME_PROJECT_IDS[i % ACME_PROJECT_IDS.length] as string;
    const publicBucket = i === 4 || i === 19;
    const cold = i % 4 === 0;
    const lifecycle = i >= 10 && i < 20;
    const item = {
      ...base('storage-bucket', i, project),
      name: `acme-${project}-bucket-${String(i + 1).padStart(2, '0')}`,
      storage_class: pick(['STANDARD', 'NEARLINE', 'COLDLINE', 'ARCHIVE'] as const),
      public_access_prevention: publicBucket ? 'inherited' as const : 'enforced' as const,
      uniform_bucket_level_access: i % 3 !== 0,
      is_publicly_accessible: publicBucket,
      versioning_enabled: i % 5 !== 0,
      lifecycle_rules_count: lifecycle ? 0 : int(1, 4),
      size_gb: int(40, 4200),
      object_count: int(100, 500000),
      retention_policy_days: i % 9 === 0 ? 365 : null,
    };
    storageBuckets.push(annotate(item, {
      status: publicBucket ? 'RISCO_CRITICO' : cold && item.lifecycle_rules_count === 0 ? 'SUBUTILIZADO' : 'EM_USO',
      riskScore: publicBucket ? 95 : item.public_access_prevention === 'inherited' ? 45 : 8,
      efficiencyScore: cold ? 35 : 90,
      estimatedCostUsd: fixed(item.size_gb * (item.storage_class === 'STANDARD' ? 0.023 : 0.006)),
      savingsUsd: cold ? fixed(item.size_gb * 0.012) : 0,
      reasons: [
        ...(publicBucket ? ['Bucket acessível publicamente via allUsers.'] : []),
        ...(cold ? ['Bucket Standard sem leitura há mais de 90 dias.'] : []),
        ...(item.lifecycle_rules_count === 0 ? ['Sem Lifecycle Policy configurada.'] : []),
      ],
      action: publicBucket ? 'Bloquear acesso público e revisar IAM.' : cold ? 'Mover para Nearline/Coldline ou excluir objetos obsoletos.' : 'Manter.',
    }));
  }

  const bigQueryDatasets: GcpBigQueryDataset[] = [];
  for (let i = 0; i < 20; i++) {
    const project = ACME_PROJECT_IDS[i % ACME_PROJECT_IDS.length] as string;
    const giant = i % 6 === 0;
    const item = {
      ...base('bigquery-dataset', i, project),
      name: `dataset_acme_${String(i + 1).padStart(2, '0')}`,
      dataset_id: `dataset_acme_${String(i + 1).padStart(2, '0')}`,
      default_table_expiration_ms: i % 4 === 0 ? null : 7776000000,
      total_bytes: giant ? int(600, 1800) * 1024 * 1024 * 1024 : int(5, 260) * 1024 * 1024 * 1024,
      tables_count: int(3, 60),
      is_public_access: i === 7,
      encryption_type: i % 8 === 0 ? 'CMEK' as const : 'GOOGLE_MANAGED' as const,
      queries_30d: i % 5 === 0 ? 0 : int(20, 9000),
      scanned_tb_30d: fixed(random() * 40),
    };
    bigQueryDatasets.push(annotate(item, {
      status: item.is_public_access ? 'RISCO_CRITICO' : item.queries_30d === 0 ? 'SUBUTILIZADO' : 'EM_USO',
      riskScore: item.is_public_access ? 92 : 10,
      efficiencyScore: item.queries_30d === 0 ? 25 : 85,
      estimatedCostUsd: fixed(item.scanned_tb_30d * 6.25),
      savingsUsd: giant ? 180 : item.queries_30d === 0 ? 40 : 0,
      reasons: [
        ...(item.is_public_access ? ['Dataset com permissão pública indevida.'] : []),
        ...(item.queries_30d === 0 ? ['Tabelas sem query há mais de 90 dias.'] : []),
        ...(giant ? ['Dataset gigante sem política clara de expiração/particionamento.'] : []),
      ],
      action: item.is_public_access ? 'Remover permissões públicas.' : giant ? 'Particionar, clusterizar e definir expiração.' : 'Monitorar.',
    }));
  }

  const gkeClusters: GcpGkeCluster[] = [];
  for (let i = 0; i < 6; i++) {
    const project = ACME_PROJECT_IDS[i % ACME_PROJECT_IDS.length] as string;
    const eol = i === 2;
    const insecure = i === 4;
    const item = {
      ...base('gke-cluster', i, project),
      name: `gke-acme-${String(i + 1).padStart(2, '0')}`,
      autopilot_enabled: i % 2 === 1,
      current_master_version: eol ? '1.27.16-gke.1200' : pick(['1.32.3-gke.100', '1.33.2-gke.200']),
      node_count: i % 2 === 1 ? 3 : int(6, 20),
      node_pools_count: i % 2 === 1 ? 1 : int(2, 4),
      private_cluster: !insecure,
      workload_identity_enabled: !insecure,
      network_policy_enabled: !insecure,
      binary_authorization_enabled: i !== 3,
      avg_cpu_requested_pct: int(75, 95),
      avg_memory_requested_pct: int(70, 92),
    };
    gkeClusters.push(annotate(item, {
      status: eol || insecure ? 'RISCO_CRITICO' : item.avg_cpu_requested_pct > 85 ? 'SUBUTILIZADO' : 'EM_USO',
      riskScore: eol ? 88 : insecure ? 82 : 20,
      efficiencyScore: item.avg_cpu_requested_pct > 85 ? 30 : 80,
      estimatedCostUsd: item.autopilot_enabled ? 320 : 680,
      savingsUsd: item.avg_cpu_requested_pct > 85 ? 180 : 0,
      reasons: [
        eol ? 'Cluster em versão antiga/EOL de Kubernetes.' : '',
        insecure ? 'Endpoint público sem Workload Identity ou Network Policy.' : '',
        'Requests de nodes muito maiores que o uso real.',
      ].filter((reason): reason is string => reason.length > 0),
      action: insecure ? 'Privatizar endpoint e habilitar Workload Identity/Network Policy.' : eol ? 'Planejar upgrade do control plane e nodes.' : 'Redimensionar requests de node pools.',
    }));
  }

  const vertexAiEndpoints: GcpVertexAiEndpoint[] = [];
  for (let i = 0; i < 10; i++) {
    const project = ACME_PROJECT_IDS[i % ACME_PROJECT_IDS.length] as string;
    const gpuIdle = i < 3;
    const item = {
      ...base('vertex-endpoint', i, project),
      name: `vertex-endpoint-${String(i + 1).padStart(2, '0')}`,
      endpoint_id: `endpoint-${1000 + i}`,
      deployed_models_count: gpuIdle ? 2 : int(1, 4),
      machine_type: gpuIdle ? 'n1-standard-16' : pick(['n1-standard-4', 'n1-standard-8']),
      accelerator_type: gpuIdle ? 'NVIDIA_TESLA_T4' : null,
      accelerator_count: gpuIdle ? 1 : 0,
      min_replica_count: gpuIdle ? 1 : int(1, 2),
      max_replica_count: 4,
      predictions_30d: gpuIdle ? 0 : int(100, 300000),
      last_prediction_at: gpuIdle ? null : '2026-12-21T10:00:00Z',
    };
    vertexAiEndpoints.push(annotate(item, {
      status: gpuIdle ? 'OCIOSO' : 'EM_USO',
      efficiencyScore: gpuIdle ? 5 : 90,
      estimatedCostUsd: gpuIdle ? 950 : 180,
      savingsUsd: gpuIdle ? 950 : 0,
      reasons: gpuIdle ? ['Nó GPU dedicado com zero tráfego nos últimos 30 dias.'] : [],
      action: gpuIdle ? 'Excluir endpoint ou reduzir replica mínima para zero.' : 'Monitorar.',
    }));
  }

  const vertexAiNotebooks: GcpVertexAiNotebook[] = [];
  for (let i = 0; i < 8; i++) {
    const project = ACME_PROJECT_IDS[i % ACME_PROJECT_IDS.length] as string;
    const idle = i < 3;
    vertexAiNotebooks.push(annotate({
      ...base('vertex-notebook', i, project),
      name: `workbench-acme-${String(i + 1).padStart(2, '0')}`,
      runtime: i % 4 === 0 ? 'GPU' : 'CPU',
      machine_type: i % 4 === 0 ? 'n1-standard-8' : 'e2-standard-4',
      state: idle ? 'RUNNING' : 'STOPPED',
      idle_days: idle ? int(15, 45) : int(0, 5),
      monthly_cost_usd: idle ? 260 : 90,
    }, {
      status: idle ? 'OCIOSO' : 'EM_USO',
      efficiencyScore: idle ? 10 : 92,
      estimatedCostUsd: idle ? 260 : 90,
      savingsUsd: idle ? 260 : 0,
      reasons: idle ? [`Notebook ligado sem uso há ${int(15, 45)} dias.`] : [],
      action: idle ? 'Parar ou agendar encerramento automático.' : 'Manter.',
    }));
  }

  const vertexAiModels: GcpVertexAiModel[] = [];
  for (let i = 0; i < 10; i++) {
    const project = ACME_PROJECT_IDS[i % ACME_PROJECT_IDS.length] as string;
    const unused = i % 4 === 0;
    vertexAiModels.push(annotate({
      ...base('vertex-model', i, project),
      name: `model-acme-${String(i + 1).padStart(2, '0')}`,
      model_id: `projects/${project}/locations/us-central1/models/model-${i}`,
      framework: pick(['TensorFlow', 'PyTorch', 'Scikit-learn', 'Custom']),
      version_count: int(2, 12),
      last_used_at: unused ? null : '2026-12-10T10:00:00Z',
      storage_gb: int(5, 260),
    }, unused ? {
      status: 'CANDIDATO_DESCOMISSIONAMENTO',
      efficiencyScore: 20,
      savingsUsd: 20,
      reasons: ['Modelo sem uso nos últimos 90 dias.'],
      action: 'Arquivar versões não utilizadas.',
    } : {}));
  }

  const vertexVectorIndexes: GcpVertexVectorIndex[] = [];
  for (let i = 0; i < 4; i++) {
    const project = ACME_PROJECT_IDS[i % ACME_PROJECT_IDS.length] as string;
    const idle = i === 1;
    vertexVectorIndexes.push(annotate({
      ...base('vertex-vector-index', i, project),
      name: `vector-index-${String(i + 1).padStart(2, '0')}`,
      index_id: `index-${400 + i}`,
      dimensions: pick([768, 1024, 1536]),
      deployed_index_count: idle ? 1 : int(1, 3),
      vectors_count: int(100000, 9000000),
      estimated_monthly_cost_usd: idle ? 420 : 180,
    }, idle ? {
      status: 'OCIOSO',
      efficiencyScore: 15,
      estimatedCostUsd: 420,
      savingsUsd: 420,
      reasons: ['Vector Search implantado sem consultas no período.'],
      action: 'Remover deployment ocioso.',
    } : {}));
  }

  const vertexAgents: GcpVertexAgent[] = [];
  for (let i = 0; i < 8; i++) {
    const project = ACME_PROJECT_IDS[i % ACME_PROJECT_IDS.length] as string;
    const requests = i % 3 === 0 ? int(50, 500) : int(8000, 180000);
    const item = {
      ...base('vertex-agent', i, project),
      name: `agent-acme-${String(i + 1).padStart(2, '0')}`,
      agent_id: `agent-${800 + i}`,
      framework: i % 2 === 0 ? 'Reasoning Engine' as const : 'Agent Builder' as const,
      requests_30d: requests,
      avg_latency_ms: int(420, 3200),
      estimated_tokens_30d: int(100000, 8000000),
      estimated_cost_usd_30d: fixed(random() * 600),
    };
    vertexAgents.push(annotate(item, {
      status: requests < 500 ? 'SUBUTILIZADO' : 'EM_USO',
      efficiencyScore: requests < 500 ? 35 : 88,
      estimatedCostUsd: item.estimated_cost_usd_30d,
      savingsUsd: requests < 500 ? fixed(item.estimated_cost_usd_30d * 0.5) : 0,
      reasons: requests < 500 ? ['Agente com baixo volume e consumo estimado de tokens acima do esperado.'] : [],
      action: requests < 500 ? 'Revisar necessidade e limites de tokens.' : 'Monitorar latência e consumo.',
    }));
  }

  const geminiLicenses: ExtGeminiLicense[] = [];
  const departments = ['TI', 'Engenharia', 'Produto', 'Jurídico', 'Operações', 'Comercial'] as const;
  for (let i = 0; i < 780; i++) {
    const project = ACME_PROJECT_IDS[i % ACME_PROJECT_IDS.length] as string;
    const orphan = i < 6;
    const inactive60 = i >= 6 && i < 100;
    const inactive30 = i >= 100 && i < 295;
    const days = orphan ? int(90, 240) : inactive60 ? int(61, 150) : inactive30 ? int(31, 60) : int(0, 29);
    const dept = departments[i % departments.length] as typeof departments[number];
    const item: ExtGeminiLicense = {
      ...base('gemini-license', i, project),
      name: `license-${String(i + 1).padStart(3, '0')}`,
      location: 'global',
      user_email: orphan ? `ex-colaborador-${i}@acme-cloud.example` : `usuario-${i + 1}@acme-cloud.example`,
      department: dept,
      sku_name: i % 5 === 0 ? 'Gemini Cloud Assist' : i % 3 === 0 ? 'Gemini Enterprise Add-on' : i % 2 === 0 ? 'Gemini Code Assist Enterprise' : 'Gemini Code Assist',
      assigned_at: '2025-06-01T10:00:00Z',
      last_active_at: days === 0 ? '2026-12-21T10:00:00Z' : null,
      days_inactive: days,
      monthly_cost_usd: i % 3 === 0 ? 45 : 25,
    };
    geminiLicenses.push(annotate(item, {
      status: orphan ? 'ORFAO' : days > 60 ? 'OCIOSO' : days > 30 ? 'SUBUTILIZADO' : 'EM_USO',
      efficiencyScore: days > 60 ? 5 : days > 30 ? 35 : 90,
      estimatedCostUsd: item.monthly_cost_usd,
      savingsUsd: days > 30 ? item.monthly_cost_usd : 0,
      reasons: orphan ? ['Conta marcada como desligada mantém licença ativa.'] : days > 60 ? [`Licença inativa há ${days} dias.`] : days > 30 ? [`Licença inativa há ${days} dias.`] : [],
      action: orphan ? 'Revogar licença da conta desligada.' : days > 30 ? 'Redistribuir ou remover licença.' : 'Manter.',
    }));
  }

  const iamPolicyBindings: GcpIamPolicyBinding[] = [];
  for (let i = 0; i < 36; i++) {
    const project = ACME_PROJECT_IDS[i % ACME_PROJECT_IDS.length] as string;
    const primitive = i % 10 === 0 || i % 14 === 0;
    const external = i === 5 || i === 21;
    const item = {
      ...base('iam-policy', i, project),
      name: `binding-acme-${String(i + 1).padStart(2, '0')}`,
      role: primitive ? (i % 20 === 0 ? 'roles/owner' : 'roles/editor') : pick(['roles/viewer', 'roles/storage.admin', 'roles/run.admin', 'roles/cloudsql.viewer']),
      member: external ? (i === 5 ? 'user:consultor@gmail.com' : 'user:vendor@gmail.com') : i % 3 === 0 ? `group:platform-${i}@acme-cloud.example` : `user:usuario-${i}@acme-cloud.example`,
      member_type: external ? 'user' as const : i % 3 === 0 ? 'group' as const : 'user' as const,
      is_primitive_role: primitive,
      is_external_member: external,
      has_condition: i % 7 === 0,
    };
    iamPolicyBindings.push(annotate(item, {
      status: primitive || external ? 'RISCO_CRITICO' : 'EM_USO',
      riskScore: primitive ? 95 : external ? 88 : 15,
      efficiencyScore: 100 - (primitive || external ? 45 : 0),
      reasons: [
        ...(primitive ? [`Binding usa papel amplo ${item.role}.`] : []),
        ...(external ? ['Conta externa possui acesso IAM.'] : []),
      ],
      action: primitive || external ? 'Reduzir privilégios e validar condição/IAM Deny.' : 'Monitorar.',
    }));
  }

  const serviceAccounts: GcpServiceAccount[] = [];
  for (let i = 0; i < 35; i++) {
    const project = ACME_PROJECT_IDS[i % ACME_PROJECT_IDS.length] as string;
    const unused = i % 9 === 0;
    const item = {
      ...base('service-account', i, project),
      name: `sa-acme-${String(i + 1).padStart(2, '0')}`,
      email: `sa-acme-${String(i + 1).padStart(2, '0')}@${project}.iam.gserviceaccount.com`,
      unique_id: String(1000000000000000000n + BigInt(i * 137)),
      disabled: i % 11 === 0,
      is_default_sa: i % 12 === 0,
      keys_count: int(0, 4),
      roles_count: int(1, 7),
      last_authenticated_at: unused ? null : '2026-12-18T10:00:00Z',
    };
    serviceAccounts.push(annotate(item, {
      status: unused ? 'ORFAO' : item.disabled ? 'CANDIDATO_DESCOMISSIONAMENTO' : 'EM_USO',
      riskScore: unused ? 55 : item.disabled ? 35 : 10,
      efficiencyScore: unused ? 15 : 90,
      reasons: unused ? ['Service Account sem autenticações recentes.'] : item.disabled ? ['Service Account desabilitado ainda existente.'] : [],
      action: unused ? 'Remover bindings e chaveiros de SA sem uso.' : 'Revisar permissões periodicamente.',
    }));
  }

  const serviceAccountKeys: GcpServiceAccountKey[] = [];
  for (let i = 0; i < 20; i++) {
    const project = ACME_PROJECT_IDS[i % ACME_PROJECT_IDS.length] as string;
    const age = i < 5 ? int(180, 280) : i < 12 ? int(91, 179) : int(10, 90);
    const item = {
      ...base('sa-key', i, project),
      name: `key-acme-${String(i + 1).padStart(2, '0')}`,
      service_account_email: `sa-acme-${i % 35 + 1}@${project}.iam.gserviceaccount.com`,
      key_type: 'USER_MANAGED' as const,
      key_algorithm: 'GOOGLE_SYMMETRIC_AES',
      valid_after_time: '2025-01-01T00:00:00Z',
      valid_before_time: '2030-01-01T00:00:00Z',
      age_days: age,
      last_used_at: i % 7 === 0 ? null : '2026-11-10T10:00:00Z',
    };
    serviceAccountKeys.push(annotate(item, {
      status: age > 180 ? 'RISCO_CRITICO' : age > 90 ? 'SUBUTILIZADO' : 'EM_USO',
      riskScore: age > 180 ? 90 : age > 90 ? 65 : 15,
      efficiencyScore: age > 180 ? 20 : 80,
      reasons: [`Chave SA gerenciada pelo usuário criada há ${age} dias.`, ...(item.last_used_at ? [] : ['Chave sem uso recente.'])],
      action: 'Rotacionar ou substituir por Workload Identity.',
    }));
  }

  const secretManagerSecrets: GcpSecretManagerSecret[] = [];
  for (let i = 0; i < 30; i++) {
    const project = ACME_PROJECT_IDS[i % ACME_PROJECT_IDS.length] as string;
    const rotation = i % 4 !== 0 ? null : pick([30, 60, 90]);
    const item = {
      ...base('secret', i, project),
      name: `secret-acme-${String(i + 1).padStart(2, '0')}`,
      replication_type: i % 5 === 0 ? 'USER_MANAGED' as const : 'AUTOMATIC' as const,
      versions_count: int(2, 20),
      enabled_versions_count: int(2, 12),
      rotation_period_days: rotation,
      last_rotated_at: rotation ? '2026-11-01T10:00:00Z' : null,
      days_since_rotation: rotation ? int(30, 180) : int(180, 400),
      iam_principals_count: int(1, 12),
    };
    secretManagerSecrets.push(annotate(item, {
      status: rotation === null || item.enabled_versions_count > 8 ? 'SUBUTILIZADO' : 'EM_USO',
      riskScore: rotation === null ? 45 : item.enabled_versions_count > 8 ? 35 : 10,
      efficiencyScore: rotation === null ? 45 : 85,
      reasons: [
        ...(rotation === null ? ['Secret sem rotação automática configurada.'] : []),
        ...(item.enabled_versions_count > 8 ? ['Múltiplas versões antigas ainda ENABLED.'] : []),
      ],
      action: 'Configurar rotação e desativar versões antigas.',
    }));
  }

  const apiKeys: GcpApiKey[] = [];
  for (let i = 0; i < 14; i++) {
    const project = ACME_PROJECT_IDS[i % ACME_PROJECT_IDS.length] as string;
    const unrestricted = i < 3;
    const item = {
      ...base('api-key', i, project),
      name: `api-key-acme-${String(i + 1).padStart(2, '0')}`,
      uid: `AIza${1000 + i}FICTICIO`,
      display_name: `acme-key-${i + 1}`,
      has_api_restrictions: !unrestricted,
      has_app_restrictions: i % 4 !== 0,
      created_at: '2025-08-01T10:00:00Z',
      last_used_at: i % 8 === 0 ? null : '2026-12-15T10:00:00Z',
      age_days: int(120, 500),
    };
    apiKeys.push(annotate(item, {
      status: unrestricted ? 'RISCO_CRITICO' : 'EM_USO',
      riskScore: unrestricted ? 100 : item.last_used_at ? 10 : 40,
      efficiencyScore: item.last_used_at ? 90 : 30,
      reasons: unrestricted ? ['API key irrestrita sem restrições de API ou aplicação.'] : item.last_used_at === null ? ['API key sem uso recente.'] : [],
      action: unrestricted ? 'Excluir ou adicionar restrições de API e aplicação.' : 'Monitorar uso.',
    }));
  }

  const kmsKeys: GcpKmsKey[] = [];
  for (let i = 0; i < 10; i++) {
    const project = ACME_PROJECT_IDS[i % ACME_PROJECT_IDS.length] as string;
    const noRotation = i % 4 === 0;
    const item = {
      ...base('kms-key', i, project),
      name: `key-acme-${String(i + 1).padStart(2, '0')}`,
      key_ring: `ring-acme-${i % 4}`,
      purpose: i % 7 === 0 ? 'ASYMMETRIC_SIGN' as const : 'ENCRYPT_DECRYPT' as const,
      protection_level: i % 5 === 0 ? 'HSM' as const : i % 8 === 0 ? 'EXTERNAL' as const : 'SOFTWARE' as const,
      rotation_period_days: noRotation ? null : pick([30, 90, 365]),
      next_rotation_time: noRotation ? null : '2027-03-01T10:00:00Z',
      primary_state: i === 9 ? 'DESTROY_SCHEDULED' as const : 'ENABLED' as const,
    };
    kmsKeys.push(annotate(item, {
      status: noRotation ? 'SUBUTILIZADO' : 'EM_USO',
      riskScore: noRotation ? 35 : 8,
      efficiencyScore: noRotation ? 50 : 92,
      reasons: noRotation ? ['Crypto key sem período de rotação configurado.'] : [],
      action: noRotation ? 'Configurar rotação automática.' : 'Monitorar.',
    }));
  }

  const vpcNetworks: GcpVpcNetwork[] = [];
  for (let i = 0; i < 5; i++) {
    const project = ACME_PROJECT_IDS[i % ACME_PROJECT_IDS.length] as string;
    vpcNetworks.push(annotate({
      ...base('vpc-network', i, project),
      name: i === 0 ? 'vpc-shared-acme' : `vpc-acme-${i}`,
      auto_create_subnetworks: i === 4,
      routing_mode: i % 2 === 0 ? 'GLOBAL' : 'REGIONAL',
      subnets_count: int(3, 12),
      peering_count: int(0, 4),
      flow_logs_coverage_pct: i === 4 ? 20 : int(70, 100),
    }, i === 4 ? { status: 'SUBUTILIZADO', efficiencyScore: 40, reasons: ['Cobertura baixa de Flow Logs e subnets automáticas.'] } : {}));
  }

  const vpcSubnets: GcpVpcSubnet[] = [];
  for (let i = 0; i < 12; i++) {
    const project = ACME_PROJECT_IDS[i % ACME_PROJECT_IDS.length] as string;
    const region = pick(GCP_REGIONS);
    vpcSubnets.push(annotate({
      ...base('vpc-subnet', i, project),
      name: `subnet-acme-${String(i + 1).padStart(2, '0')}`,
      region,
      network_name: i < 4 ? 'vpc-shared-acme' : `vpc-acme-${i % 4}`,
      ip_cidr_range: `10.${i * 16}.${int(0, 240)}.0/20`,
      private_ip_google_access: i % 5 !== 0,
      flow_logs_enabled: i % 4 !== 0,
      ip_utilization_pct: int(5, 95),
    }, i % 6 === 0 ? { status: 'SUBUTILIZADO', efficiencyScore: 45, reasons: ['Subnet com baixa utilização e Flow Logs desativados.'] } : {}));
  }

  const firewallRules: GcpFirewallRule[] = [];
  const exposedPorts = ['22', '3389', '5432', '3306'];
  for (let i = 0; i < 18; i++) {
    const project = ACME_PROJECT_IDS[i % ACME_PROJECT_IDS.length] as string;
    const exposed = i < 4;
    const port = exposed ? exposedPorts[i] : String(pick([443, 8080, 8443, 9090]));
    const item = {
      ...base('firewall-rule', i, project),
      name: `fw-acme-${String(i + 1).padStart(2, '0')}`,
      network_name: i < 4 ? 'vpc-shared-acme' : `vpc-acme-${i % 4}`,
      direction: 'INGRESS' as const,
      action: 'ALLOW' as const,
      priority: int(1000, 65000),
      source_ranges: exposed ? ['0.0.0.0/0'] : ['10.0.0.0/8'],
      allowed_ports: [port as string],
      is_open_to_internet: exposed,
      exposes_sensitive_port: exposed,
      disabled: i === 17,
      hit_count_30d: int(0, 5000),
    };
    firewallRules.push(annotate(item, {
      status: exposed ? 'RISCO_CRITICO' : 'EM_USO',
      riskScore: exposed ? 95 : 10,
      reasons: exposed ? [`Regra 0.0.0.0/0 expõe porta ${port}.`] : [],
      action: exposed ? 'Restringir source ranges/IAP e revisar porta.' : 'Monitorar.',
    }));
  }

  const cloudNats: GcpCloudNat[] = [];
  for (let i = 0; i < 6; i++) {
    const project = ACME_PROJECT_IDS[i % ACME_PROJECT_IDS.length] as string;
    const idle = i === 3;
    const item = {
      ...base('cloud-nat', i, project),
      name: `nat-acme-${String(i + 1).padStart(2, '0')}`,
      router_name: `router-acme-${i % 3}`,
      network_name: i === 0 ? 'vpc-shared-acme' : `vpc-acme-${i % 4}`,
      nat_ip_allocate_option: i % 2 === 0 ? 'AUTO_ONLY' as const : 'MANUAL_ONLY' as const,
      allocated_ips_count: idle ? 4 : int(1, 3),
      min_ports_per_vm: pick([64, 128, 256]),
      egress_gb_30d: idle ? 0 : int(20, 1200),
    };
    cloudNats.push(annotate(item, idle ? {
      status: 'OCIOSO',
      efficiencyScore: 10,
      estimatedCostUsd: 35,
      savingsUsd: 35,
      reasons: ['Cloud NAT ocioso, sem egress nos últimos 30 dias.'],
      action: 'Remover NAT e IPs não utilizados.',
    } : {}));
  }

  const loadBalancers: GcpLoadBalancer[] = [];
  for (let i = 0; i < 10; i++) {
    const project = ACME_PROJECT_IDS[i % ACME_PROJECT_IDS.length] as string;
    const noBackend = i === 1 || i === 6;
    const item = {
      ...base('load-balancer', i, project),
      name: `lb-acme-${String(i + 1).padStart(2, '0')}`,
      scheme: i % 4 === 0 ? 'INTERNAL' as const : 'EXTERNAL' as const,
      protocol: i % 3 === 0 ? 'TCP' as const : 'HTTPS' as const,
      backend_services_count: noBackend ? 1 : int(1, 3),
      healthy_backends_count: noBackend ? 0 : int(1, 8),
      ssl_policy: i % 3 === 0 ? null : 'MODERN',
      cloud_armor_enabled: i % 3 !== 0,
      requests_30d: noBackend ? 0 : int(100, 900000),
    };
    loadBalancers.push(annotate(item, noBackend ? {
      status: 'ORFAO',
      efficiencyScore: 5,
      reasons: ['Load Balancer sem backend ativo.'],
      action: 'Excluir forwarding rule ou restaurar backend.',
    } : {}));
  }

  const pubSubTopics: GcpPubSubTopic[] = [];
  const pubSubSubscriptions: GcpPubSubSubscription[] = [];
  for (let i = 0; i < 15; i++) {
    const project = ACME_PROJECT_IDS[i % ACME_PROJECT_IDS.length] as string;
    pubSubTopics.push(annotate({
      ...base('pubsub-topic', i, project),
      name: `topic-acme-${i + 1}`,
      subscriptions_count: int(1, 5),
      unacked_messages: i % 5 === 0 ? int(10000, 900000) : int(0, 800),
      retention_duration_hours: 168,
      messages_published_30d: int(1000, 5000000),
      has_dead_letter_policy: i % 4 === 0,
    }));
  }
  for (let i = 0; i < 15; i++) {
    const project = ACME_PROJECT_IDS[i % ACME_PROJECT_IDS.length] as string;
    const backlog = i < 3;
    const item = {
      ...base('pubsub-subscription', i, project),
      name: `subscription-acme-${i + 1}`,
      topic_name: `topic-acme-${i % 15 + 1}`,
      ack_deadline_seconds: 60,
      unacked_messages: backlog ? int(50000, 600000) : int(0, 400),
      oldest_unacked_age_hours: backlog ? int(48, 240) : int(0, 12),
      has_dead_letter_policy: i % 6 !== 0,
      has_active_consumer: !backlog,
    };
    pubSubSubscriptions.push(annotate(item, backlog ? {
      status: 'OCIOSO',
      riskScore: 50,
      efficiencyScore: 20,
      reasons: [`Backlog acumulado com ${item.unacked_messages} mensagens sem consumer ativo.`],
      action: 'Investigar consumer, DLQ e backlog.',
    } : {}));
  }

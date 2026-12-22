/**
 * Base contracts matching CloudQuery GCP plugin (`gcp_*`) and external
 * complementary BigQuery tables (`ext_*`).
 */

export type GovernanceStatus =
  | 'EM_USO'
  | 'SUBUTILIZADO'
  | 'OCIOSO'
  | 'ORFAO'
  | 'RISCO_CRITICO'
  | 'CANDIDATO_DESCOMISSIONAMENTO';

export type EnvironmentTag = 'prod' | 'staging' | 'dev' | 'sandbox' | 'shared';

export type CurrencyCode = 'BRL' | 'USD';

export interface CloudQueryMetadata {
  _cq_id: string;
  _cq_parent_id: string | null;
  _cq_source_name: string;
  _cq_sync_time: string;
}

export interface GcpResourceBase extends CloudQueryMetadata {
  project_id: string;
  name: string;
  region?: string;
  location?: string;
  labels: Record<string, string>;
}

export interface GovernanceAnnotation {
  status: GovernanceStatus;
  risk_score: number; // 0-100
  efficiency_score: number; // 0-100
  risk_severity: 'CRITICO' | 'ALTO' | 'MEDIO' | 'BAIXO';
  missing_required_labels: string[];
  estimated_monthly_cost_usd: number;
  potential_monthly_savings_usd: number;
  finding_reasons: string[];
  recommended_action: string;
}

export type GovernedResource<T extends GcpResourceBase = GcpResourceBase> = T & {
  governance?: GovernanceAnnotation;
};

/* -------------------------------------------------------------------------- */
/* Compute & Storage                                                          */
/* -------------------------------------------------------------------------- */

export interface GcpComputeInstance extends GcpResourceBase {
  zone: string;
  machine_type: string;
  status: 'RUNNING' | 'TERMINATED' | 'SUSPENDED' | 'STAGING';
  cpu_platform: string;
  vcpus: number;
  memory_gb: number;
  is_spot: boolean;
  has_public_ip: boolean;
  external_ip: string | null;
  internal_ip: string;
  network_name: string;
  service_account_email: string | null;
  creation_timestamp: string;
  last_start_timestamp: string;
  avg_cpu_utilization_30d: number;
  avg_memory_utilization_30d: number;
  network_egress_gb_30d: number;
}

export interface GcpComputeDisk extends GcpResourceBase {
  zone: string;
  disk_type: 'pd-standard' | 'pd-balanced' | 'pd-ssd' | 'pd-extreme' | 'hyperdisk-balanced';
  size_gb: number;
  status: 'READY' | 'RESTORING' | 'FAILED';
  users: string[];
  is_attached: boolean;
  last_attach_timestamp: string | null;
  last_detach_timestamp: string | null;
  snapshot_schedule: string | null;
  encryption_type: 'GOOGLE_MANAGED' | 'CMEK';
}

export interface GcpComputeSnapshot extends GcpResourceBase {
  source_disk: string;
  disk_size_gb: number;
  storage_bytes: number;
  status: 'READY' | 'CREATING' | 'DELETING' | 'FAILED';
  creation_timestamp: string;
  auto_created: boolean;
  source_disk_exists: boolean;
}

export interface GcpComputeAddress extends GcpResourceBase {
  address: string;
  address_type: 'EXTERNAL' | 'INTERNAL';
  ip_version: 'IPV4' | 'IPV6';
  status: 'RESERVED' | 'IN_USE';
  users: string[];
  network_tier: 'PREMIUM' | 'STANDARD';
  creation_timestamp: string;
}

/* -------------------------------------------------------------------------- */
/* Serverless, Containers & Databases                                         */
/* -------------------------------------------------------------------------- */

export interface GcpCloudRunService extends GcpResourceBase {
  uri: string;
  ingress: 'INGRESS_TRAFFIC_ALL' | 'INGRESS_TRAFFIC_INTERNAL_ONLY' | 'INGRESS_TRAFFIC_INTERNAL_LOAD_BALANCER';
  allows_unauthenticated: boolean;
  min_instances: number;
  max_instances: number;
  cpu_limit: string;
  memory_limit: string;
  last_deployed_at: string;
  requests_30d: number;
  error_rate_30d: number;
}

export interface GcpCloudFunction extends GcpResourceBase {
  runtime: string;
  generation: 'GEN_1' | 'GEN_2';
  trigger_type: 'HTTP' | 'PUBSUB' | 'STORAGE' | 'EVENTARC';
  ingress_settings: 'ALLOW_ALL' | 'ALLOW_INTERNAL_ONLY' | 'ALLOW_INTERNAL_AND_GCLB';
  allows_unauthenticated: boolean;
  available_memory_mb: number;
  timeout_seconds: number;
  invocations_30d: number;
  last_invoked_at: string | null;
}

export interface GcpSqlInstance extends GcpResourceBase {
  database_version: string;
  tier: string;
  state: 'RUNNABLE' | 'SUSPENDED' | 'PENDING_CREATE';
  availability_type: 'ZONAL' | 'REGIONAL';
  storage_size_gb: number;
  storage_auto_resize: boolean;
  backup_enabled: boolean;
  require_ssl: boolean;
  has_public_ip: boolean;
  authorized_networks: string[];
  avg_cpu_utilization_30d: number;
  active_connections_avg_30d: number;
}

export interface GcpStorageBucket extends GcpResourceBase {
  storage_class: 'STANDARD' | 'NEARLINE' | 'COLDLINE' | 'ARCHIVE';
  public_access_prevention: 'enforced' | 'inherited';
  uniform_bucket_level_access: boolean;
  is_publicly_accessible: boolean;
  versioning_enabled: boolean;
  lifecycle_rules_count: number;
  size_gb: number;
  object_count: number;
  retention_policy_days: number | null;
}

export interface GcpBigQueryDataset extends GcpResourceBase {
  dataset_id: string;
  default_table_expiration_ms: number | null;
  total_bytes: number;
  tables_count: number;
  is_public_access: boolean;
  encryption_type: 'GOOGLE_MANAGED' | 'CMEK';
  queries_30d: number;
  scanned_tb_30d: number;
}

export interface GcpGkeCluster extends GcpResourceBase {
  autopilot_enabled: boolean;
  current_master_version: string;
  node_count: number;
  node_pools_count: number;
  private_cluster: boolean;
  workload_identity_enabled: boolean;
  network_policy_enabled: boolean;
  binary_authorization_enabled: boolean;
  avg_cpu_requested_pct: number;
  avg_memory_requested_pct: number;
}

export interface GcpMemorystoreInstance extends GcpResourceBase {
  engine: 'REDIS' | 'MEMCACHED';
  tier: 'BASIC' | 'STANDARD_HA';
  memory_size_gb: number;
  version: string;
  auth_enabled: boolean;
  transit_encryption_mode: 'SERVER_AUTHENTICATION' | 'DISABLED';
  avg_hit_ratio_30d: number;
  connections_avg_30d: number;
}

/* -------------------------------------------------------------------------- */
/* AI / ML & Licenses                                                         */
/* -------------------------------------------------------------------------- */

export interface GcpVertexAiEndpoint extends GcpResourceBase {
  endpoint_id: string;
  deployed_models_count: number;
  machine_type: string;
  accelerator_type: string | null;
  accelerator_count: number;
  min_replica_count: number;
  max_replica_count: number;
  predictions_30d: number;
  last_prediction_at: string | null;
}

export interface GcpVertexAiNotebook extends GcpResourceBase {
  runtime: 'CPU' | 'GPU';
  machine_type: string;
  state: 'RUNNING' | 'STOPPED';
  idle_days: number;
  monthly_cost_usd: number;
}

export interface GcpVertexAiModel extends GcpResourceBase {
  model_id: string;
  framework: 'TensorFlow' | 'PyTorch' | 'Scikit-learn' | 'Custom';
  version_count: number;
  last_used_at: string | null;
  storage_gb: number;
}

export interface GcpVertexVectorIndex extends GcpResourceBase {
  index_id: string;
  dimensions: number;
  deployed_index_count: number;
  vectors_count: number;
  estimated_monthly_cost_usd: number;
}

export interface GcpVertexAgent extends GcpResourceBase {
  agent_id: string;
  framework: 'Reasoning Engine' | 'Agent Builder';
  requests_30d: number;
  avg_latency_ms: number;
  estimated_tokens_30d: number;
  estimated_cost_usd_30d: number;
}

export interface ExtGeminiLicense extends GcpResourceBase {
  user_email: string;
  department: string;
  sku_name: 'Gemini Code Assist' | 'Gemini Code Assist Enterprise' | 'Gemini Cloud Assist' | 'Gemini Enterprise' | 'Gemini Enterprise Add-on' | 'Gemini Business';
  assigned_at: string;
  last_active_at: string | null;
  days_inactive: number;
  monthly_cost_usd: number;
}

/* -------------------------------------------------------------------------- */
/* Security, IAM, Keys & Secrets                                              */
/* -------------------------------------------------------------------------- */

export interface GcpIamPolicyBinding extends GcpResourceBase {
  role: string;
  member: string;
  member_type: 'user' | 'group' | 'serviceAccount' | 'domain' | 'allUsers' | 'allAuthenticatedUsers';
  is_primitive_role: boolean;
  is_external_member: boolean;
  has_condition: boolean;
}

export interface GcpServiceAccount extends GcpResourceBase {
  email: string;
  unique_id: string;
  disabled: boolean;
  is_default_sa: boolean;
  keys_count: number;
  roles_count: number;
  last_authenticated_at: string | null;
}

export interface GcpServiceAccountKey extends GcpResourceBase {
  service_account_email: string;
  key_type: 'USER_MANAGED' | 'SYSTEM_MANAGED';
  key_algorithm: string;
  valid_after_time: string;
  valid_before_time: string;
  age_days: number;
  last_used_at: string | null;
}

export interface GcpSecretManagerSecret extends GcpResourceBase {
  replication_type: 'AUTOMATIC' | 'USER_MANAGED';
  versions_count: number;
  enabled_versions_count: number;
  rotation_period_days: number | null;
  last_rotated_at: string | null;
  days_since_rotation: number;
  iam_principals_count: number;
}

export interface GcpApiKey extends GcpResourceBase {
  uid: string;
  display_name: string;
  has_api_restrictions: boolean;
  has_app_restrictions: boolean;
  created_at: string;
  last_used_at: string | null;
  age_days: number;
}

export interface GcpKmsKey extends GcpResourceBase {
  key_ring: string;
  purpose: 'ENCRYPT_DECRYPT' | 'ASYMMETRIC_SIGN' | 'MAC';
  protection_level: 'SOFTWARE' | 'HSM' | 'EXTERNAL';
  rotation_period_days: number | null;
  next_rotation_time: string | null;
  primary_state: 'ENABLED' | 'DISABLED' | 'DESTROY_SCHEDULED';
}

/* -------------------------------------------------------------------------- */
/* Networking, Messaging, Artifacts & Logging                                 */
/* -------------------------------------------------------------------------- */

export interface GcpVpcNetwork extends GcpResourceBase {
  auto_create_subnetworks: boolean;
  routing_mode: 'REGIONAL' | 'GLOBAL';
  subnets_count: number;
  peering_count: number;
  flow_logs_coverage_pct: number;
}

export interface GcpVpcSubnet extends GcpResourceBase {
  network_name: string;
  ip_cidr_range: string;
  private_ip_google_access: boolean;
  flow_logs_enabled: boolean;
  ip_utilization_pct: number;
}

export interface GcpFirewallRule extends GcpResourceBase {
  network_name: string;
  direction: 'INGRESS' | 'EGRESS';
  action: 'ALLOW' | 'DENY';
  priority: number;
  source_ranges: string[];
  allowed_ports: string[];
  is_open_to_internet: boolean;
  exposes_sensitive_port: boolean;
  disabled: boolean;
  hit_count_30d: number;
}

export interface GcpCloudNat extends GcpResourceBase {
  router_name: string;
  network_name: string;
  nat_ip_allocate_option: 'AUTO_ONLY' | 'MANUAL_ONLY';
  allocated_ips_count: number;
  min_ports_per_vm: number;
  egress_gb_30d: number;
}

export interface GcpLoadBalancer extends GcpResourceBase {
  scheme: 'EXTERNAL' | 'INTERNAL' | 'EXTERNAL_MANAGED' | 'INTERNAL_MANAGED';
  protocol: 'HTTP' | 'HTTPS' | 'TCP' | 'SSL';
  backend_services_count: number;
  healthy_backends_count: number;
  ssl_policy: string | null;
  cloud_armor_enabled: boolean;
  requests_30d: number;
}

export interface GcpPubSubTopic extends GcpResourceBase {
  subscriptions_count: number;
  unacked_messages: number;
  retention_duration_hours: number;
  messages_published_30d: number;
  has_dead_letter_policy: boolean;
}

export interface GcpPubSubSubscription extends GcpResourceBase {
  topic_name: string;
  ack_deadline_seconds: number;
  unacked_messages: number;
  oldest_unacked_age_hours: number;
  has_dead_letter_policy: boolean;
  has_active_consumer: boolean;
}

export interface GcpArtifactRegistryRepo extends GcpResourceBase {
  format: 'DOCKER' | 'NPM' | 'PYTHON' | 'MAVEN' | 'APT' | 'GO';
  mode: 'STANDARD_REPOSITORY' | 'VIRTUAL_REPOSITORY' | 'REMOTE_REPOSITORY';
  size_gb: number;
  packages_count: number;
  cleanup_policy_enabled: boolean;
  vulnerability_scanning_enabled: boolean;
  critical_cves_count: number;
}

export interface GcpLoggingSink extends GcpResourceBase {
  destination: string;
  filter: string;
  disabled: boolean;
  include_children: boolean;
  exported_gb_30d: number;
}

/* -------------------------------------------------------------------------- */
/* Billing & Sync Status (ext_*)                                              */
/* -------------------------------------------------------------------------- */

export interface ExtBillingExportRecord extends CloudQueryMetadata {
  billing_account_id: string;
  project_id: string;
  service_description: string;
  sku_description: string;
  usage_start_date: string;
  region: string;
  cost_usd: number;
  credits_usd: number;
  net_cost_usd: number;
  labels: Record<string, string>;
}

export interface ExtSyncStatusRecord {
  table_name: string;
  source_plugin: 'cloudquery-gcp' | 'billing-export' | 'cloud-monitoring' | 'admin-sdk';
  last_sync_at: string;
  sync_status: 'SUCCESS' | 'OK' | 'ATRASADO' | 'PARTIAL' | 'ERRO_SIMULADO' | 'FAILED';
  rows_synced: number;
  duration_seconds: number;
}

export interface ExtBudgetAlert extends GcpResourceBase {
  budget_name: string;
  amount_usd: number;
  alert_threshold_pct: number;
  actual_spend_usd: number;
  alert_enabled: boolean;
  forecast_exceeded: boolean;
}

/* -------------------------------------------------------------------------- */
/* Global Filters & Auth                                                      */
/* -------------------------------------------------------------------------- */

export interface GlobalFilters {
  projectIds: string[];
  regions: string[];
  environments: EnvironmentTag[];
  statuses: GovernanceStatus[];
  searchQuery: string;
  dateRangeDays: 7 | 30 | 90;
}

export interface MockUserSession {
  id: string;
  name: string;
  email: string;
  role: 'FinOps Lead' | 'Cloud Architect' | 'SecOps Engineer' | 'Viewer';
  organization: string;
  avatarInitials: string;
}

export interface GovernanceDatasetSnapshot {
  computeInstances: GcpComputeInstance[];
  computeDisks: GcpComputeDisk[];
  computeSnapshots: GcpComputeSnapshot[];
  computeAddresses: GcpComputeAddress[];
  cloudRunServices: GcpCloudRunService[];
  cloudFunctions: GcpCloudFunction[];
  sqlInstances: GcpSqlInstance[];
  storageBuckets: GcpStorageBucket[];
  bigQueryDatasets: GcpBigQueryDataset[];
  gkeClusters: GcpGkeCluster[];
  memorystoreInstances: GcpMemorystoreInstance[];
  vertexAiEndpoints: GcpVertexAiEndpoint[];
  vertexAiNotebooks: GcpVertexAiNotebook[];
  vertexAiModels: GcpVertexAiModel[];
  vertexVectorIndexes: GcpVertexVectorIndex[];
  vertexAgents: GcpVertexAgent[];
  geminiLicenses: ExtGeminiLicense[];
  iamPolicyBindings: GcpIamPolicyBinding[];
  serviceAccounts: GcpServiceAccount[];
  serviceAccountKeys: GcpServiceAccountKey[];
  secretManagerSecrets: GcpSecretManagerSecret[];
  apiKeys: GcpApiKey[];
  kmsKeys: GcpKmsKey[];
  vpcNetworks: GcpVpcNetwork[];
  vpcSubnets: GcpVpcSubnet[];
  firewallRules: GcpFirewallRule[];
  cloudNats: GcpCloudNat[];
  loadBalancers: GcpLoadBalancer[];
  pubSubTopics: GcpPubSubTopic[];
  pubSubSubscriptions: GcpPubSubSubscription[];
  artifactRegistryRepos: GcpArtifactRegistryRepo[];
  loggingSinks: GcpLoggingSink[];
  budgets: ExtBudgetAlert[];
  billingExport: ExtBillingExportRecord[];
  syncStatus: ExtSyncStatusRecord[];
}

# DATA_CONTRACT.md — Contrato de Dados (CloudQuery `gcp_*` & `ext_*`)

Este documento define o contrato de dados simulado no MVP e espelhado nas interfaces TypeScript em `src/types/cloudquery.ts`.

## 1. Campos Base Comuns

Todas as entidades `gcp_*` (e licenças `ext_*` vinculadas a projetos) herdam:

- `_cq_id`: `string` — Identificador único determinístico do registro no CloudQuery.
- `_cq_parent_id`: `string | null` — Referência ao recurso pai quando aplicável.
- `_cq_source_name`: `string` — Nome da fonte configurada no CloudQuery (ex.: `gcp-prod-org`).
- `_cq_sync_time`: `string` (ISO-8601) — Timestamp da última sincronização no BigQuery.
- `project_id`: `string` — ID fictício do projeto GCP.
- `name`: `string` — Nome do recurso.
- `region` / `location`: `string` (opcional conforme escopo do recurso).
- `labels`: `Record<string, string>` — Labels GCP (`env`, `owner`, `cost_center`, `squad`, etc.).

---

## 2. Tabelas CloudQuery (`gcp_*`)

### 2.1 Compute & Storage

- **`gcp_compute_instances`** (`GcpComputeInstance`)
  - `zone`, `machine_type`, `status`, `cpu_platform`, `vcpus`, `memory_gb`, `is_spot`, `has_public_ip`, `external_ip`, `internal_ip`, `network_name`, `service_account_email`, `creation_timestamp`, `last_start_timestamp`, `avg_cpu_utilization_30d`, `avg_memory_utilization_30d`, `network_egress_gb_30d`
- **`gcp_compute_disks`** (`GcpComputeDisk`)
  - `zone`, `disk_type`, `size_gb`, `status`, `users`, `is_attached`, `last_attach_timestamp`, `last_detach_timestamp`, `snapshot_schedule`, `encryption_type`
- **`gcp_compute_snapshots`** (`GcpComputeSnapshot`)
  - `source_disk`, `disk_size_gb`, `storage_bytes`, `status`, `creation_timestamp`, `auto_created`, `source_disk_exists`
- **`gcp_compute_addresses`** (`GcpComputeAddress`)
  - `address`, `address_type`, `ip_version`, `status`, `users`, `network_tier`, `creation_timestamp`

### 2.2 Serverless, Containers & Bancos de Dados

- **`gcp_cloudrun_services`** (`GcpCloudRunService`)
  - `uri`, `ingress`, `allows_unauthenticated`, `min_instances`, `max_instances`, `cpu_limit`, `memory_limit`, `last_deployed_at`, `requests_30d`, `error_rate_30d`
- **`gcp_cloudfunctions_functions`** (`GcpCloudFunction`)
  - `runtime`, `generation`, `trigger_type`, `ingress_settings`, `allows_unauthenticated`, `available_memory_mb`, `timeout_seconds`, `invocations_30d`, `last_invoked_at`
- **`gcp_sql_instances`** (`GcpSqlInstance`)
  - `database_version`, `tier`, `state`, `availability_type`, `storage_size_gb`, `storage_auto_resize`, `backup_enabled`, `require_ssl`, `has_public_ip`, `authorized_networks`, `avg_cpu_utilization_30d`, `active_connections_avg_30d`
- **`gcp_storage_buckets`** (`GcpStorageBucket`)
  - `storage_class`, `public_access_prevention`, `uniform_bucket_level_access`, `is_publicly_accessible`, `versioning_enabled`, `lifecycle_rules_count`, `size_gb`, `object_count`, `retention_policy_days`
- **`gcp_bigquery_datasets`** (`GcpBigQueryDataset`)
  - `dataset_id`, `default_table_expiration_ms`, `total_bytes`, `tables_count`, `is_public_access`, `encryption_type`, `queries_30d`, `scanned_tb_30d`
- **`gcp_container_clusters`** (`GcpGkeCluster`)
  - `autopilot_enabled`, `current_master_version`, `node_count`, `node_pools_count`, `private_cluster`, `workload_identity_enabled`, `network_policy_enabled`, `binary_authorization_enabled`, `avg_cpu_requested_pct`, `avg_memory_requested_pct`
- **`gcp_redis_instances`** (`GcpMemorystoreInstance`)
  - `engine`, `tier`, `memory_size_gb`, `version`, `auth_enabled`, `transit_encryption_mode`, `avg_hit_ratio_30d`, `connections_avg_30d`

### 2.3 AI / ML

- **`gcp_aiplatform_endpoints`** (`GcpVertexAiEndpoint`)
  - `endpoint_id`, `deployed_models_count`, `machine_type`, `accelerator_type`, `accelerator_count`, `min_replica_count`, `max_replica_count`, `predictions_30d`, `last_prediction_at`
- **Vertex AI Workbench** (`GcpVertexAiNotebook`) — `runtime`, `machine_type`, `state`, `idle_days`, `monthly_cost_usd`
- **Vertex AI Models** (`GcpVertexAiModel`) — `model_id`, `framework`, `version_count`, `last_used_at`, `storage_gb`
- **Vector Search** (`GcpVertexVectorIndex`) — `index_id`, `dimensions`, `deployed_index_count`, `vectors_count`, `estimated_monthly_cost_usd`
- **Reasoning Engine / Agents** (`GcpVertexAgent`) — `agent_id`, `framework`, `requests_30d`, `avg_latency_ms`, `estimated_tokens_30d`, `estimated_cost_usd_30d`

### 2.4 Segurança, IAM, Chaves & Segredos

- **`gcp_iam_policy_bindings`** (`GcpIamPolicyBinding`)
  - `role`, `member`, `member_type`, `is_primitive_role`, `is_external_member`, `has_condition`
- **`gcp_iam_service_accounts`** (`GcpServiceAccount`)
  - `email`, `unique_id`, `disabled`, `is_default_sa`, `keys_count`, `roles_count`, `last_authenticated_at`
- **`gcp_iam_service_account_keys`** (`GcpServiceAccountKey`)
  - `service_account_email`, `key_type`, `key_algorithm`, `valid_after_time`, `valid_before_time`, `age_days`, `last_used_at`
- **`gcp_secretmanager_secrets`** (`GcpSecretManagerSecret`)
  - `replication_type`, `versions_count`, `enabled_versions_count`, `rotation_period_days`, `last_rotated_at`, `days_since_rotation`, `iam_principals_count`
- **`gcp_apikeys_keys`** (`GcpApiKey`)
  - `uid`, `display_name`, `has_api_restrictions`, `has_app_restrictions`, `created_at`, `last_used_at`, `age_days`
- **`gcp_kms_crypto_keys`** (`GcpKmsKey`)
  - `key_ring`, `purpose`, `protection_level`, `rotation_period_days`, `next_rotation_time`, `primary_state`

### 2.5 Rede, Mensageria, Artefatos & Logging

- **`gcp_compute_networks`** (`GcpVpcNetwork`)
  - `auto_create_subnetworks`, `routing_mode`, `subnets_count`, `peering_count`, `flow_logs_coverage_pct`
- **`gcp_compute_subnetworks`** (`GcpVpcSubnet`)
  - `network_name`, `ip_cidr_range`, `private_ip_google_access`, `flow_logs_enabled`, `ip_utilization_pct`
- **`gcp_compute_firewalls`** (`GcpFirewallRule`)
  - `network_name`, `direction`, `action`, `priority`, `source_ranges`, `allowed_ports`, `is_open_to_internet`, `exposes_sensitive_port`, `disabled`, `hit_count_30d`
- **`gcp_compute_routers_nats`** (`GcpCloudNat`)
  - `router_name`, `network_name`, `nat_ip_allocate_option`, `allocated_ips_count`, `min_ports_per_vm`, `egress_gb_30d`
- **`gcp_compute_forwarding_rules`** (`GcpLoadBalancer`)
  - `scheme`, `protocol`, `backend_services_count`, `healthy_backends_count`, `ssl_policy`, `cloud_armor_enabled`, `requests_30d`
- **`gcp_pubsub_topics`** (`GcpPubSubTopic`)
  - `subscriptions_count`, `unacked_messages`, `retention_duration_hours`, `messages_published_30d`, `has_dead_letter_policy`
- **`gcp_pubsub_subscriptions`** (`GcpPubSubSubscription`) — `topic_name`, `ack_deadline_seconds`, `unacked_messages`, `oldest_unacked_age_hours`, `has_dead_letter_policy`, `has_active_consumer`
- **`gcp_artifactregistry_repositories`** (`GcpArtifactRegistryRepo`)
  - `format`, `mode`, `size_gb`, `packages_count`, `cleanup_policy_enabled`, `vulnerability_scanning_enabled`, `critical_cves_count`
- **`gcp_logging_sinks`** (`GcpLoggingSink`)
  - `destination`, `filter`, `disabled`, `include_children`, `exported_gb_30d`

---

## 3. Tabelas Complementares (`ext_*`)

- **`ext_gemini_licenses`** (`ExtGeminiLicense`) — Fonte: Admin SDK / Workspace
  - `user_email`, `department`, `sku_name`, `assigned_at`, `last_active_at`, `days_inactive`, `monthly_cost_usd`
- **`ext_gcp_billing_export`** (`ExtBillingExportRecord`) — Fonte: Cloud Billing Export
  - `_cq_id`, `_cq_parent_id`, `_cq_source_name`, `_cq_sync_time`, `billing_account_id`, `project_id`, `service_description`, `sku_description`, `usage_start_date`, `region`, `cost_usd`, `credits_usd`, `net_cost_usd`, `labels`
- **`ext_sync_status`** (`ExtSyncStatusRecord`) — Fonte: Orquestração CloudQuery / Pipelines
  - `table_name`, `source_plugin`, `last_sync_at`, `sync_status`, `rows_synced`, `duration_seconds`
- **`ext_budget_alerts`** (`ExtBudgetAlert`) — Fonte: Cloud Billing Budgets
  - `budget_name`, `amount_usd`, `alert_threshold_pct`, `actual_spend_usd`, `alert_enabled`, `forecast_exceeded`

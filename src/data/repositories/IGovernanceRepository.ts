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
  GcpPubSubTopic,
  GcpSecretManagerSecret,
  GcpServiceAccount,
  GcpServiceAccountKey,
  GcpSqlInstance,
  GcpStorageBucket,
  GcpVertexAiEndpoint,
  GcpVpcNetwork,
  GcpVpcSubnet,
  GlobalFilters,
  GovernanceDatasetSnapshot,
} from '@/types';

/**
 * Contrato de leitura de dados de governança.
 * No MVP, implementado por `MockBigQueryRepository`.
 * Em produção, será substituído por `RestApiGovernanceRepository` consumindo o BFF (Cloud Run) -> BigQuery.
 */
export interface IGovernanceRepository {
  getDatasetSnapshot(filters?: Partial<GlobalFilters>): Promise<GovernanceDatasetSnapshot>;
  getSyncStatus(): Promise<ExtSyncStatusRecord[]>;
  getBillingExport(filters?: Partial<GlobalFilters>): Promise<ExtBillingExportRecord[]>;
  getComputeInstances(filters?: Partial<GlobalFilters>): Promise<GcpComputeInstance[]>;
  getComputeDisks(filters?: Partial<GlobalFilters>): Promise<GcpComputeDisk[]>;
  getComputeSnapshots(filters?: Partial<GlobalFilters>): Promise<GcpComputeSnapshot[]>;
  getComputeAddresses(filters?: Partial<GlobalFilters>): Promise<GcpComputeAddress[]>;
  getCloudRunServices(filters?: Partial<GlobalFilters>): Promise<GcpCloudRunService[]>;
  getCloudFunctions(filters?: Partial<GlobalFilters>): Promise<GcpCloudFunction[]>;
  getSqlInstances(filters?: Partial<GlobalFilters>): Promise<GcpSqlInstance[]>;
  getStorageBuckets(filters?: Partial<GlobalFilters>): Promise<GcpStorageBucket[]>;
  getBigQueryDatasets(filters?: Partial<GlobalFilters>): Promise<GcpBigQueryDataset[]>;
  getGkeClusters(filters?: Partial<GlobalFilters>): Promise<GcpGkeCluster[]>;
  getMemorystoreInstances(filters?: Partial<GlobalFilters>): Promise<GcpMemorystoreInstance[]>;
  getVertexAiEndpoints(filters?: Partial<GlobalFilters>): Promise<GcpVertexAiEndpoint[]>;
  getGeminiLicenses(filters?: Partial<GlobalFilters>): Promise<ExtGeminiLicense[]>;
  getIamPolicyBindings(filters?: Partial<GlobalFilters>): Promise<GcpIamPolicyBinding[]>;
  getServiceAccounts(filters?: Partial<GlobalFilters>): Promise<GcpServiceAccount[]>;
  getServiceAccountKeys(filters?: Partial<GlobalFilters>): Promise<GcpServiceAccountKey[]>;
  getSecretManagerSecrets(filters?: Partial<GlobalFilters>): Promise<GcpSecretManagerSecret[]>;
  getApiKeys(filters?: Partial<GlobalFilters>): Promise<GcpApiKey[]>;
  getKmsKeys(filters?: Partial<GlobalFilters>): Promise<GcpKmsKey[]>;
  getVpcNetworks(filters?: Partial<GlobalFilters>): Promise<GcpVpcNetwork[]>;
  getVpcSubnets(filters?: Partial<GlobalFilters>): Promise<GcpVpcSubnet[]>;
  getFirewallRules(filters?: Partial<GlobalFilters>): Promise<GcpFirewallRule[]>;
  getCloudNats(filters?: Partial<GlobalFilters>): Promise<GcpCloudNat[]>;
  getLoadBalancers(filters?: Partial<GlobalFilters>): Promise<GcpLoadBalancer[]>;
  getPubSubTopics(filters?: Partial<GlobalFilters>): Promise<GcpPubSubTopic[]>;
  getArtifactRegistryRepos(filters?: Partial<GlobalFilters>): Promise<GcpArtifactRegistryRepo[]>;
  getLoggingSinks(filters?: Partial<GlobalFilters>): Promise<GcpLoggingSink[]>;
}

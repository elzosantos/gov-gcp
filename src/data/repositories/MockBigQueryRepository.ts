import { createSeedSnapshot } from '@/data/seed';
import type {
  GcpResourceBase,
  GlobalFilters,
  GovernanceDatasetSnapshot,
  GovernanceStatus,
} from '@/types';
import type { IGovernanceRepository } from './IGovernanceRepository';

export interface MockRepositoryOptions {
  /** Latência simulada em milissegundos para emular leitura no BigQuery via BFF. */
  simulatedDelayMs?: number;
}

/**
 * Implementação mockada de `IGovernanceRepository`.
 * Mantém todo acesso a dados isolado atrás da interface para troca transparente pelo BFF real.
 */
export class MockBigQueryRepository implements IGovernanceRepository {
  private readonly delayMs: number;
  private readonly snapshot: GovernanceDatasetSnapshot;

  constructor(options: MockRepositoryOptions = {}) {
    this.delayMs = options.simulatedDelayMs ?? 120;
    this.snapshot = createSeedSnapshot();
  }

  private async simulateQuery<T>(data: T): Promise<T> {
    if (this.delayMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, this.delayMs));
    }
    return data;
  }

  private applyResourceFilters<T extends GcpResourceBase>(
    items: T[],
    filters?: Partial<GlobalFilters>,
  ): T[] {
    if (!filters) return items;

    const query = filters.searchQuery?.trim().toLowerCase();

    return items.filter((item) => {
      if (filters.projectIds && filters.projectIds.length > 0) {
        if (!filters.projectIds.includes(item.project_id)) return false;
      }

      const itemRegion = item.region ?? item.location;
      if (filters.regions && filters.regions.length > 0 && itemRegion) {
        if (!filters.regions.includes(itemRegion)) return false;
      }

      if (filters.environments && filters.environments.length > 0) {
        const env = item.labels.env as GlobalFilters['environments'][number] | undefined;
        if (!env || !filters.environments.includes(env)) return false;
      }

      if (filters.statuses && filters.statuses.length > 0) {
        const status = (item as GcpResourceBase & { governance?: { status: GovernanceStatus } }).governance?.status;
        if (!status || !filters.statuses.includes(status)) return false;
      }

      if (query) {
        const searchable = `${item.name} ${item.project_id} ${item._cq_id}`.toLowerCase();
        if (!searchable.includes(query)) return false;
      }

      return true;
    });
  }

  async getDatasetSnapshot(filters?: Partial<GlobalFilters>): Promise<GovernanceDatasetSnapshot> {
    return this.simulateQuery({
      ...this.snapshot,
      computeInstances: this.applyResourceFilters(this.snapshot.computeInstances, filters),
      computeDisks: this.applyResourceFilters(this.snapshot.computeDisks, filters),
      computeSnapshots: this.applyResourceFilters(this.snapshot.computeSnapshots, filters),
      computeAddresses: this.applyResourceFilters(this.snapshot.computeAddresses, filters),
      cloudRunServices: this.applyResourceFilters(this.snapshot.cloudRunServices, filters),
      cloudFunctions: this.applyResourceFilters(this.snapshot.cloudFunctions, filters),
      sqlInstances: this.applyResourceFilters(this.snapshot.sqlInstances, filters),
      storageBuckets: this.applyResourceFilters(this.snapshot.storageBuckets, filters),
      bigQueryDatasets: this.applyResourceFilters(this.snapshot.bigQueryDatasets, filters),
      gkeClusters: this.applyResourceFilters(this.snapshot.gkeClusters, filters),
      memorystoreInstances: this.applyResourceFilters(this.snapshot.memorystoreInstances, filters),
      vertexAiEndpoints: this.applyResourceFilters(this.snapshot.vertexAiEndpoints, filters),
      geminiLicenses: this.applyResourceFilters(this.snapshot.geminiLicenses, filters),
      iamPolicyBindings: this.applyResourceFilters(this.snapshot.iamPolicyBindings, filters),
      serviceAccounts: this.applyResourceFilters(this.snapshot.serviceAccounts, filters),
      serviceAccountKeys: this.applyResourceFilters(this.snapshot.serviceAccountKeys, filters),
      secretManagerSecrets: this.applyResourceFilters(this.snapshot.secretManagerSecrets, filters),
      apiKeys: this.applyResourceFilters(this.snapshot.apiKeys, filters),
      kmsKeys: this.applyResourceFilters(this.snapshot.kmsKeys, filters),
      vpcNetworks: this.applyResourceFilters(this.snapshot.vpcNetworks, filters),
      vpcSubnets: this.applyResourceFilters(this.snapshot.vpcSubnets, filters),
      firewallRules: this.applyResourceFilters(this.snapshot.firewallRules, filters),
      cloudNats: this.applyResourceFilters(this.snapshot.cloudNats, filters),
      loadBalancers: this.applyResourceFilters(this.snapshot.loadBalancers, filters),
      pubSubTopics: this.applyResourceFilters(this.snapshot.pubSubTopics, filters),
      artifactRegistryRepos: this.applyResourceFilters(this.snapshot.artifactRegistryRepos, filters),
      loggingSinks: this.applyResourceFilters(this.snapshot.loggingSinks, filters),
    });
  }

  async getSyncStatus() {
    return this.simulateQuery(this.snapshot.syncStatus);
  }

  async getBillingExport(filters?: Partial<GlobalFilters>) {
    const items = this.snapshot.billingExport.filter((record) => {
      if (filters?.projectIds?.length && !filters.projectIds.includes(record.project_id)) {
        return false;
      }
      if (filters?.regions?.length && !filters.regions.includes(record.region)) {
        return false;
      }
      return true;
    });
    return this.simulateQuery(items);
  }

  async getComputeInstances(filters?: Partial<GlobalFilters>) {
    return this.simulateQuery(this.applyResourceFilters(this.snapshot.computeInstances, filters));
  }

  async getComputeDisks(filters?: Partial<GlobalFilters>) {
    return this.simulateQuery(this.applyResourceFilters(this.snapshot.computeDisks, filters));
  }

  async getComputeSnapshots(filters?: Partial<GlobalFilters>) {
    return this.simulateQuery(this.applyResourceFilters(this.snapshot.computeSnapshots, filters));
  }

  async getComputeAddresses(filters?: Partial<GlobalFilters>) {
    return this.simulateQuery(this.applyResourceFilters(this.snapshot.computeAddresses, filters));
  }

  async getCloudRunServices(filters?: Partial<GlobalFilters>) {
    return this.simulateQuery(this.applyResourceFilters(this.snapshot.cloudRunServices, filters));
  }

  async getCloudFunctions(filters?: Partial<GlobalFilters>) {
    return this.simulateQuery(this.applyResourceFilters(this.snapshot.cloudFunctions, filters));
  }

  async getSqlInstances(filters?: Partial<GlobalFilters>) {
    return this.simulateQuery(this.applyResourceFilters(this.snapshot.sqlInstances, filters));
  }

  async getStorageBuckets(filters?: Partial<GlobalFilters>) {
    return this.simulateQuery(this.applyResourceFilters(this.snapshot.storageBuckets, filters));
  }

  async getBigQueryDatasets(filters?: Partial<GlobalFilters>) {
    return this.simulateQuery(this.applyResourceFilters(this.snapshot.bigQueryDatasets, filters));
  }

  async getGkeClusters(filters?: Partial<GlobalFilters>) {
    return this.simulateQuery(this.applyResourceFilters(this.snapshot.gkeClusters, filters));
  }

  async getMemorystoreInstances(filters?: Partial<GlobalFilters>) {
    return this.simulateQuery(this.applyResourceFilters(this.snapshot.memorystoreInstances, filters));
  }

  async getVertexAiEndpoints(filters?: Partial<GlobalFilters>) {
    return this.simulateQuery(this.applyResourceFilters(this.snapshot.vertexAiEndpoints, filters));
  }

  async getGeminiLicenses(filters?: Partial<GlobalFilters>) {
    return this.simulateQuery(this.applyResourceFilters(this.snapshot.geminiLicenses, filters));
  }

  async getIamPolicyBindings(filters?: Partial<GlobalFilters>) {
    return this.simulateQuery(this.applyResourceFilters(this.snapshot.iamPolicyBindings, filters));
  }

  async getServiceAccounts(filters?: Partial<GlobalFilters>) {
    return this.simulateQuery(this.applyResourceFilters(this.snapshot.serviceAccounts, filters));
  }

  async getServiceAccountKeys(filters?: Partial<GlobalFilters>) {
    return this.simulateQuery(this.applyResourceFilters(this.snapshot.serviceAccountKeys, filters));
  }

  async getSecretManagerSecrets(filters?: Partial<GlobalFilters>) {
    return this.simulateQuery(this.applyResourceFilters(this.snapshot.secretManagerSecrets, filters));
  }

  async getApiKeys(filters?: Partial<GlobalFilters>) {
    return this.simulateQuery(this.applyResourceFilters(this.snapshot.apiKeys, filters));
  }

  async getKmsKeys(filters?: Partial<GlobalFilters>) {
    return this.simulateQuery(this.applyResourceFilters(this.snapshot.kmsKeys, filters));
  }

  async getVpcNetworks(filters?: Partial<GlobalFilters>) {
    return this.simulateQuery(this.applyResourceFilters(this.snapshot.vpcNetworks, filters));
  }

  async getVpcSubnets(filters?: Partial<GlobalFilters>) {
    return this.simulateQuery(this.applyResourceFilters(this.snapshot.vpcSubnets, filters));
  }

  async getFirewallRules(filters?: Partial<GlobalFilters>) {
    return this.simulateQuery(this.applyResourceFilters(this.snapshot.firewallRules, filters));
  }

  async getCloudNats(filters?: Partial<GlobalFilters>) {
    return this.simulateQuery(this.applyResourceFilters(this.snapshot.cloudNats, filters));
  }

  async getLoadBalancers(filters?: Partial<GlobalFilters>) {
    return this.simulateQuery(this.applyResourceFilters(this.snapshot.loadBalancers, filters));
  }

  async getPubSubTopics(filters?: Partial<GlobalFilters>) {
    return this.simulateQuery(this.applyResourceFilters(this.snapshot.pubSubTopics, filters));
  }

  async getArtifactRegistryRepos(filters?: Partial<GlobalFilters>) {
    return this.simulateQuery(this.applyResourceFilters(this.snapshot.artifactRegistryRepos, filters));
  }

  async getLoggingSinks(filters?: Partial<GlobalFilters>) {
    return this.simulateQuery(this.applyResourceFilters(this.snapshot.loggingSinks, filters));
  }
}

export const governanceRepository: IGovernanceRepository = new MockBigQueryRepository();

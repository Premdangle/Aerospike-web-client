import Aerospike, { Client, policy } from 'aerospike';
import { AerospikeConnection } from '@/types/aerospike';

class AerospikeClientManager {
  private clients: Map<string, Client> = new Map();
  private activeConnectionId: string | null = null;

  // Parse host string to array of host objects
  private parseHosts(hosts: string): Array<{ addr: string; port: number }> {
    return hosts.split(',').map(host => {
      const [addr, portStr] = host.trim().split(':');
      return {
        addr: addr.trim(),
        port: parseInt(portStr || '3000', 10)
      };
    });
  }

  // Create client configuration
  private createConfig(connection: AerospikeConnection): any {
    const config: any = {
      hosts: this.parseHosts(connection.hosts),
      policies: {
        read: new policy.ReadPolicy({
          totalTimeout: connection.connectionTimeout || 1000,
          socketTimeout: connection.connectionTimeout || 1000,
        }),
        write: new policy.WritePolicy({
          totalTimeout: connection.connectionTimeout || 1000,
          socketTimeout: connection.connectionTimeout || 1000,
        }),
      },
      maxConnsPerNode: connection.maxConnsPerNode || 100,
      connTimeoutMs: connection.connectionTimeout || 1000,
    };

    if (connection.user && connection.password) {
      config.user = connection.user;
      config.password = connection.password;
    }

    if (connection.tlsEnabled) {
      config.tls = {
        enable: true,
      };
    }

    return config;
  }

  // Connect to Aerospike cluster
  async connect(connection: AerospikeConnection): Promise<Client> {
    // If client already exists, return it
    if (this.clients.has(connection.id)) {
      const client = this.clients.get(connection.id)!;
      // Check if client is still connected
      if (client.isConnected()) {
        return client;
      }
      // If not connected, remove it and create new connection
      this.clients.delete(connection.id);
    }

    const config = this.createConfig(connection);
    console.log('Connecting with config:', JSON.stringify({
      hosts: config.hosts,
      user: config.user,
      maxConnsPerNode: config.maxConnsPerNode,
    }, null, 2));

    const client = await Aerospike.connect(config);

    this.clients.set(connection.id, client);
    this.activeConnectionId = connection.id;

    return client;
  }

  // Get active client
  getClient(connectionId?: string): Client | null {
    const id = connectionId || this.activeConnectionId;
    if (!id) return null;
    return this.clients.get(id) || null;
  }

  // Get active connection ID
  getActiveConnectionId(): string | null {
    return this.activeConnectionId;
  }

  // Disconnect from cluster
  async disconnect(connectionId: string): Promise<void> {
    const client = this.clients.get(connectionId);
    if (client) {
      if (client.isConnected()) {
        await client.close();
      }
      this.clients.delete(connectionId);

      if (this.activeConnectionId === connectionId) {
        this.activeConnectionId = null;
      }
    }
  }

  // Disconnect all clients
  async disconnectAll(): Promise<void> {
    const promises = Array.from(this.clients.keys()).map(id =>
      this.disconnect(id)
    );
    await Promise.all(promises);
  }

  // Set active connection
  setActiveConnection(connectionId: string): void {
    if (this.clients.has(connectionId)) {
      this.activeConnectionId = connectionId;
    }
  }

  // Get info about cluster
  async getClusterInfo(connectionId?: string): Promise<any> {
    const client = this.getClient(connectionId);
    if (!client) throw new Error('No active connection');

    try {
      // Get node information
      const nodes = client.getNodes();
      return {
        connected: true,
        nodeCount: nodes.length,
        nodes: nodes.map(node => node.name),
      };
    } catch (error: any) {
      console.error('Error getting cluster info:', error);
      return {
        connected: true,
        error: error.message,
      };
    }
  }

  // Check if client is connected
  isConnected(connectionId?: string): boolean {
    const client = this.getClient(connectionId);
    return client ? client.isConnected() : false;
  }

  // Ensure connection exists and is active, reconnect if needed
  async ensureConnection(connection: AerospikeConnection): Promise<Client> {
    // Check if we already have a connected client for this connection
    const existingClient = this.clients.get(connection.id);
    if (existingClient && existingClient.isConnected()) {
      this.activeConnectionId = connection.id;
      return existingClient;
    }

    // If client exists but is disconnected, remove it
    if (existingClient) {
      this.clients.delete(connection.id);
    }

    // Create new connection
    return this.connect(connection);
  }
}

// Export singleton instance
export const aerospikeClientManager = new AerospikeClientManager();

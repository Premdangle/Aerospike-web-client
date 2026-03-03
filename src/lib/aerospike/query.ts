import Aerospike, { Client } from 'aerospike';
import { AerospikeRecord, QueryOptions, ScanOptions } from '@/types/aerospike';
import { aerospikeClientManager } from './client';

export class AerospikeQuery {
  private getClient(): Client {
    const client = aerospikeClientManager.getClient();
    if (!client) throw new Error('No active Aerospike connection');
    return client;
  }

  // Scan all records in a set
  async scan(options: ScanOptions): Promise<AerospikeRecord[]> {
    const client = this.getClient();
    const records: AerospikeRecord[] = [];

    const scan = client.scan(options.namespace, options.set);

    if (options.select && options.select.length > 0) {
      scan.select(options.select);
    }

    if (options.nobins) {
      scan.nobins = true;
    }

    if (options.concurrent !== undefined) {
      scan.concurrent = options.concurrent;
    }

    const stream = scan.foreach();

    return new Promise((resolve, reject) => {
      stream.on('data', (record) => {
        const keyValue = record.key.key;
        let processedKey: string | number;

        if (keyValue === undefined || keyValue === null) {
          // Key was not stored when record was created (missing SEND policy)
          // Show digest as PK (Primary Key)
          if (record.key.digest) {
            const digestHex = record.key.digest.toString('hex');
            processedKey = `PK:${digestHex.substring(0, 16)}...`;
          } else {
            processedKey = 'unknown';
          }
        } else if (Buffer.isBuffer(keyValue)) {
          processedKey = keyValue.toString('utf8');
        } else if (typeof keyValue === 'string') {
          processedKey = keyValue;
        } else if (typeof keyValue === 'number') {
          processedKey = keyValue;
        } else {
          processedKey = String(keyValue);
        }

        records.push({
          key: {
            namespace: record.key.ns,
            set: record.key.set,
            key: processedKey,
          },
          bins: record.bins || {},
          ttl: record.ttl,
          gen: record.gen,
        });
      });

      stream.on('error', (error) => {
        reject(error);
      });

      stream.on('end', () => {
        resolve(records);
      });
    });
  }

  // Query with secondary index
  async query(options: QueryOptions): Promise<AerospikeRecord[]> {
    const client = this.getClient();
    const records: AerospikeRecord[] = [];

    const query = client.query(options.namespace, options.set);

    // Apply filters if provided
    if (options.filters && options.filters.length > 0) {
      options.filters.forEach(filter => {
        if (filter.operation === 'equals' && filter.value !== undefined) {
          query.where(Aerospike.filter.equal(filter.bin, filter.value));
        } else if (filter.operation === 'range' && filter.min !== undefined && filter.max !== undefined) {
          query.where(Aerospike.filter.range(filter.bin, filter.min, filter.max));
        } else if (filter.operation === 'contains' && filter.value !== undefined) {
          query.where(Aerospike.filter.contains(filter.bin, filter.value, Aerospike.indexType.DEFAULT));
        }
      });
    }

    const stream = query.foreach();

    return new Promise((resolve, reject) => {
      stream.on('data', (record) => {
        const keyValue = record.key.key;
        let processedKey: string | number;

        if (keyValue === undefined || keyValue === null) {
          // Key was not stored when record was created (missing SEND policy)
          // Show digest as PK (Primary Key)
          if (record.key.digest) {
            const digestHex = record.key.digest.toString('hex');
            processedKey = `PK:${digestHex.substring(0, 16)}...`;
          } else {
            processedKey = 'unknown';
          }
        } else if (Buffer.isBuffer(keyValue)) {
          processedKey = keyValue.toString('utf8');
        } else if (typeof keyValue === 'string') {
          processedKey = keyValue;
        } else if (typeof keyValue === 'number') {
          processedKey = keyValue;
        } else {
          processedKey = String(keyValue);
        }

        records.push({
          key: {
            namespace: record.key.ns,
            set: record.key.set,
            key: processedKey,
          },
          bins: record.bins || {},
          ttl: record.ttl,
          gen: record.gen,
        });
      });

      stream.on('error', (error) => {
        reject(error);
      });

      stream.on('end', () => {
        resolve(records);
      });
    });
  }

  // Get list of namespaces
  async getNamespaces(): Promise<string[]> {
    const client = this.getClient();
    const info = await client.infoAll('namespaces');

    // Parse namespace info
    const namespaces = new Set<string>();

    // Handle array format (newer Aerospike client versions)
    if (Array.isArray(info)) {
      info.forEach((nodeData: any) => {
        if (nodeData.info && typeof nodeData.info === 'string') {
          // Format: "namespaces\tsuperteam\n" or "namespaces;ns1;ns2"
          const infoStr = nodeData.info.trim();
          // Split by tabs, newlines, or semicolons
          const parts = infoStr.split(/[\t\n;]+/).filter((s: string) => s.length > 0);
          // Skip the first part if it's the command name "namespaces"
          parts.forEach((ns: string) => {
            if (ns !== 'namespaces') {
              namespaces.add(ns);
            }
          });
        }
      });
    } else {
      // Handle object format (older versions)
      Object.values(info).forEach((nodeInfo: any) => {
        if (typeof nodeInfo === 'string') {
          const ns = nodeInfo.split(';').filter((s: string) => s.length > 0);
          ns.forEach((n: string) => namespaces.add(n));
        } else if (nodeInfo && typeof nodeInfo === 'object' && nodeInfo.info) {
          const infoStr = nodeInfo.info.trim();
          const parts = infoStr.split(/[\t\n;]+/).filter((s: string) => s.length > 0);
          parts.forEach((ns: string) => {
            if (ns !== 'namespaces') {
              namespaces.add(ns);
            }
          });
        }
      });
    }

    return Array.from(namespaces);
  }

  // Get list of sets in namespace
  async getSets(namespace: string): Promise<string[]> {
    const client = this.getClient();
    const info = await client.infoAll('sets');

    const sets = new Set<string>();

    // Handle array format (newer Aerospike client versions)
    if (Array.isArray(info)) {
      info.forEach((nodeData: any) => {
        if (nodeData.info && typeof nodeData.info === 'string') {
          const lines = nodeData.info.split('\n');
          lines.forEach((line: string) => {
            if (line.includes(`ns=${namespace}`)) {
              const match = line.match(/set=([^:;]+)/);
              if (match) {
                sets.add(match[1]);
              }
            }
          });
        }
      });
    } else {
      // Handle object format (older versions)
      Object.values(info).forEach((nodeInfo: any) => {
        let infoStr = '';
        if (typeof nodeInfo === 'string') {
          infoStr = nodeInfo;
        } else if (nodeInfo && nodeInfo.info) {
          infoStr = nodeInfo.info;
        }

        if (infoStr) {
          const lines = infoStr.split('\n');
          lines.forEach((line: string) => {
            if (line.includes(`ns=${namespace}`)) {
              const match = line.match(/set=([^:;]+)/);
              if (match) {
                sets.add(match[1]);
              }
            }
          });
        }
      });
    }

    return Array.from(sets);
  }

  // Get secondary indexes
  async getIndexes(namespace: string): Promise<any[]> {
    const client = this.getClient();
    try {
      const info = await client.infoAll('sindex');

      const indexes: any[] = [];

      // Handle array format (newer Aerospike client versions)
      if (Array.isArray(info)) {
        info.forEach((nodeData: any) => {
          if (nodeData.info && typeof nodeData.info === 'string') {
            const lines = nodeData.info.split('\n');
            lines.forEach((line: string) => {
              if (line && line.includes(`ns=${namespace}`)) {
                const indexInfo: any = {};
                line.split(':').forEach(part => {
                  const [key, value] = part.split('=');
                  if (key && value) {
                    indexInfo[key] = value;
                  }
                });
                if (Object.keys(indexInfo).length > 0) {
                  indexes.push(indexInfo);
                }
              }
            });
          }
        });
      } else {
        // Handle object format (older versions)
        Object.values(info).forEach((nodeInfo: any) => {
          let infoStr = '';
          if (typeof nodeInfo === 'string') {
            infoStr = nodeInfo;
          } else if (nodeInfo && nodeInfo.info) {
            infoStr = nodeInfo.info;
          }

          if (infoStr) {
            const lines = infoStr.split('\n');
            lines.forEach((line: string) => {
              if (line && line.includes(`ns=${namespace}`)) {
                const indexInfo: any = {};
                line.split(':').forEach(part => {
                  const [key, value] = part.split('=');
                  if (key && value) {
                    indexInfo[key] = value;
                  }
                });
                if (Object.keys(indexInfo).length > 0) {
                  indexes.push(indexInfo);
                }
              }
            });
          }
        });
      }

      return indexes;
    } catch (error) {
      console.error('Error getting indexes:', error);
      return [];
    }
  }

  // Create secondary index
  async createIndex(
    namespace: string,
    set: string,
    binName: string,
    indexName: string,
    datatype: 'numeric' | 'string' | 'geo2dsphere'
  ): Promise<void> {
    const client = this.getClient();

    let indexType;
    if (datatype === 'numeric') {
      indexType = Aerospike.indexDataType.NUMERIC;
    } else if (datatype === 'string') {
      indexType = Aerospike.indexDataType.STRING;
    } else {
      indexType = Aerospike.indexDataType.GEO2DSPHERE;
    }

    await client.createIndex({
      ns: namespace,
      set: set,
      bin: binName,
      index: indexName,
      datatype: indexType,
    });
  }

  // Drop secondary index
  async dropIndex(namespace: string, indexName: string): Promise<void> {
    const client = this.getClient();
    await client.indexRemove(namespace, indexName);
  }
}

export const aerospikeQuery = new AerospikeQuery();

import Aerospike, { Client, Key, policy } from 'aerospike';
import { AerospikeRecord } from '@/types/aerospike';
import { aerospikeClientManager } from './client';

export class AerospikeOperations {
  private getClient(): Client {
    const client = aerospikeClientManager.getClient();
    if (!client) throw new Error('No active Aerospike connection');
    return client;
  }

  // Create key object
  private createKey(namespace: string, set: string, key: string | number): Key {
    return new Aerospike.Key(namespace, set, key);
  }

  // PUT: Create or update a record
  async put(
    namespace: string,
    set: string,
    key: string | number,
    bins: Record<string, any>,
    ttl?: number
  ): Promise<AerospikeRecord> {
    const client = this.getClient();
    const recordKey = this.createKey(namespace, set, key);

    const meta = ttl ? { ttl } : undefined;
    const writePolicy = new policy.WritePolicy({
      totalTimeout: 1000,
      key: Aerospike.policy.key.SEND, // Store the user key with the record
    });

    await client.put(recordKey, bins, meta, writePolicy);

    return {
      key: { namespace, set, key },
      bins,
      ttl,
    };
  }

  // GET: Read a record
  async get(
    namespace: string,
    set: string,
    key: string | number
  ): Promise<AerospikeRecord | null> {
    const client = this.getClient();
    const recordKey = this.createKey(namespace, set, key);

    try {
      const record = await client.get(recordKey);
      return {
        key: { namespace, set, key },
        bins: record.bins,
        ttl: record.ttl,
        gen: record.gen,
      };
    } catch (error: any) {
      if (error.code === Aerospike.status.ERR_RECORD_NOT_FOUND) {
        return null;
      }
      throw error;
    }
  }

  // DELETE: Remove a record
  async remove(
    namespace: string,
    set: string,
    key: string | number
  ): Promise<boolean> {
    const client = this.getClient();
    const recordKey = this.createKey(namespace, set, key);

    try {
      await client.remove(recordKey);
      return true;
    } catch (error: any) {
      if (error.code === Aerospike.status.ERR_RECORD_NOT_FOUND) {
        return false;
      }
      throw error;
    }
  }

  // EXISTS: Check if record exists
  async exists(
    namespace: string,
    set: string,
    key: string | number
  ): Promise<boolean> {
    const client = this.getClient();
    const recordKey = this.createKey(namespace, set, key);

    try {
      await client.exists(recordKey);
      return true;
    } catch (error: any) {
      if (error.code === Aerospike.status.ERR_RECORD_NOT_FOUND) {
        return false;
      }
      throw error;
    }
  }

  // SELECT: Get specific bins
  async select(
    namespace: string,
    set: string,
    key: string | number,
    bins: string[]
  ): Promise<AerospikeRecord | null> {
    const client = this.getClient();
    const recordKey = this.createKey(namespace, set, key);

    try {
      const record = await client.select(recordKey, bins);
      return {
        key: { namespace, set, key },
        bins: record.bins,
        ttl: record.ttl,
        gen: record.gen,
      };
    } catch (error: any) {
      if (error.code === Aerospike.status.ERR_RECORD_NOT_FOUND) {
        return null;
      }
      throw error;
    }
  }

  // UPDATE: Add bins to existing record
  async addBins(
    namespace: string,
    set: string,
    key: string | number,
    bins: Record<string, any>
  ): Promise<AerospikeRecord> {
    const client = this.getClient();
    const recordKey = this.createKey(namespace, set, key);

    const ops = Object.entries(bins).map(([bin, value]) =>
      Aerospike.operations.write(bin, value)
    );

    await client.operate(recordKey, ops);

    return await this.get(namespace, set, key) as AerospikeRecord;
  }

  // OPERATE: Perform multiple operations atomically
  async operate(
    namespace: string,
    set: string,
    key: string | number,
    operations: any[]
  ): Promise<AerospikeRecord> {
    const client = this.getClient();
    const recordKey = this.createKey(namespace, set, key);

    const record = await client.operate(recordKey, operations);

    return {
      key: { namespace, set, key },
      bins: record.bins,
      ttl: record.ttl,
      gen: record.gen,
    };
  }
}

export const aerospikeOperations = new AerospikeOperations();

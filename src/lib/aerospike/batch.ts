import Aerospike, { Client } from 'aerospike';
import { AerospikeRecord, BatchOperation, BatchImportOptions } from '@/types/aerospike';
import { aerospikeClientManager } from './client';
import { parse } from 'papaparse';

export class AerospikeBatch {
  private getClient(): Client {
    const client = aerospikeClientManager.getClient();
    if (!client) throw new Error('No active Aerospike connection');
    return client;
  }

  // Batch read multiple records
  async batchRead(keys: Array<{ namespace: string; set: string; key: string | number }>): Promise<AerospikeRecord[]> {
    const client = this.getClient();
    const aerospikeKeys = keys.map(k => new Aerospike.Key(k.namespace, k.set, k.key));

    const results = await client.batchRead(aerospikeKeys);

    return results.map((result, index) => {
      if (result.status === Aerospike.status.OK) {
        return {
          key: keys[index],
          bins: result.record.bins,
          ttl: result.record.ttl,
          gen: result.record.gen,
        };
      }
      return {
        key: keys[index],
        bins: {},
      };
    });
  }

  // Batch write multiple records
  async batchWrite(operations: BatchOperation[]): Promise<{ success: number; failed: number }> {
    const client = this.getClient();
    let success = 0;
    let failed = 0;

    // Process in batches to avoid overwhelming the cluster
    const batchSize = 100;
    for (let i = 0; i < operations.length; i += batchSize) {
      const batch = operations.slice(i, i + batchSize);

      const promises = batch.map(async (op) => {
        try {
          const key = new Aerospike.Key(op.key.namespace, op.key.set, op.key.key);

          if (op.type === 'write' && op.bins) {
            await client.put(key, op.bins);
          } else if (op.type === 'delete') {
            await client.remove(key);
          }

          success++;
        } catch (error) {
          console.error('Batch operation failed:', error);
          failed++;
        }
      });

      await Promise.all(promises);
    }

    return { success, failed };
  }

  // Import from CSV
  async importFromCSV(csvData: string, options: Omit<BatchImportOptions, 'data'>): Promise<{ success: number; failed: number; errors: string[] }> {
    return new Promise((resolve) => {
      const errors: string[] = [];
      let success = 0;
      let failed = 0;

      parse(csvData, {
        header: true,
        skipEmptyLines: true,
        complete: async (results) => {
          const operations: BatchOperation[] = results.data.map((row: any, index: number) => {
            try {
              // Extract key from 'key' column
              const keyValue = row.key || row.Key || row.KEY;
              if (!keyValue) {
                errors.push(`Row ${index + 1}: Missing key field`);
                failed++;
                return null;
              }

              // Create bins from remaining columns
              const bins: Record<string, any> = {};
              Object.entries(row).forEach(([column, value]) => {
                if (column !== 'key' && column !== 'Key' && column !== 'KEY') {
                  // Try to parse as JSON for complex types
                  try {
                    bins[column] = JSON.parse(value as string);
                  } catch {
                    bins[column] = value;
                  }
                }
              });

              return {
                type: 'write' as const,
                key: {
                  namespace: options.namespace,
                  set: options.set,
                  key: keyValue,
                },
                bins,
              };
            } catch (error) {
              errors.push(`Row ${index + 1}: ${error}`);
              failed++;
              return null;
            }
          }).filter(Boolean) as BatchOperation[];

          try {
            const result = await this.batchWrite(operations);
            success = result.success;
            failed += result.failed;
          } catch (error) {
            errors.push(`Batch write failed: ${error}`);
          }

          resolve({ success, failed, errors });
        },
        error: (error) => {
          errors.push(`CSV parsing error: ${error.message}`);
          resolve({ success, failed, errors });
        },
      });
    });
  }

  // Import from JSON
  async importFromJSON(jsonData: string, options: Omit<BatchImportOptions, 'data'>): Promise<{ success: number; failed: number; errors: string[] }> {
    const errors: string[] = [];
    let success = 0;
    let failed = 0;

    try {
      const data = JSON.parse(jsonData);
      const records = Array.isArray(data) ? data : [data];

      const operations: BatchOperation[] = records.map((record: any, index: number) => {
        try {
          const keyValue = record.key || record.Key || record.KEY;
          if (!keyValue) {
            errors.push(`Record ${index + 1}: Missing key field`);
            failed++;
            return null;
          }

          // Extract bins (all fields except key)
          const bins: Record<string, any> = {};
          Object.entries(record).forEach(([field, value]) => {
            if (field !== 'key' && field !== 'Key' && field !== 'KEY') {
              bins[field] = value;
            }
          });

          return {
            type: 'write' as const,
            key: {
              namespace: options.namespace,
              set: options.set,
              key: keyValue,
            },
            bins,
          };
        } catch (error) {
          errors.push(`Record ${index + 1}: ${error}`);
          failed++;
          return null;
        }
      }).filter(Boolean) as BatchOperation[];

      const result = await this.batchWrite(operations);
      success = result.success;
      failed += result.failed;
    } catch (error) {
      errors.push(`JSON parsing error: ${error}`);
    }

    return { success, failed, errors };
  }

  // Export to CSV
  async exportToCSV(records: AerospikeRecord[]): Promise<string> {
    if (records.length === 0) {
      return '';
    }

    // Get all unique bin names
    const binNames = new Set<string>();
    records.forEach(record => {
      Object.keys(record.bins).forEach(bin => binNames.add(bin));
    });

    // Create CSV header
    const headers = ['key', ...Array.from(binNames)];
    const csvRows = [headers.join(',')];

    // Add data rows
    records.forEach(record => {
      const row: string[] = [String(record.key.key)];

      Array.from(binNames).forEach(bin => {
        const value = record.bins[bin];
        if (value === undefined || value === null) {
          row.push('');
        } else if (typeof value === 'object') {
          row.push(`"${JSON.stringify(value).replace(/"/g, '""')}"`);
        } else {
          row.push(`"${String(value).replace(/"/g, '""')}"`);
        }
      });

      csvRows.push(row.join(','));
    });

    return csvRows.join('\n');
  }

  // Export to JSON
  async exportToJSON(records: AerospikeRecord[]): Promise<string> {
    const data = records.map(record => ({
      key: record.key.key,
      ...record.bins,
    }));

    return JSON.stringify(data, null, 2);
  }
}

export const aerospikeBatch = new AerospikeBatch();

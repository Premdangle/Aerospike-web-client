import { AerospikeConnection } from '@/types/aerospike';
import { aerospikeClientManager } from './client';

// Get connection from environment variables
export function getDefaultConnection(): AerospikeConnection {
  return {
    id: 'default',
    name: 'Default Connection',
    hosts: process.env.AEROSPIKE_HOSTS || 'localhost:3000',
    namespace: process.env.AEROSPIKE_NAMESPACE || 'test',
    user: process.env.AEROSPIKE_USERNAME,
    password: process.env.AEROSPIKE_PASSWORD,
    maxConnsPerNode: parseInt(process.env.AEROSPIKE_CONNECTION_QUEUE_SIZE || '256'),
    connectionTimeout: parseInt(process.env.AEROSPIKE_TIMEOUT_SECONDS || '30') * 1000,
  };
}

// Ensure we have an active connection, using default from env if needed
export async function ensureConnection(connection?: AerospikeConnection) {
  const conn = connection || getDefaultConnection();
  return aerospikeClientManager.ensureConnection(conn);
}

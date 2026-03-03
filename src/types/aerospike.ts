import { Client } from 'aerospike';

export interface AerospikeConnection {
  id: string;
  name: string;
  hosts: string; // e.g., "localhost:3000,host2:3000"
  namespace: string;
  user?: string;
  password?: string;
  tlsEnabled?: boolean;
  maxConnsPerNode?: number;
  connectionTimeout?: number;
  isActive?: boolean;
  lastConnected?: Date;
}

export interface AerospikeRecord {
  key: {
    namespace: string;
    set: string;
    key: string | number;
  };
  bins: Record<string, any>;
  ttl?: number;
  gen?: number;
  metadata?: {
    ttl: number;
    gen: number;
  };
}

export interface QueryOptions {
  namespace: string;
  set: string;
  indexName?: string;
  filters?: Array<{
    bin: string;
    operation: 'equals' | 'range' | 'contains';
    value?: any;
    min?: any;
    max?: any;
  }>;
  limit?: number;
  offset?: number;
}

export interface ScanOptions {
  namespace: string;
  set: string;
  concurrent?: boolean;
  nobins?: boolean;
  select?: string[];
  percentage?: number;
}

export interface BatchOperation {
  type: 'read' | 'write' | 'delete';
  key: {
    namespace: string;
    set: string;
    key: string | number;
  };
  bins?: Record<string, any>;
}

export interface SecondaryIndex {
  namespace: string;
  set: string;
  name: string;
  bin: string;
  datatype: 'numeric' | 'string' | 'geo2dsphere';
  indexType: 'default' | 'list' | 'mapkeys' | 'mapvalues';
}

export interface BatchImportOptions {
  namespace: string;
  set: string;
  data: Array<{
    key: string | number;
    bins: Record<string, any>;
  }>;
  ttl?: number;
}

export interface BatchExportOptions {
  namespace: string;
  set: string;
  format: 'csv' | 'json';
  filters?: QueryOptions['filters'];
}

export type ConnectionStatus = 'connected' | 'disconnected' | 'error' | 'connecting';

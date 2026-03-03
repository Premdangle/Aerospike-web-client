import { NextRequest, NextResponse } from 'next/server';
import { aerospikeBatch } from '@/lib/aerospike/batch';
import { aerospikeQuery } from '@/lib/aerospike/query';
import { ensureConnection } from '@/lib/aerospike/connectionHelper';
import { AerospikeConnection } from '@/types/aerospike';
import { z } from 'zod';

export const runtime = 'nodejs';

const exportSchema = z.object({
  namespace: z.string(),
  set: z.string(),
  format: z.enum(['csv', 'json']),
  connection: z.object({
    id: z.string(),
    name: z.string(),
    hosts: z.string(),
    namespace: z.string(),
    user: z.string().optional(),
    password: z.string().optional(),
    tlsEnabled: z.boolean().optional(),
    maxConnsPerNode: z.number().optional(),
    connectionTimeout: z.number().optional(),
  }).optional(),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { namespace, set, format, connection } = exportSchema.parse(body);

    // Ensure we have an active connection (uses default from env if connection not provided)
    await ensureConnection(connection as AerospikeConnection | undefined);

    // Scan to get all records
    const records = await aerospikeQuery.scan({ namespace, set });

    let data;
    let filename;
    if (format === 'csv') {
      data = await aerospikeBatch.exportToCSV(records);
      filename = `${namespace}_${set}_${Date.now()}.csv`;
    } else {
      data = await aerospikeBatch.exportToJSON(records);
      filename = `${namespace}_${set}_${Date.now()}.json`;
    }

    return NextResponse.json({
      success: true,
      data,
      filename,
      count: records.length,
    });
  } catch (error: any) {
    return NextResponse.json(
      {
        success: false,
        error: error.message || 'Failed to export data',
      },
      { status: 500 }
    );
  }
}

import { NextRequest, NextResponse } from 'next/server';
import { aerospikeQuery } from '@/lib/aerospike/query';
import { ensureConnection } from '@/lib/aerospike/connectionHelper';
import { ScanOptions, AerospikeConnection } from '@/types/aerospike';
import { z } from 'zod';

export const runtime = 'nodejs';

const scanSchema = z.object({
  namespace: z.string(),
  set: z.string(),
  concurrent: z.boolean().optional(),
  nobins: z.boolean().optional(),
  select: z.array(z.string()).optional(),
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
    const { connection, ...scanOptions } = scanSchema.parse(body);

    // Ensure we have an active connection (uses default from env if connection not provided)
    await ensureConnection(connection as AerospikeConnection | undefined);

    const records = await aerospikeQuery.scan(scanOptions as ScanOptions);

    return NextResponse.json({
      success: true,
      records,
      count: records.length,
    });
  } catch (error: any) {
    return NextResponse.json(
      {
        success: false,
        error: error.message || 'Failed to execute scan',
      },
      { status: 500 }
    );
  }
}

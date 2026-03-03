import { NextRequest, NextResponse } from 'next/server';
import { aerospikeQuery } from '@/lib/aerospike/query';
import { ensureConnection } from '@/lib/aerospike/connectionHelper';
import { QueryOptions } from '@/types/aerospike';
import { z } from 'zod';

export const runtime = 'nodejs';

const querySchema = z.object({
  namespace: z.string(),
  set: z.string(),
  filters: z.array(z.object({
    bin: z.string(),
    operation: z.enum(['equals', 'range', 'contains']),
    value: z.any().optional(),
    min: z.any().optional(),
    max: z.any().optional(),
  })).optional(),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const options = querySchema.parse(body) as QueryOptions;

    // Ensure connection using default from env
    await ensureConnection();

    const records = await aerospikeQuery.query(options);

    return NextResponse.json({
      success: true,
      records,
      count: records.length,
    });
  } catch (error: any) {
    return NextResponse.json(
      {
        success: false,
        error: error.message || 'Failed to execute query',
      },
      { status: 500 }
    );
  }
}

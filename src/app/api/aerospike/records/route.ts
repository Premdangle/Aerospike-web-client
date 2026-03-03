import { NextRequest, NextResponse } from 'next/server';
import { aerospikeOperations } from '@/lib/aerospike/operations';
import { ensureConnection } from '@/lib/aerospike/connectionHelper';
import { z } from 'zod';

export const runtime = 'nodejs';

const createRecordSchema = z.object({
  namespace: z.string(),
  set: z.string(),
  key: z.union([z.string(), z.number()]),
  bins: z.record(z.string(), z.any()),
  ttl: z.number().optional(),
});

// CREATE: Create a new record
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { namespace, set, key, bins, ttl } = createRecordSchema.parse(body);

    // Ensure connection using default from env
    await ensureConnection();

    const record = await aerospikeOperations.put(
      namespace,
      set,
      key,
      bins,
      ttl
    );

    return NextResponse.json({
      success: true,
      record,
    });
  } catch (error: any) {
    return NextResponse.json(
      {
        success: false,
        error: error.message || 'Failed to create record',
      },
      { status: 500 }
    );
  }
}

// READ: Get a record
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const namespace = searchParams.get('namespace');
    const set = searchParams.get('set');
    const key = searchParams.get('key');

    if (!namespace || !set || !key) {
      return NextResponse.json(
        { success: false, error: 'namespace, set, and key are required' },
        { status: 400 }
      );
    }

    // Ensure connection using default from env
    await ensureConnection();

    const record = await aerospikeOperations.get(namespace, set, key);

    if (!record) {
      return NextResponse.json(
        { success: false, error: 'Record not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      record,
    });
  } catch (error: any) {
    return NextResponse.json(
      {
        success: false,
        error: error.message || 'Failed to fetch record',
      },
      { status: 500 }
    );
  }
}

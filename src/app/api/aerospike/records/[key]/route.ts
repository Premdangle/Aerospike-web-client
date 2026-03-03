import { NextRequest, NextResponse } from 'next/server';
import { aerospikeOperations } from '@/lib/aerospike/operations';
import { ensureConnection } from '@/lib/aerospike/connectionHelper';
import { z } from 'zod';

export const runtime = 'nodejs';

const updateRecordSchema = z.object({
  namespace: z.string(),
  set: z.string(),
  bins: z.record(z.string(), z.any()),
  ttl: z.number().optional(),
});

// GET: Read single record
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ key: string }> }
) {
  try {
    const { key } = await params;
    const { searchParams } = new URL(request.url);
    const namespace = searchParams.get('namespace');
    const set = searchParams.get('set');

    if (!namespace || !set) {
      return NextResponse.json(
        { success: false, error: 'namespace and set are required' },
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

// PUT: Update record
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ key: string }> }
) {
  try {
    const { key } = await params;
    const body = await request.json();
    const { namespace, set, bins, ttl } = updateRecordSchema.parse(body);

    // Ensure connection using default from env
    await ensureConnection();

    const record = await aerospikeOperations.put(namespace, set, key, bins, ttl);

    return NextResponse.json({
      success: true,
      record,
    });
  } catch (error: any) {
    return NextResponse.json(
      {
        success: false,
        error: error.message || 'Failed to update record',
      },
      { status: 500 }
    );
  }
}

// DELETE: Delete record
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ key: string }> }
) {
  try {
    const { key } = await params;
    const { searchParams } = new URL(request.url);
    const namespace = searchParams.get('namespace');
    const set = searchParams.get('set');

    if (!namespace || !set) {
      return NextResponse.json(
        { success: false, error: 'namespace and set are required' },
        { status: 400 }
      );
    }

    // Ensure connection using default from env
    await ensureConnection();

    const deleted = await aerospikeOperations.remove(namespace, set, key);

    return NextResponse.json({
      success: true,
      deleted,
    });
  } catch (error: any) {
    return NextResponse.json(
      {
        success: false,
        error: error.message || 'Failed to delete record',
      },
      { status: 500 }
    );
  }
}

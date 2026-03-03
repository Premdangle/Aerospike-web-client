import { NextRequest, NextResponse } from 'next/server';
import { aerospikeQuery } from '@/lib/aerospike/query';
import { z } from 'zod';

export const runtime = 'nodejs';

const createIndexSchema = z.object({
  namespace: z.string(),
  set: z.string(),
  binName: z.string(),
  indexName: z.string(),
  datatype: z.enum(['numeric', 'string', 'geo2dsphere']),
});

const dropIndexSchema = z.object({
  namespace: z.string(),
  indexName: z.string(),
});

// GET: List indexes
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const namespace = searchParams.get('namespace');

    if (!namespace) {
      return NextResponse.json(
        { success: false, error: 'namespace parameter required' },
        { status: 400 }
      );
    }

    const indexes = await aerospikeQuery.getIndexes(namespace);

    return NextResponse.json({
      success: true,
      indexes,
    });
  } catch (error: any) {
    return NextResponse.json(
      {
        success: false,
        error: error.message || 'Failed to fetch indexes',
      },
      { status: 500 }
    );
  }
}

// POST: Create index
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { namespace, set, binName, indexName, datatype } = createIndexSchema.parse(body);

    await aerospikeQuery.createIndex(namespace, set, binName, indexName, datatype);

    return NextResponse.json({
      success: true,
      message: 'Index created successfully',
    });
  } catch (error: any) {
    return NextResponse.json(
      {
        success: false,
        error: error.message || 'Failed to create index',
      },
      { status: 500 }
    );
  }
}

// DELETE: Drop index
export async function DELETE(request: NextRequest) {
  try {
    const body = await request.json();
    const { namespace, indexName } = dropIndexSchema.parse(body);

    await aerospikeQuery.dropIndex(namespace, indexName);

    return NextResponse.json({
      success: true,
      message: 'Index dropped successfully',
    });
  } catch (error: any) {
    return NextResponse.json(
      {
        success: false,
        error: error.message || 'Failed to drop index',
      },
      { status: 500 }
    );
  }
}

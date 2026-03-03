import { NextRequest, NextResponse } from 'next/server';
import { aerospikeQuery } from '@/lib/aerospike/query';
import { ensureConnection } from '@/lib/aerospike/connectionHelper';

export const runtime = 'nodejs';

export async function GET(request: NextRequest) {
  try {
    // Ensure connection using default from env
    await ensureConnection();

    const namespaces = await aerospikeQuery.getNamespaces();

    return NextResponse.json({
      success: true,
      namespaces,
    });
  } catch (error: any) {
    return NextResponse.json(
      {
        success: false,
        error: error.message || 'Failed to fetch namespaces',
      },
      { status: 500 }
    );
  }
}

import { NextRequest, NextResponse } from 'next/server';
import { aerospikeQuery } from '@/lib/aerospike/query';
import { ensureConnection } from '@/lib/aerospike/connectionHelper';

export const runtime = 'nodejs';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const namespace = searchParams.get('namespace');

    if (!namespace) {
      return NextResponse.json(
        { success: false, error: 'Namespace parameter required' },
        { status: 400 }
      );
    }

    // Ensure connection using default from env
    await ensureConnection();

    const sets = await aerospikeQuery.getSets(namespace);

    return NextResponse.json({
      success: true,
      sets,
    });
  } catch (error: any) {
    return NextResponse.json(
      {
        success: false,
        error: error.message || 'Failed to fetch sets',
      },
      { status: 500 }
    );
  }
}

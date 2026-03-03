import { NextRequest, NextResponse } from 'next/server';
import { aerospikeClientManager } from '@/lib/aerospike/client';
import { AerospikeConnection } from '@/types/aerospike';
import { z } from 'zod';

// Force this route to use Node.js runtime (required for Aerospike native module)
export const runtime = 'nodejs';

const connectionSchema = z.object({
  id: z.string(),
  name: z.string(),
  hosts: z.string(),
  namespace: z.string(),
  user: z.string().optional(),
  password: z.string().optional(),
  tlsEnabled: z.boolean().optional(),
  maxConnsPerNode: z.number().optional(),
  connectionTimeout: z.number().optional(),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const connection = connectionSchema.parse(body) as AerospikeConnection;

    const client = await aerospikeClientManager.connect(connection);
    const info = await aerospikeClientManager.getClusterInfo(connection.id);

    return NextResponse.json({
      success: true,
      message: 'Connected successfully',
      info,
    });
  } catch (error: any) {
    console.error('Connection error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error.message || 'Failed to connect',
      },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const connectionId = searchParams.get('connectionId');

    if (!connectionId) {
      return NextResponse.json(
        { success: false, error: 'Connection ID required' },
        { status: 400 }
      );
    }

    await aerospikeClientManager.disconnect(connectionId);

    return NextResponse.json({
      success: true,
      message: 'Disconnected successfully',
    });
  } catch (error: any) {
    return NextResponse.json(
      {
        success: false,
        error: error.message || 'Failed to disconnect',
      },
      { status: 500 }
    );
  }
}

import { NextRequest, NextResponse } from 'next/server';
import { aerospikeBatch } from '@/lib/aerospike/batch';
import { z } from 'zod';

export const runtime = 'nodejs';

const importSchema = z.object({
  namespace: z.string(),
  set: z.string(),
  format: z.enum(['csv', 'json']),
  data: z.string(),
  ttl: z.number().optional(),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { namespace, set, format, data, ttl } = importSchema.parse(body);

    let result;
    if (format === 'csv') {
      result = await aerospikeBatch.importFromCSV(data, { namespace, set, ttl });
    } else {
      result = await aerospikeBatch.importFromJSON(data, { namespace, set, ttl });
    }

    return NextResponse.json({
      ...result,
      success: result.success > 0,
    });
  } catch (error: any) {
    return NextResponse.json(
      {
        success: false,
        error: error.message || 'Failed to import data',
      },
      { status: 500 }
    );
  }
}

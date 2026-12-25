import { sql } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { db } from '@/db';

const NO_STORE_HEADERS = {
  'Cache-Control': 'no-store',
};

export async function GET() {
  const startedAt = performance.now();

  try {
    await db.execute(sql`SELECT 1`);
    const latencyMs = Math.max(0, Math.round(performance.now() - startedAt));

    return NextResponse.json(
      {
        status: 'ok' as const,
        database: 'connected' as const,
        latencyMs,
        timestamp: new Date().toISOString(),
      },
      {
        status: 200,
        headers: NO_STORE_HEADERS,
      },
    );
  } catch {
    return NextResponse.json(
      {
        status: 'degraded' as const,
        database: 'error' as const,
        timestamp: new Date().toISOString(),
      },
      {
        status: 503,
        headers: NO_STORE_HEADERS,
      },
    );
  }
}

import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

/**
 * GET /api/v1/bot/health
 * Health check endpoint untuk VeloPulse cek apakah Chiflow siap menerima request.
 * Tidak memerlukan autentikasi bot (public) agar VeloPulse bisa cek sebelum
 * memutuskan apakah akan mencoba sinkronisasi.
 */
export async function GET(): Promise<NextResponse> {
  let dbStatus: 'ok' | 'error' = 'ok';
  let dbError: string | null = null;

  try {
    // Cek koneksi database dengan query sederhana
    await prisma.$queryRaw`SELECT 1`;
  } catch (error) {
    dbStatus = 'error';
    dbError = error instanceof Error ? error.message : 'Unknown database error';
  }

  const healthy = dbStatus === 'ok';

  return NextResponse.json(
    {
      status: healthy ? 'ok' : 'degraded',
      service: 'chiflow',
      timestamp: new Date().toISOString(),
      checks: {
        database: {
          status: dbStatus,
          error: dbError,
        },
      },
    },
    { status: healthy ? 200 : 503 }
  );
}

import { neon, type NeonQueryFunction } from '@neondatabase/serverless';

let cachedSql: NeonQueryFunction<false, false> | null = null;

export function isNeonConfigured(): boolean {
  const url = process.env.DATABASE_URL?.trim();
  return Boolean(url && (url.startsWith('postgres://') || url.startsWith('postgresql://')));
}

export function getSql(): NeonQueryFunction<false, false> {
  if (!isNeonConfigured()) {
    throw new Error('DATABASE_URL belum dikonfigurasi pada environment server.');
  }
  if (!cachedSql) {
    cachedSql = neon(process.env.DATABASE_URL!.trim());
  }
  return cachedSql;
}

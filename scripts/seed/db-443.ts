// RR-480 · Prisma over Neon's WebSocket endpoint on port 443 (the owner's network drops port 5432).
// Same pattern as almi-toefl scripts/factory/db-443.ts (RR-415): the Neon serverless driver with Prisma's
// Neon adapter; wss://<host>/v2. Used by the owner-run scripts only (rr480-apply.ts), never by the app.
import { PrismaClient } from "@prisma/client";
import { PrismaNeon } from "@prisma/adapter-neon";
import { neonConfig } from "@neondatabase/serverless";

/** the URL from the environment, cleaned: only a Neon host is accepted; libpq-only options are dropped */
export function neonUrl(raw: string | undefined): string {
  if (!raw) throw new Error("DATABASE_URL is not set");
  const u = new URL(raw.trim());
  if (!/^postgres(ql)?:$/.test(u.protocol)) throw new Error("DATABASE_URL is not a postgres URL");
  if (!/\.neon\.tech$/.test(u.hostname)) throw new Error("DATABASE_URL is not a Neon host; this script only talks to Neon over port 443");
  for (const k of ["connect_timeout", "pool_timeout", "pgbouncer", "connection_limit", "socket_timeout"]) u.searchParams.delete(k);
  return u.toString();
}

/** a Prisma client that talks to Neon ONLY over a secure WebSocket (wss://<host>/v2, port 443) */
export function prisma443(raw = process.env.DATABASE_URL, ws: unknown = (globalThis as { WebSocket?: unknown }).WebSocket): PrismaClient {
  if (!ws) throw new Error("this Node has no WebSocket (Node 22 or newer is needed)");
  neonConfig.webSocketConstructor = ws as typeof WebSocket;
  neonConfig.useSecureWebSocket = true;
  neonConfig.wsProxy = (host: string) => `${host}/v2`;
  neonConfig.pipelineConnect = false;
  const adapter = new PrismaNeon({ connectionString: neonUrl(raw), connectionTimeoutMillis: 60_000 });
  return new PrismaClient({ adapter });
}

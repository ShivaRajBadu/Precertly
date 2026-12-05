import postgres from "postgres";
import { env } from "./env";

declare global {
  var __precertlySql: postgres.Sql | undefined;
}

export function connectionOptions(url: string): postgres.Options<Record<string, postgres.PostgresType>> {
  const host = new URL(url).hostname;
  const local = host === "localhost" || host === "127.0.0.1" || host === "db";
  return {
    // Neon (and any managed Postgres) requires TLS.
    ssl: local ? undefined : "require",
    // Neon's pooled endpoint runs PgBouncer in transaction mode, which doesn't support prepared statements.
    prepare: !host.includes("-pooler"),
  };
}

function instance(): postgres.Sql {
  const url = env().DATABASE_URL;
  globalThis.__precertlySql ??= postgres(url, {
    ...connectionOptions(url),
    max: 10,
    idle_timeout: 20,
    connect_timeout: 15,
    transform: { undefined: null },
  });
  return globalThis.__precertlySql;
}

// Lazily connect so importing this module (e.g. during `next build`) never needs DATABASE_URL.
export const sql = new Proxy(function () {} as unknown as postgres.Sql, {
  apply: (_target, _this, args: unknown[]) => (instance() as unknown as (...a: unknown[]) => unknown)(...args),
  get: (_target, prop) => {
    const real = instance() as unknown as Record<PropertyKey, unknown>;
    const value = real[prop];
    return typeof value === "function" ? (value as (...a: unknown[]) => unknown).bind(real) : value;
  },
});

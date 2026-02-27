#!/usr/bin/env node

import path from "node:path";
import { spawnSync } from "node:child_process";
import process from "node:process";
import dotenv from "dotenv";
import pg from "pg";

const { Client } = pg;

dotenv.config({ path: path.resolve(process.cwd(), ".env"), quiet: true });
dotenv.config({ path: path.resolve(process.cwd(), ".env.local"), override: true, quiet: true });

function quoteIdent(identifier) {
  return `"${identifier.replaceAll('"', '""')}"`;
}

function getDatabaseName(databaseUrl) {
  const parsed = new URL(databaseUrl);
  const dbName = decodeURIComponent(parsed.pathname.replace(/^\//, ""));
  if (!dbName) {
    throw new Error(`DATABASE_URL is missing database name: ${databaseUrl}`);
  }
  return dbName;
}

function derivePlaywrightDatabaseUrl(databaseUrl) {
  const parsed = new URL(databaseUrl);
  const baseDbName = decodeURIComponent(parsed.pathname.replace(/^\//, ""));
  if (!baseDbName) {
    throw new Error(`DATABASE_URL is missing database name: ${databaseUrl}`);
  }

  const suffix = process.env.PLAYWRIGHT_DB_SUFFIX || "_playwright";
  parsed.pathname = `/${encodeURIComponent(`${baseDbName}${suffix}`)}`;
  return parsed.toString();
}

function getPlaywrightDatabaseUrl() {
  const baseUrl = process.env.DATABASE_URL;
  if (!baseUrl) {
    throw new Error("DATABASE_URL is required");
  }

  return process.env.PLAYWRIGHT_DATABASE_URL || derivePlaywrightDatabaseUrl(baseUrl);
}

function getAdminDatabaseUrl(playwrightDatabaseUrl) {
  if (process.env.PLAYWRIGHT_ADMIN_DATABASE_URL) {
    return process.env.PLAYWRIGHT_ADMIN_DATABASE_URL;
  }

  const parsed = new URL(playwrightDatabaseUrl);
  parsed.pathname = "/postgres";
  return parsed.toString();
}

async function resetPlaywrightDatabase() {
  const sourceUrl = process.env.PLAYWRIGHT_SOURCE_DATABASE_URL || process.env.DATABASE_URL;
  const targetUrl = getPlaywrightDatabaseUrl();
  if (!sourceUrl) {
    throw new Error("DATABASE_URL is required");
  }
  if (sourceUrl === targetUrl) {
    throw new Error("Refusing to reset database: target equals source DATABASE_URL");
  }
  const adminUrl = getAdminDatabaseUrl(targetUrl);
  const targetDbName = getDatabaseName(targetUrl);

  const client = new Client({ connectionString: adminUrl });
  await client.connect();

  try {
    await client.query(
      `
        SELECT pg_terminate_backend(pid)
        FROM pg_stat_activity
        WHERE datname = $1
          AND pid <> pg_backend_pid()
      `,
      [targetDbName],
    );
    await client.query(`DROP DATABASE IF EXISTS ${quoteIdent(targetDbName)}`);
    await client.query(`CREATE DATABASE ${quoteIdent(targetDbName)}`);
  } finally {
    await client.end();
  }

  const cloneSchema = spawnSync(
    "bash",
    [
      "-lc",
      'pg_dump --schema-only --no-owner --no-privileges "$PLAYWRIGHT_SCHEMA_SOURCE_URL" | psql "$PLAYWRIGHT_SCHEMA_TARGET_URL"',
    ],
    {
      stdio: "inherit",
      env: {
        ...process.env,
        PLAYWRIGHT_SCHEMA_SOURCE_URL: sourceUrl,
        PLAYWRIGHT_SCHEMA_TARGET_URL: targetUrl,
      },
    },
  );

  if (cloneSchema.status !== 0) {
    process.exit(cloneSchema.status ?? 1);
  }

  process.stdout.write(`Playwright DB ready: ${targetDbName}\n`);
}

async function main() {
  const mode = process.argv[2];

  if (mode === "--print-url") {
    process.stdout.write(`${getPlaywrightDatabaseUrl()}\n`);
    return;
  }

  if (mode === "--reset") {
    await resetPlaywrightDatabase();
    return;
  }

  process.stderr.write("Usage: node scripts/playwright-db.mjs --reset | --print-url\n");
  process.exit(1);
}

main().catch((error) => {
  process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
  process.exit(1);
});

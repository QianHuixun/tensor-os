import path from "node:path";
import process from "node:process";
import fs from "node:fs";
import dotenv from "dotenv";

const E2E_STORAGE_PREFIXES = ["models/E2E-Model-", "datasets/E2E-Dataset-"] as const;

type CleanupResult = {
  deletedKeys: string[];
  failedKeys: string[];
  remainingKeys: string[];
};

type S3MiniClient = {
  listObjects: (delimiter?: string, prefix?: string, maxKeys?: number) => Promise<unknown[] | null>;
  deleteObject: (key: string) => Promise<boolean>;
};

type S3MiniConstructor = new (options: {
  endpoint: string;
  accessKeyId: string;
  secretAccessKey: string;
  region: string;
}) => S3MiniClient;

type EnvMap = Record<string, string>;

let parsedEnvCache: EnvMap | null = null;

function parseEnvFile(filePath: string): EnvMap {
  if (!fs.existsSync(filePath)) {
    return {};
  }

  const raw = fs.readFileSync(filePath, "utf8");
  return dotenv.parse(raw);
}

function getMergedFileEnv(): EnvMap {
  if (parsedEnvCache) {
    return parsedEnvCache;
  }

  const envFromDotEnv = parseEnvFile(path.resolve(process.cwd(), ".env"));
  const envFromDotEnvLocal = parseEnvFile(path.resolve(process.cwd(), ".env.local"));
  parsedEnvCache = { ...envFromDotEnv, ...envFromDotEnvLocal };
  return parsedEnvCache;
}

function getEnvValue(key: string): string | undefined {
  const runtimeValue = process.env[key];
  if (runtimeValue) {
    return runtimeValue;
  }

  const fileEnv = getMergedFileEnv();
  return fileEnv[key];
}

function getStorageEnv() {
  const endpoint = getEnvValue("NEXT_PUBLIC_STORAGE_ENDPOINT") || getEnvValue("STORAGE_ENDPOINT");
  const bucketName = getEnvValue("NEXT_PUBLIC_STORAGE_BUCKET_NAME") || getEnvValue("STORAGE_BUCKET_NAME");
  const accessKeyId = getEnvValue("NEXT_PUBLIC_STORAGE_ACCESS_KEY_ID") || getEnvValue("STORAGE_ACCESS_KEY_ID");
  const secretAccessKey = getEnvValue("NEXT_PUBLIC_STORAGE_SECRET_ACCESS_KEY") || getEnvValue("STORAGE_SECRET_ACCESS_KEY");
  const region = getEnvValue("NEXT_PUBLIC_STORAGE_REGION") || getEnvValue("STORAGE_REGION") || "auto";

  if (!endpoint || !bucketName || !accessKeyId || !secretAccessKey) {
    throw new Error("对象存储环境变量不完整，无法执行 E2E 清理");
  }

  return { endpoint, bucketName, accessKeyId, secretAccessKey, region };
}

async function createClient(): Promise<S3MiniClient> {
  const { endpoint, bucketName, accessKeyId, secretAccessKey, region } = getStorageEnv();
  const endpointWithBucket = `${endpoint.replace(/\/$/, "")}/${bucketName}`;
  const s3miniModule = (await import("s3mini")) as unknown as { default: S3MiniConstructor };

  return new s3miniModule.default({
    endpoint: endpointWithBucket,
    accessKeyId,
    secretAccessKey,
    region,
  });
}

function toKey(item: unknown): string | null {
  if (!item || typeof item !== "object") {
    return null;
  }

  const record = item as Record<string, unknown>;
  const key = record.key ?? record.Key;
  return typeof key === "string" && key.length > 0 ? key : null;
}

async function listKeysByPrefix(client: S3MiniClient, prefix: string): Promise<string[]> {
  const objects = await client.listObjects("/", prefix, 2000);
  if (!objects || !Array.isArray(objects)) {
    return [];
  }

  return objects
    .map((item) => toKey(item))
    .filter((key): key is string => !!key);
}

export async function cleanupE2EStorageArtifacts(): Promise<CleanupResult> {
  const client = await createClient();
  const keys = new Set<string>();

  for (const prefix of E2E_STORAGE_PREFIXES) {
    const found = await listKeysByPrefix(client, prefix);
    for (const key of found) {
      keys.add(key);
    }
  }

  const deletedKeys: string[] = [];
  const failedKeys: string[] = [];

  for (const key of keys) {
    try {
      const ok = await client.deleteObject(key);
      if (ok) {
        deletedKeys.push(key);
      } else {
        failedKeys.push(key);
      }
    } catch {
      failedKeys.push(key);
    }
  }

  const remaining = new Set<string>();
  for (const prefix of E2E_STORAGE_PREFIXES) {
    const found = await listKeysByPrefix(client, prefix);
    for (const key of found) {
      remaining.add(key);
    }
  }

  return {
    deletedKeys,
    failedKeys,
    remainingKeys: [...remaining],
  };
}

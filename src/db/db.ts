import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema';

// 创建 PostgreSQL 连接池
const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
});

// 用连接池创建 Drizzle 实例，传入 schema
export const db = drizzle(pool, { schema });

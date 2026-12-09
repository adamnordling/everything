import type { GeneratedFile, ScaffolderState } from '../types';
import { isJsProject, usesBunServer } from './js';

export function generateBackendFiles(state: ScaffolderState): GeneratedFile[] {
    if (!isJsProject(state)) return [];
    const isServer = state.archetype === 'backend-api';
    const hasDb = state.database === 'drizzle' || state.database === 'prisma' || state.database === 'sqlite-raw';
    if (!isServer && !hasDb) return [];

    const files: GeneratedFile[] = [];
    const hasTs = state.languages.includes('typescript');
    const ext = hasTs ? 'ts' : 'js';
    const badge = hasTs ? 'TypeScript' : 'JavaScript';
    const name = state.projectName;
    const isBun = usesBunServer(state);
    const serverSide = isServer || state.framework === 'nextjs';

    if (isServer) {
        let description = 'Dependency-free Node.js HTTP server with a health endpoint';
        let content = `import { createServer } from 'node:http';

const port = Number(process.env.PORT ?? 3000);

createServer((req, res) => {
  if (req.url === '/health') {
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ status: 'healthy', uptime: process.uptime() }));
    return;
  }
  res.writeHead(404).end();
}).listen(port, () => {
  console.warn(\`[${name}] listening on :\${port}\`);
});`;

        if (state.framework === 'hono') {
            description = 'Hono lightweight microservice route handler';
            content = isBun
                ? `import { Hono } from 'hono';

const app = new Hono();

app.get('/health', c => c.json({ status: 'healthy', timestamp: Date.now() }));
app.get('/api/v1/ping', c => c.json({ message: 'pong', service: '${name}' }));

export default { port: Number(process.env.PORT ?? 3000), fetch: app.fetch };`
                : `import { serve } from '@hono/node-server';
import { Hono } from 'hono';

const app = new Hono();

app.get('/health', c => c.json({ status: 'healthy', timestamp: Date.now() }));
app.get('/api/v1/ping', c => c.json({ message: 'pong', service: '${name}' }));

serve({ fetch: app.fetch, port: Number(process.env.PORT ?? 3000) });`;
        } else if (state.framework === 'fastify') {
            description = 'Fastify high-throughput JSON server definition';
            content = `import Fastify from 'fastify';

const fastify = Fastify({ logger: true });

fastify.get('/health', () => ({ status: 'healthy', uptime: process.uptime() }));

try {
  await fastify.listen({ port: Number(process.env.PORT ?? 3000), host: '0.0.0.0' });
} catch (err) {
  fastify.log.error(err);
  process.exit(1);
}`;
        } else if (state.framework === 'express') {
            description = 'Express REST API server with health endpoint';
            content = `import express${hasTs ? ', { type Request, type Response }' : ''} from 'express';

const app = express();
app.use(express.json());

app.get('/health', (_req${hasTs ? ': Request' : ''}, res${hasTs ? ': Response' : ''}) => {
  res.json({ status: 'healthy', uptime: process.uptime() });
});

const port = Number(process.env.PORT ?? 3000);
app.listen(port, () => {
  console.warn(\`[${name}] API running on port \${port}\`);
});`;
        }
        files.push({ path: `src/server.${ext}`, description, badge, content });
    }

    if (state.database === 'drizzle') {
        files.push(
            {
                path: `src/db/schema.${ext}`,
                description: 'Drizzle ORM schema (SQLite)',
                badge,
                content: `import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';

export const users = sqliteTable('users', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  name: text('name').notNull(),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull()
});`
            },
            {
                path: `src/db/index.${ext}`,
                description: 'Drizzle client over libSQL (local file by default)',
                badge,
                content: `import { createClient } from '@libsql/client';
import { drizzle } from 'drizzle-orm/libsql';
import * as schema from './schema';

const client = createClient({ url: process.env.DATABASE_URL ?? 'file:local.db' });

export const db = drizzle(client, { schema });`
            },
            {
                path: `drizzle.config.${ext}`,
                description: 'drizzle-kit migration configuration',
                badge,
                content: `import { defineConfig } from 'drizzle-kit';

export default defineConfig({
  dialect: 'sqlite',
  schema: './src/db/schema.${ext}',
  out: './drizzle',
  dbCredentials: { url: process.env.DATABASE_URL ?? 'file:local.db' }
});`
            }
        );
    } else if (state.database === 'prisma') {
        files.push({
            path: 'prisma/schema.prisma',
            description: 'Prisma schema (SQLite; switch the provider for Postgres/MySQL)',
            badge: 'Prisma',
            content: `generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "sqlite"
  url      = env("DATABASE_URL")
}

model User {
  id        Int      @id @default(autoincrement())
  name      String
  createdAt DateTime @default(now())
}`
        });
    } else if (state.database === 'sqlite-raw') {
        files.push({
            path: `src/db.${ext}`,
            description: serverSide ? 'Embedded SQLite connection' : 'IndexedDB local-first store',
            badge,
            content: serverSide
                ? isBun
                    ? `import { Database } from 'bun:sqlite';

export const db = new Database(process.env.DATABASE_URL ?? 'local.db');
db.run('CREATE TABLE IF NOT EXISTS items (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL)');`
                    : `import Database from 'better-sqlite3';

export const db = new Database(process.env.DATABASE_URL ?? 'local.db');
db.exec('CREATE TABLE IF NOT EXISTS items (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL)');`
                : `import { openDB } from 'idb';

export const dbPromise = openDB('${name}', 1, {
  upgrade(db) {
    db.createObjectStore('items', { keyPath: 'id', autoIncrement: true });
  }
});`
        });
    }

    return files;
}

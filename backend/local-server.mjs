import { createServer } from 'node:http';
import { mkdirSync, readFileSync, readdirSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { Readable } from 'node:stream';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export function localDatabase(filename=':memory:') {
  const sql = new DatabaseSync(filename);
  sql.exec('PRAGMA foreign_keys=ON');
  sql.exec('PRAGMA busy_timeout=5000');
  sql.exec('CREATE TABLE IF NOT EXISTS local_schema_migrations (filename TEXT PRIMARY KEY)');
  const migrations = new URL('./drizzle/', import.meta.url);
  for (const file of readdirSync(migrations).filter(name => name.endsWith('.sql')).sort()) {
    sql.exec('BEGIN IMMEDIATE');
    try {
      if (!sql.prepare('SELECT filename FROM local_schema_migrations WHERE filename=?').get(file)) {
        sql.exec(readFileSync(new URL(file,migrations),'utf8'));
        sql.prepare('INSERT INTO local_schema_migrations(filename) VALUES (?)').run(file);
      }
      sql.exec('COMMIT');
    } catch(error) {
      sql.exec('ROLLBACK');
      sql.close();
      throw error;
    }
  }
  function prepare(query, params = []) {
    return {
      bind: (...args) => prepare(query, args),
      first: async () => sql.prepare(query).get(...params) ?? null,
      all: async () => ({ results: sql.prepare(query).all(...params) }),
      execute: () => sql.prepare(query).run(...params),
      run: async () => sql.prepare(query).run(...params)
    };
  }
  return {
    prepare,
    batch: async statements => {
      sql.exec('BEGIN');
      try {
        const results = statements.map(statement => statement.execute());
        sql.exec('COMMIT');
        return results;
      } catch (error) {
        sql.exec('ROLLBACK');
        throw error;
      }
    }
  };
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  await import('../scripts/build.mjs');
  const { default: worker } = await import('../dist/server/index.js');
  const args = process.argv.slice(2);
  const option=(name,fallback)=>args.includes(name)?args[args.indexOf(name)+1]:fallback;
  const port=Number(option('--port',process.env.PORT||4173));
  const host=option('--host',process.env.PORT?'0.0.0.0':'127.0.0.1');
  const dataDir=process.env.DATA_DIR?resolve(process.env.DATA_DIR):fileURLToPath(new URL('../.local-data/',import.meta.url));
  mkdirSync(dataDir,{recursive:true});
  const dbPath=join(dataDir,'dai-kinh-bac.sqlite');
  const env={DB:localDatabase(dbPath),DB_PATH:dbPath,ANTHROPIC_API_KEY:process.env.ANTHROPIC_API_KEY};

  createServer(async (req, res) => {
    try {
      const host = req.headers['x-forwarded-host'] || req.headers.host;
      const protocol = req.headers['x-forwarded-proto'] || 'http';
      const headers = new Headers(req.headers);
      headers.set('oai-authenticated-user-id', 'local-preview-owner');
      const request = new Request(protocol + '://' + host + req.url, {
        method: req.method, headers,
        ...(req.method === 'GET' || req.method === 'HEAD' ? {} : { body: Readable.toWeb(req), duplex: 'half' })
      });
      const response = await worker.fetch(request, env);
      res.writeHead(response.status, Object.fromEntries(response.headers));
      res.end(Buffer.from(await response.arrayBuffer()));
    } catch (error) {
      console.error(error);
      res.writeHead(500).end('Preview error');
    }
  }).listen(port, host, function () {
    console.log('Đại Kinh Bắc đang chạy tại http://' + (host === '0.0.0.0' ? '127.0.0.1' : host) + ':' + this.address().port + '/');
  });
}

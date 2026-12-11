import { parentPort, workerData } from 'node:worker_threads';
import { DatabaseSync } from 'node:sqlite';

try {
  const db = new DatabaseSync(workerData.dbPath, { readOnly: true });
  try {
    db.exec('PRAGMA query_only=ON');
    const rows = db.prepare(workerData.sql).all();
    const columns = rows.length ? Object.keys(rows[0]) : [];
    parentPort.postMessage({ ok: true, columns, rows });
  } finally {
    db.close();
  }
} catch (error) {
  parentPort.postMessage({ ok: false, error: error instanceof Error ? error.message : String(error) });
}

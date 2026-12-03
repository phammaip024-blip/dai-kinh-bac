import { DatabaseSync, backup } from 'node:sqlite';
import { existsSync, mkdirSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const dataDir = process.env.DATA_DIR
  ? resolve(process.env.DATA_DIR)
  : fileURLToPath(new URL('../.local-data/', import.meta.url));
const source = join(dataDir, 'dai-kinh-bac.sqlite');
const backupsDir = fileURLToPath(new URL('../backups/', import.meta.url));

if (!existsSync(source)) {
  console.log('Chưa có dữ liệu để sao lưu: không tìm thấy ' + source);
  console.log('Hãy chạy "npm run dev" ít nhất một lần trước.');
  process.exit(0);
}

mkdirSync(backupsDir, { recursive: true });
const stamp = new Date().toISOString().replace(/[:.]/g, '-');
const destination = join(backupsDir, 'dai-kinh-bac-' + stamp + '.sqlite');

const db = new DatabaseSync(source, { readOnly: true });
try {
  await backup(db, destination);
} finally {
  db.close();
}

const size = statSync(destination).size;
console.log('Đã sao lưu thành công:');
console.log('  Nguồn:  ' + source);
console.log('  Đích:   ' + destination + ' (' + size + ' byte)');
console.log('Dùng "node scripts/restore.mjs --list" để xem các bản sao lưu hiện có.');

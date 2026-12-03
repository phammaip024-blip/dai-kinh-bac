import { DatabaseSync, backup } from 'node:sqlite';
import { existsSync, mkdirSync, readdirSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createInterface } from 'node:readline/promises';

const dataDir = process.env.DATA_DIR
  ? resolve(process.env.DATA_DIR)
  : fileURLToPath(new URL('../.local-data/', import.meta.url));
const live = join(dataDir, 'dai-kinh-bac.sqlite');
const backupsDir = fileURLToPath(new URL('../backups/', import.meta.url));
mkdirSync(backupsDir, { recursive: true });

function listBackups() {
  return readdirSync(backupsDir)
    .filter(name => name.endsWith('.sqlite'))
    .sort()
    .reverse();
}

const arg = process.argv[2];

if (!arg || arg === '--list') {
  const files = listBackups();
  if (!files.length) {
    console.log('Chưa có bản sao lưu nào trong ' + backupsDir);
    console.log('Hãy chạy "node scripts/backup.mjs" trước.');
  } else {
    console.log('Các bản sao lưu hiện có (mới nhất ở trên):');
    for (const name of files) {
      const size = statSync(join(backupsDir, name)).size;
      console.log('  ' + name + '  (' + size + ' byte)');
    }
    console.log('\nDùng: node scripts/restore.mjs <ten-file-sao-luu.sqlite>');
  }
  process.exit(0);
}

const chosen = arg.endsWith('.sqlite') ? arg : arg + '.sqlite';
const sourcePath = existsSync(chosen) ? resolve(chosen) : join(backupsDir, chosen);
if (!existsSync(sourcePath)) {
  console.error('Không tìm thấy bản sao lưu: ' + chosen);
  console.error('Dùng "node scripts/restore.mjs --list" để xem các bản có sẵn.');
  process.exit(1);
}

console.log('CẢNH BÁO: Thao tác này sẽ GHI ĐÈ dữ liệu hiện tại tại:');
console.log('  ' + live);
console.log('bằng nội dung của:');
console.log('  ' + sourcePath);
console.log('');
console.log('Hãy chắc chắn đã TẮT máy chủ (npm run dev / START-OFFLINE.bat) trước khi tiếp tục,');
console.log('vì ghi đè khi máy chủ đang mở có thể làm hỏng tệp dữ liệu.');
console.log('');

const rl = createInterface({ input: process.stdin, output: process.stdout });
const answer = await rl.question('Nhập "XAC NHAN" để tiếp tục, hoặc để trống để hủy: ');
rl.close();
if (answer.trim() !== 'XAC NHAN') {
  console.log('Đã hủy. Không có gì thay đổi.');
  process.exit(0);
}

if (existsSync(live)) {
  mkdirSync(backupsDir, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const safety = join(backupsDir, 'pre-restore-' + stamp + '.sqlite');
  const current = new DatabaseSync(live, { readOnly: true });
  try {
    await backup(current, safety);
  } finally {
    current.close();
  }
  console.log('Đã tự sao lưu dữ liệu hiện tại trước khi ghi đè: ' + safety);
}

const restoreSource = new DatabaseSync(sourcePath, { readOnly: true });
try {
  await backup(restoreSource, live);
} finally {
  restoreSource.close();
}
console.log('');
console.log('Khôi phục xong. Dữ liệu tại ' + live + ' đã được thay bằng bản sao lưu đã chọn.');

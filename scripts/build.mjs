import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';

const read = name => readFile(new URL('../' + name, import.meta.url), 'utf8');
const [html, css, baseJs, data, worker, workbook, analytics, kmeans, business, aiAssistant, businessUI] = await Promise.all(
  ['frontend/index.html', 'frontend/style.css', 'frontend/app.js', 'backend/demo-data.js', 'backend/worker.js', 'shared/workbook.js', 'shared/analytics.js', 'backend/kmeans.js', 'backend/business.js', 'backend/ai-assistant.js', 'frontend/business-ui.js'].map(read)
);
const js = [workbook, analytics, baseJs.replace('void initialize();', ''), businessUI, 'void initialize();'].join('\n');
const assets = 'const assets = ' + JSON.stringify({ html, css, js }) + ';\n';
const core = worker.replace(/^import .* from '\.\/demo-data\.js';\n/, '');
const module = [data.replace(/^export /gm, ''), workbook, analytics, kmeans, business, aiAssistant, assets, core].join('\n');
await mkdir(new URL('../dist/server/', import.meta.url), { recursive: true });
await copyFile(new URL('../backend/ai-sql-worker.mjs', import.meta.url), new URL('../dist/server/ai-sql-worker.mjs', import.meta.url));
const hosting = new URL('../.openai/hosting.json', import.meta.url);
try {
  await mkdir(new URL('../dist/.openai/', import.meta.url), { recursive: true });
  await copyFile(hosting, new URL('../dist/.openai/hosting.json', import.meta.url));
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
}
await writeFile(new URL('../dist/server/index.js', import.meta.url), module);

import { cp, mkdir, readdir, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = new URL('../', import.meta.url);
const dist = new URL('../dist/', import.meta.url);

await rm(dist, { recursive: true, force: true });
await mkdir(dist, { recursive: true });
await cp(new URL('../portal/public/', import.meta.url), dist, { recursive: true });

const priceSource = new URL('../price/', import.meta.url);
const priceTarget = new URL('../dist/price/', import.meta.url);
await mkdir(priceTarget, { recursive: true });

for (const entry of await readdir(priceSource, { withFileTypes: true })) {
  if (!['index.html', 'app.js', 'model.js', 'styles.css', 'assets'].includes(entry.name)) continue;
  await cp(join(fileURLToPath(priceSource), entry.name), join(fileURLToPath(priceTarget), entry.name), { recursive: entry.isDirectory() });
}

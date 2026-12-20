import { readdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';

const dist = path.resolve('dist');
const missing = [];

async function walk(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      await walk(full);
      continue;
    }
    if (!entry.name.endsWith('.html')) continue;
    const html = await readFile(full, 'utf8');
    const hrefs = [...html.matchAll(/href="(\/[^"#?]*)"/g)].map((m) => m[1]);
    for (const href of hrefs) {
      if (href.startsWith('/_astro/') || href.startsWith('/pagefind/')) continue;
      const target = await resolveTarget(href);
      if (!target) missing.push(`${path.relative(dist, full)} -> ${href}`);
    }
  }
}

async function resolveTarget(href) {
  const clean = href.endsWith('/') ? href.slice(0, -1) : href;
  const candidates = [
    path.join(dist, clean),
    path.join(dist, clean, 'index.html'),
    path.join(dist, `${clean}.html`),
  ];
  for (const candidate of candidates) {
    try {
      const info = await stat(candidate);
      if (info.isFile() || info.isDirectory()) return candidate;
    } catch {
      // continue
    }
  }
  return null;
}

await walk(dist);
if (missing.length) {
  console.error(missing.join('\n'));
  process.exit(1);
}
console.log('internal links ok');

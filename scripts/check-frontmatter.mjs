import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';

const root = path.resolve('src/content/docs');
const titles = new Map();
const descriptions = new Map();
const errors = [];

async function walk(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      await walk(full);
      continue;
    }
    if (!entry.name.endsWith('.md')) continue;
    const text = await readFile(full, 'utf8');
    if (!text.startsWith('---')) {
      errors.push(`${full}: missing frontmatter`);
      continue;
    }
    const fm = text.split('---', 3)[1] ?? '';
    const title = matchField(fm, 'title');
    const description = matchField(fm, 'description');
    const rel = path.relative(process.cwd(), full);
    if (!title) errors.push(`${rel}: missing title`);
    if (!description) errors.push(`${rel}: missing description`);
    if (title) {
      if ([...title].length > 40) errors.push(`${rel}: title longer than 40 (${[...title].length})`);
      pushUnique(titles, title, rel, 'title');
    }
    if (description) {
      const len = [...description].length;
      if (len < 50 || len > 120) errors.push(`${rel}: description length ${len} not in 50-120`);
      pushUnique(descriptions, description, rel, 'description');
    }
    if (rel.includes(`${path.sep}blog${path.sep}`)) {
      if (!matchField(fm, 'date')) errors.push(`${rel}: blog missing date`);
      if (!/^tags:/m.test(fm)) errors.push(`${rel}: blog missing tags`);
    }
  }
}

function matchField(fm, name) {
  const match = fm.match(new RegExp(`^${name}:\\s*"?(.*?)"?\\s*$`, 'm'));
  return match?.[1]?.trim() ?? '';
}

function pushUnique(map, value, file, kind) {
  const prev = map.get(value);
  if (prev) errors.push(`${file}: duplicate ${kind} also in ${prev}`);
  else map.set(value, file);
}

await walk(root);
if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}
console.log(`frontmatter ok: ${titles.size} pages`);

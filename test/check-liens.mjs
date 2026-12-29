
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(process.argv[2] || '.');
const EXCLUDE = ['node_modules', '.git', '.github', '0legacy', 'test', 'site'];
const isExcluded = p => {
  const rel = path.relative(ROOT, p).split(path.sep)[0];
  return EXCLUDE.includes(rel);
};
const existsExact = (abs) => {
  const rel = path.relative(ROOT, abs);
  if (rel.startsWith('..')) return { exists: fs.existsSync(abs), caseOk: fs.existsSync(abs) };
  let cur = ROOT;
  for (const seg of rel.split(path.sep)) {
    if (!fs.existsSync(cur) || !fs.statSync(cur).isDirectory()) return { exists: false, caseOk: false };
    const entries = fs.readdirSync(cur);
    if (!entries.includes(seg)) {
      const ci = entries.find(e => e.toLowerCase() === seg.toLowerCase());
      return { exists: ci !== undefined, caseOk: false, actual: ci ? path.join(path.dirname(rel), ci) : undefined };
    }
    cur = path.join(cur, seg);
  }
  return { exists: fs.existsSync(cur), caseOk: true };
};

const pagesSeen = new Map();
const refs = [];

function extractRefsFromHtml(html) {
  const out = [];
  const add = (raw, type) => {
    raw = raw.trim();
    if (!raw) return;
    if (/^(mailto:|tel:|javascript:|data:|#|sms:)/i.test(raw)) return;
    if (/^https?:\/\//i.test(raw) || raw.startsWith('//')) { out.push({raw, type, external:true}); return; }
    out.push({ raw, type });
  };
  for (const m of html.matchAll(/\b(?:href|src|poster|data-src|data-image)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi)) {
    add(m[1] ?? m[2] ?? m[3], 'attr');
  }
  for (const m of html.matchAll(/\bsrcset\s*=\s*(?:"([^"]*)"|'([^']*)')/gi)) {
    for (const part of (m[1] ?? m[2]).split(',')) add(part.trim().split(/\s+/)[0], 'srcset');
  }
  for (const m of html.matchAll(/url\(\s*['"]?([^'")]+)['"]?\s*\)/gi)) add(m[1], 'css-url');
  for (const m of html.matchAll(/["\x27]([^"\x27\s]+\.html(?:[?#][^"\x27\s]*)?)["\x27]/gi)) add(m[1], 'script');
  return out;
}

function extractRefsFromCss(css) {
  const out = [];
  for (const m of css.matchAll(/url\(\s*['"]?([^'")]+)['"]?\s*\)/gi)) {
    const raw = m[1].trim();
    if (/^(data:|https?:|#)/i.test(raw)) continue;
    out.push({ raw, type: 'css-url' });
  }
  for (const m of css.matchAll(/@import\s+(?:url\()?\s*['"]([^'"]+)['"]/gi)) {
    const raw = m[1].trim();
    if (/^(data:|https?:)/i.test(raw)) continue;
    out.push({ raw, type: 'css-import' });
  }
  return out;
}

const queue = [];
function enqueuePage(abs, from) {
  if (!pagesSeen.has(abs)) { pagesSeen.set(abs, from ? [from] : []); queue.push(abs); }
  else if (from) pagesSeen.get(abs).push(from);
}

const cssSeen = new Set();
enqueuePage(path.join(ROOT, 'index.html'), null);

function resolveRef(raw, fromAbs) {
  let clean = raw.split('#')[0].split('?')[0];
  try { clean = decodeURI(clean); } catch {}
  return path.resolve(path.dirname(fromAbs), clean);
}

while (queue.length) {
  const page = queue.shift();
  const html = fs.readFileSync(page, 'utf8');
  for (const ref of extractRefsFromHtml(html)) {
    if (ref.external) { refs.push({ from: page, raw: ref.raw, type: ref.type, status: 'external' }); continue; }
    const abs = resolveRef(ref.raw, page);
    const chk = existsExact(abs);
    const ext = path.extname(abs).toLowerCase();
    let status = 'ok';
    if (!chk.exists) status = 'MISSING';
    else if (!chk.caseOk) status = 'CASE';
    refs.push({ from: page, raw: ref.raw, type: ref.type, abs, status, actual: chk.actual });
    if (!chk.exists || !chk.caseOk) continue;
    if (ext === '.html' && !isExcluded(abs)) enqueuePage(abs, path.relative(ROOT, page));
    if (ext === '.css' && !cssSeen.has(abs)) {
      cssSeen.add(abs);
      const css = fs.readFileSync(abs, 'utf8');
      for (const cref of extractRefsFromCss(css)) {
        const cabs = resolveRef(cref.raw, abs);
        const cchk = existsExact(cabs);
        refs.push({ from: abs, raw: cref.raw, type: 'css:' + cref.type, abs: cabs, status: cchk.exists ? (cchk.caseOk ? 'ok' : 'CASE') : 'MISSING', actual: cchk.actual });
      }
    }
  }
}

const rel = p => path.relative(ROOT, p).replaceAll('\\', '/');
const pages = [...pagesSeen.keys()].map(rel);
const problems = refs.filter(r => r.status === 'MISSING' || r.status === 'CASE');
console.log('Pages analysees : ' + pages.length);
for (const p of pages) console.log('  ' + p);
console.log('');
console.log('References verifiees : ' + refs.filter(r=>r.status!=='external').length + ' | externes ignorees : ' + refs.filter(r=>r.status==='external').length);
console.log('');
console.log('=== PROBLEMES (' + problems.length + ') ===');
for (const p of problems) {
  console.log('[' + p.status + '] ' + rel(p.from) + ' -> ' + p.raw + '  (attendu: ' + rel(p.abs) + (p.actual ? ' | cas reel: ' + p.actual : '') + ')');
}
const allHtml = [];
(function walk(dir){ for (const e of fs.readdirSync(dir, {withFileTypes:true})) { const f = path.join(dir,e.name); if (isExcluded(f)) continue; if (e.isDirectory()) walk(f); else if (e.name.endsWith('.html')) allHtml.push(f); } })(ROOT);
const orphans = allHtml.map(rel).filter(p => !pages.includes(p));
console.log('');
console.log('Pages HTML non atteintes depuis index (' + orphans.length + ') :');
for (const o of orphans) console.log('  ' + o);

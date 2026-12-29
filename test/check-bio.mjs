import fs from 'node:fs';
import path from 'node:path';

// Vérifie que chaque mention « Stéphane THOMASSET » des pages atteintes
// depuis index.html est un lien vers stephane.html (.lien-bio + alt).
const ROOT = path.resolve(process.argv[2] || '.');
const EXCLUDE = ['node_modules', '.git', '.github', '0legacy', 'test', 'site'];
const rel = p => path.relative(ROOT, p).split(path.sep).join('/');
const isExcluded = p => EXCLUDE.includes(rel(p).split('/')[0]);
const resolveLocal = (from, href) => {
  const clean = href.split('#')[0].split('?')[0];
  if (!clean || /^(https?:|mailto:|tel:|javascript:|data:|sms:)/i.test(clean)) return null;
  return path.resolve(path.dirname(from), clean);
};

// 1. Pages HTML atteignables depuis index.html
const seen = new Set();
const queue = [path.join(ROOT, 'index.html')];
while (queue.length) {
  const abs = queue.shift();
  if (seen.has(abs) || !fs.existsSync(abs) || !abs.endsWith('.html') || isExcluded(abs)) continue;
  seen.add(abs);
  const html = fs.readFileSync(abs, 'utf8');
  for (const m of html.matchAll(/\b(?:href|src)\s*=\s*(?:"([^"]*)"|'([^']*)')/gi)) {
    const next = resolveLocal(abs, m[1] ?? m[2]);
    if (next && next.endsWith('.html')) queue.push(next);
  }
}

// 2. Mentions dans le texte (hors attributs, balises et <title>)
const NAME = /Stéphane\s+TH?OMASSET/g;
const links = [];
const bare = [];
for (const abs of seen) {
  if (rel(abs) === 'stephane.html') continue;
  let html = fs.readFileSync(abs, 'utf8').replace(/<title>[\s\S]*?<\/title>/gi, '');
  html = html.replace(/<a\b[^>]*>([\s\S]*?)<\/a>/gi, (tag, inner) => {
    if (NAME.test(inner)) {
      NAME.lastIndex = 0;
      const cls = (tag.match(/class\s*=\s*"([^"]*)"/) || [])[1] || '';
      const alt = (tag.match(/alt\s*=\s*"([^"]*)"/) || [])[1] || '';
      const href = (tag.match(/href\s*=\s*"([^"]*)"/) || [])[1] || '';
      const target = resolveLocal(abs, href);
      links.push({
        page: rel(abs), inner, cls, alt, href,
        okClass: cls.split(/\s+/).includes('lien-bio'),
        okAlt: alt === 'bio de Stéphane THOMASSET',
        okHref: !!target && path.basename(target) === 'stephane.html' && fs.existsSync(target),
      });
    }
    NAME.lastIndex = 0;
    return ' ';
  });
  for (const m of html.replace(/<[^>]*>/g, ' ').matchAll(NAME)) {
    bare.push({ page: rel(abs), text: m[0] });
  }
  NAME.lastIndex = 0;
}

const badLinks = links.filter(l => !l.okClass || !l.okAlt || !l.okHref);
const files = [...seen].map(rel).sort();
console.log('Pages atteintes depuis index.html : ' + files.length);
console.log('Mentions liées vers stephane.html : ' + links.length);
console.log('Mentions non liées : ' + bare.length);
console.log('Liens invalides : ' + badLinks.length);
for (const l of badLinks) console.log('  KO ' + l.page + ' -> ' + l.href + ' class="' + l.cls + '" alt="' + l.alt + '"');
for (const b of bare) console.log('  KO ' + b.page + ' : ' + b.text);
if (badLinks.length || bare.length) process.exitCode = 1;

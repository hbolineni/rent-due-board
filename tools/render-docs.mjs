import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(process.argv[2] || '.');
const OUT = path.join(ROOT, 'docs');

const DOCS = [
  {
    src: 'PRD.md', out: 'PRD.html', label: 'PRD',
    title: 'PRD — Rent due board', status: 'DRAFT', date: '20 Dec 2026',
    blurb: 'What we are building, and for whom. Open questions first.',
    stat: '20 open questions · 2 resolved · 17 assumptions',
  },
  {
    src: 'TECH-STACK.md', out: 'TECH-STACK.html', label: 'Tech stack',
    title: 'Tech stack — Rent due board', status: 'CURRENT', date: '20 Dec 2026',
    blurb: 'What we build it with, and why that — one choice per layer, with what was rejected.',
    stat: '6 layers · 100-user arithmetic · free-tier limits',
  },
  {
    src: 'IMPLEMENTATION-PLAN.md', out: 'IMPLEMENTATION-PLAN.html', label: 'Implementation plan',
    title: 'Implementation plan — Rent due board', status: 'DRAFT', date: '20 Dec 2026',
    blurb: 'In what order, and what is demonstrable on a phone at each step.',
    stat: '8 steps · 275 min · every step ends on a phone screen',
  },
];

const COLORS = {
  primary: '#0B4F4A', primaryDark: '#083B37', accent: '#F2B134',
  neutral: '#F6F3EC', ink: '#16181A', muted: '#575D61', line: '#DCD5C6', white: '#FFFFFF',
};

function esc(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function urlToLink(part) {
  return part.replace(/https?:\/\/[^\s<]+/g, (u) => {
    const m = u.match(/^(.*?)([.,;:)]*)$/);
    const clean = m[1], tail = m[2];
    return `<a href="${clean}">${clean}</a>${tail}`;
  });
}

function inline(text) {
  const codes = [];
  let s = String(text).replace(/`([^`]+)`/g, (_, c) => {
    codes.push('<code>' + esc(c) + '</code>');
    return '\u0001' + (codes.length - 1) + '\u0001';
  });
  s = esc(s);
  s = s.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2">$1</a>');
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  s = s.replace(/(^|[\s(])\*([^*\n]+)\*(?=[\s).,;:!?]|$)/g, '$1<em>$2</em>');
  s = s.split(/(<[^>]+>)/).map((seg) => (seg.startsWith('<') ? seg : urlToLink(seg))).join('');
  s = s.replace(/\u0001(\d+)\u0001/g, (_, i) => codes[Number(i)]);
  return s;
}

const LS_RE = /^(\s*)([-*+]|\d+[.)])\s+(.*)$/;

function splitRow(line) {
  let s = line.trim();
  if (s.startsWith('|')) s = s.slice(1);
  if (s.endsWith('|')) s = s.slice(0, -1);
  const cells = []; let cur = ''; let inCode = false;
  for (const ch of s) {
    if (ch === '`') inCode = !inCode;
    if (ch === '|' && !inCode) { cells.push(cur.trim()); cur = ''; }
    else cur += ch;
  }
  cells.push(cur.trim());
  return cells;
}

function parseList(lines, start, baseIndent) {
  const first = lines[start].match(LS_RE);
  const ordered = /^\d/.test(first[2]);
  let html = ordered ? '<ol>' : '<ul>';
  let i = start;
  while (i < lines.length) {
    const m = lines[i].match(LS_RE);
    if (!m) break;
    const indent = m[1].length;
    if (indent !== baseIndent) break;
    const content = [m[3]];
    let nested = '';
    i++;
    while (i < lines.length) {
      const l = lines[i];
      if (l.trim() === '') {
        const nx = lines[i + 1];
        if (nx !== undefined && /^\s+/.test(nx) && nx.trim() !== '' && !LS_RE.test(nx)) { i++; continue; }
        break;
      }
      const mm = l.match(LS_RE);
      if (mm) {
        if (mm[1].length > baseIndent) {
          const res = parseList(lines, i, mm[1].length);
          nested += res.html; i = res.i; continue;
        }
        break;
      }
      if (/^#{1,6}\s/.test(l) || /^---\s*$/.test(l) || /^```/.test(l)) break;
      content.push(l.trim());
      i++;
    }
    let text = content.join(' ');
    let cls = '', box = '';
    const cb = text.match(/^\[( |x|X)\]\s+(.*)$/);
    if (cb) {
      cls = ' class="task"';
      box = '<span class="cb' + (cb[1].toLowerCase() === 'x' ? ' on' : '') + '" aria-hidden="true"></span>';
      text = cb[2];
    }
    html += '<li' + cls + '>' + box + inline(text) + nested + '</li>';
  }
  html += ordered ? '</ol>' : '</ul>';
  return { html, i };
}

function isBlockStart(lines, i) {
  const l = lines[i];
  return /^#{1,6}\s/.test(l) || /^---\s*$/.test(l) || /^```/.test(l) || /^>\s?/.test(l)
    || /^\s*\|/.test(l) || LS_RE.test(l);
}

function renderMarkdown(md) {
  const lines = md.replace(/\r\n?/g, '\n').split('\n');
  let i = 0, html = '', title = '';
  while (i < lines.length) {
    const line = lines[i];
    if (line.trim() === '') { i++; continue; }
    const h = line.match(/^(#{1,3})\s+(.*)$/);
    if (h) {
      const level = h[1].length;
      if (level === 1 && !title) { title = h[2].trim(); i++; continue; }
      html += `<h${level}>${inline(h[2])}</h${level}>\n`;
      i++; continue;
    }
    if (/^```/.test(line)) {
      i++; const code = [];
      while (i < lines.length && !/^```/.test(lines[i])) { code.push(lines[i]); i++; }
      i++;
      html += '<pre><code>' + esc(code.join('\n')) + '</code></pre>\n';
      continue;
    }
    if (/^---\s*$/.test(line)) { html += '<hr>\n'; i++; continue; }
    if (/^>\s?/.test(line)) {
      const q = [];
      while (i < lines.length && /^>\s?/.test(lines[i])) { q.push(lines[i].replace(/^>\s?/, '')); i++; }
      html += '<blockquote><p>' + inline(q.join(' ')) + '</p></blockquote>\n';
      continue;
    }
    if (/^\s*\|/.test(line) && i + 1 < lines.length && /^\s*\|[\s:|-]+\|\s*$/.test(lines[i + 1])) {
      const head = splitRow(lines[i]);
      i += 2;
      const rows = [];
      while (i < lines.length && /^\s*\|/.test(lines[i])) { rows.push(splitRow(lines[i])); i++; }
      html += '<div class="tablewrap"><table><thead><tr>' + head.map((c) => '<th>' + inline(c) + '</th>').join('') + '</tr></thead><tbody>';
      html += rows.map((r) => '<tr>' + r.map((c) => '<td>' + inline(c) + '</td>').join('') + '</tr>').join('');
      html += '</tbody></table></div>\n';
      continue;
    }
    if (LS_RE.test(line)) {
      const res = parseList(lines, i, line.match(LS_RE)[1].length);
      html += res.html + '\n'; i = res.i; continue;
    }
    const para = [line.trim()];
    i++;
    while (i < lines.length && lines[i].trim() !== '' && !isBlockStart(lines, i)) { para.push(lines[i].trim()); i++; }
    html += '<p>' + inline(para.join(' ')) + '</p>\n';
  }
  return { html, title };
}

const CSS = `
:root{--primary:${COLORS.primary};--primary-dark:${COLORS.primaryDark};--accent:${COLORS.accent};--neutral:${COLORS.neutral};--ink:${COLORS.ink};--muted:${COLORS.muted};--line:${COLORS.line};--white:${COLORS.white};--radius:10px;}
*{box-sizing:border-box}
html{-webkit-text-size-adjust:100%}
body{margin:0;background:var(--neutral);color:var(--ink);font-family:"Source Sans 3","Segoe UI",system-ui,sans-serif;font-size:17px;line-height:1.62}
a{color:var(--primary-dark);text-decoration-thickness:1px;text-underline-offset:2px}
.band{background:var(--primary);color:var(--white)}
.band-inner{max-width:980px;margin:0 auto;padding:22px 20px 40px}
.top{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px 20px}
.brand{font-family:"Fraunces",Georgia,serif;font-weight:700;font-size:1.05rem;letter-spacing:.01em}
.brand a{color:var(--white);text-decoration:none}
nav{display:flex;flex-wrap:wrap;gap:8px}
nav a{color:var(--white);text-decoration:none;font-weight:600;font-size:.95rem;padding:8px 14px;border-radius:999px;border:1px solid rgba(255,255,255,.35)}
nav a:hover{background:rgba(255,255,255,.12)}
nav a[aria-current="page"]{background:var(--accent);color:var(--ink);border-color:var(--accent)}
h1{font-family:"Fraunces",Georgia,serif;font-weight:700;font-size:clamp(2rem,5.2vw,3.4rem);line-height:1.06;letter-spacing:-.01em;margin:34px 0 12px;max-width:20ch}
.chips{display:flex;flex-wrap:wrap;gap:8px;margin-top:6px}
.chip{font-size:.82rem;font-weight:700;letter-spacing:.06em;text-transform:uppercase;padding:5px 11px;border-radius:999px;background:rgba(255,255,255,.14);color:var(--white);border:1px solid rgba(255,255,255,.3)}
.chip.draft{background:var(--accent);color:var(--ink);border-color:var(--accent)}
main{max-width:860px;margin:0 auto;padding:34px 20px 72px}
main>*:first-child{margin-top:0}
h2{font-family:"Fraunces",Georgia,serif;font-weight:700;font-size:clamp(1.5rem,3.4vw,2rem);line-height:1.15;color:var(--primary-dark);margin:64px 0 14px;padding-top:22px;border-top:3px solid var(--primary)}
h3{font-family:"Fraunces",Georgia,serif;font-weight:700;font-size:1.28rem;line-height:1.25;color:var(--ink);margin:40px 0 8px}
p{margin:0 0 14px;max-width:68ch}
ul,ol{margin:0 0 16px;padding-left:1.4em;max-width:68ch}
li{margin:6px 0}
li>ul,li>ol{margin:6px 0 4px}
li.task{list-style:none;margin-left:-1.3em;position:relative;padding-left:1.7em}
.cb{display:inline-block;width:18px;height:18px;border:2px solid var(--ink);border-radius:4px;position:absolute;left:0;top:4px;background:var(--white)}
.cb.on{background:var(--primary);border-color:var(--primary)}
.cb.on::after{content:"";position:absolute;left:3px;top:7px;width:9px;height:5px;border-left:2.5px solid var(--white);border-bottom:2.5px solid var(--white);transform:rotate(-45deg)}
blockquote{margin:18px 0;padding:14px 18px;background:var(--white);border-left:6px solid var(--primary);border-radius:0 var(--radius) var(--radius) 0}
blockquote p{margin:0}
code{font-family:ui-monospace,"Cascadia Mono",Consolas,monospace;font-size:.9em;background:#EAE4D6;color:var(--ink);padding:1px 5px;border-radius:4px}
pre{background:#10201E;color:#F3EFE6;padding:18px;border-radius:var(--radius);overflow-x:auto;font-size:.86rem;line-height:1.5}
pre code{background:transparent;color:inherit;padding:0}
hr{border:0;border-top:2px dashed var(--line);margin:40px 0}
.tablewrap{overflow-x:auto;margin:0 0 20px;border:1px solid var(--line);border-radius:var(--radius);background:var(--white)}
table{border-collapse:collapse;width:100%;min-width:560px;font-size:.95rem}
th{background:var(--primary);color:var(--white);text-align:left;font-weight:700;padding:11px 13px;vertical-align:bottom}
td{padding:10px 13px;border-top:1px solid var(--line);vertical-align:top}
tbody tr:nth-child(even) td{background:#FBF9F4}
footer{max-width:860px;margin:0 auto;padding:0 20px 56px;color:var(--muted);font-size:.9rem}
.cards{display:grid;gap:18px;margin-top:8px}
.card{display:block;background:var(--white);border:1px solid var(--line);border-radius:var(--radius);padding:24px 24px 20px;text-decoration:none;color:var(--ink);transition:transform .18s ease,box-shadow .18s ease}
.card:hover{transform:translateY(-3px);box-shadow:0 10px 24px rgba(11,79,74,.14);border-color:var(--primary)}
.card .k{font-size:.78rem;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--primary)}
.card h2{border:0;padding:0;margin:6px 0 8px;font-size:1.55rem}
.card p{margin:0 0 10px;color:var(--ink)}
.card .s{font-size:.86rem;color:var(--muted)}
.lede{font-size:1.15rem;max-width:60ch;color:var(--ink);margin:10px 0 26px}
@media (prefers-reduced-motion:reduce){.card{transition:none}.card:hover{transform:none}}
@media (max-width:600px){main{padding:26px 16px 56px}.band-inner{padding:18px 16px 32px}body{font-size:16px}h2{margin-top:48px}}
@media print{body{background:#fff}.band{background:#fff;color:#000}nav{display:none}}
`;

function pageShell(doc, bodyHtml, activeOut) {
  const nav = DOCS.map((d) =>
    `<a href="${d.out}"${d.out === activeOut ? ' aria-current="page"' : ''}>${esc(d.label)}</a>`
  ).join('');
  const chips = `<span class="chip${doc.status === 'DRAFT' ? ' draft' : ''}">${esc(doc.status)}</span><span class="chip">${esc(doc.date)}</span>`;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(doc.title)}</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,600;9..144,700&family=Source+Sans+3:wght@400;600;700&display=swap" rel="stylesheet">
<style>${CSS}</style>
</head>
<body>
<header class="band">
  <div class="band-inner">
    <div class="top">
      <div class="brand"><a href="index.html">Rent due board · documents</a></div>
      <nav aria-label="Documents">${nav}</nav>
    </div>
    <h1>${esc(doc.title)}</h1>
    <div class="chips">${chips}</div>
  </div>
</header>
<main>
${bodyHtml}
</main>
<footer>Rendered from <code>${esc(doc.src)}</code> on ${esc(doc.date)}. Source of truth is the markdown file; re-run <code>node tools/render-docs.mjs</code> after editing it.</footer>
</body>
</html>`;
}

function renderIndex() {
  const cards = DOCS.map((d) => `
    <a class="card" href="${d.out}">
      <span class="k">${esc(d.label)}</span>
      <h2>${esc(d.title)}</h2>
      <p>${esc(d.blurb)}</p>
      <span class="s">${esc(d.stat)}</span>
    </a>`).join('');
  const nav = DOCS.map((d) => `<a href="${d.out}">${esc(d.label)}</a>`).join('');
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Rent due board — documents</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,600;9..144,700&family=Source+Sans+3:wght@400;600;700&display=swap" rel="stylesheet">
<style>${CSS}</style>
</head>
<body>
<header class="band">
  <div class="band-inner">
    <div class="top">
      <div class="brand"><a href="index.html">Rent due board · documents</a></div>
      <nav aria-label="Documents">${nav}</nav>
    </div>
    <h1>Three documents. One app.</h1>
    <div class="chips"><span class="chip draft">DRAFT</span><span class="chip">20 Dec 2026</span><span class="chip">Scale: 100 users</span></div>
  </div>
</header>
<main>
  <p class="lede">Built in order: the PRD decides what and for whom, the tech stack decides what with, the implementation plan decides in what order — every step ending in something you can open on a phone.</p>
  <div class="cards">${cards}</div>
</main>
<footer>Rendered from the markdown files on 20 Dec 2026. Source of truth is the markdown file; re-run <code>node tools/render-docs.mjs</code> after editing it.</footer>
</body>
</html>`;
}

fs.mkdirSync(OUT, { recursive: true });
const report = [];
for (const doc of DOCS) {
  const md = fs.readFileSync(path.join(ROOT, doc.src), 'utf8');
  const { html, title } = renderMarkdown(md);
  if (title) doc.title = title;
  const full = pageShell(doc, html, doc.out);
  fs.writeFileSync(path.join(OUT, doc.out), full, 'utf8');
  report.push({ src: doc.src, out: doc.out, title: doc.title, bytes: Buffer.byteLength(full) });
}
fs.writeFileSync(path.join(OUT, 'index.html'), renderIndex(), 'utf8');
report.push({ src: '(index)', out: 'index.html', title: 'Rent due board — documents', bytes: Buffer.byteLength(fs.readFileSync(path.join(OUT, 'index.html'))) });
for (const r of report) console.log(`${r.src} -> docs/${r.out} (${r.bytes} bytes) "${r.title}"`);

// contrast pairs for the log
const lum = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a, b) => { const [l1, l2] = [lum(a), lum(b)].sort((x, y) => y - x); return ((l1 + 0.05) / (l2 + 0.05)).toFixed(2); };
const pairs = [
  ['white on primary (band text, th)', COLORS.white, COLORS.primary],
  ['ink on accent (active chip)', COLORS.ink, COLORS.accent],
  ['ink on neutral (body)', COLORS.ink, COLORS.neutral],
  ['primaryDark on neutral (h2, links)', COLORS.primaryDark, COLORS.neutral],
  ['muted on neutral (footer)', COLORS.muted, COLORS.neutral],
  ['ink on white (cards, blockquote)', COLORS.ink, COLORS.white],
  ['white pre text on code bg', '#F3EFE6', '#10201E'],
];
for (const [name, fg, bg] of pairs) console.log(`contrast ${ratio(fg, bg)}:1  ${name}`);

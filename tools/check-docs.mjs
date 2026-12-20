import fs from 'node:fs';
const DIR = 'C:/fwai-starter/docs';
for (const f of ['PRD', 'TECH-STACK', 'IMPLEMENTATION-PLAN', 'index']) {
  const h = fs.readFileSync(`${DIR}/${f}.html`, 'utf8');
  const body = h.split('<main>')[1].split('</main>')[0];
  const text = body.replace(/<[^>]+>/g, ' ');
  const count = (s) => (text.match(s) || []).length;
  const bad = {
    bold: count(/\*\*/g),
    backtick: count(/`/g),
    tablePipe: count(/\|/g),
    hashHeading: (text.match(/(^|\n)\s*#{1,3}\s/g) || []).length,
  };
  console.log(
    f.padEnd(22),
    'h2=' + (body.match(/<h2>/g) || []).length,
    'h3=' + (body.match(/<h3>/g) || []).length,
    'tables=' + (body.match(/<table>/g) || []).length,
    'li=' + (body.match(/<li/g) || []).length,
    'tasks=' + (body.match(/class="cb/g) || []).length,
    'pre=' + (body.match(/<pre>/g) || []).length,
    'blockquote=' + (body.match(/<blockquote>/g) || []).length,
    'links=' + (body.match(/<a href="http/g) || []).length,
    'leftovers=' + JSON.stringify(bad)
  );
}

const $ = id => document.getElementById(id);
let fixtures = [];
const root = new URL('../fixtures/csv/', import.meta.url);
const make = (tag, text, cls) => {
  const el = document.createElement(tag);
  if (text !== undefined) el.textContent = text;
  if (cls) el.className = cls;
  return el;
};
function render() {
  const encoding = $('encoding').value, kind = $('case').value, query = $('search').value.toLowerCase().trim();
  const selected = fixtures.filter(f => (!encoding || f.encoding === encoding) &&
    (!kind || f.id.endsWith('-' + kind)) &&
    (!query || (f.id + ' ' + f.encoding).toLowerCase().includes(query)));
  $('catalog').replaceChildren();
  $('count').textContent = selected.length + ' / ' + fixtures.length + ' FIXTURES';
  if (!selected.length) { $('catalog').append(make('p', 'No matching fixtures. Try another filter.')); return; }
  for (const f of selected) {
    const card = make('article', undefined, 'fixture');
    card.append(make('span', f.encoding.toUpperCase() + ' / ' + (f.delimiter === ';' ? 'SEMICOLON' : 'COMMA'), 'tag'),
      make('h3', f.id), make('pre', JSON.stringify(f.cells, null, 2)));
    const actions = make('div', undefined, 'actions');
    for (const [label, file] of [['↓ CSV bytes', f.source], ['↓ Expected JSON', f.expected]]) {
      const link = make('a', label);
      link.href = new URL(file, root).href;
      link.download = file;
      actions.append(link);
    }
    card.append(actions); $('catalog').append(card);
  }
}
async function readJSON(file) {
  const res = await fetch(new URL(file, root));
  if (!res.ok) throw new Error('Could not load fixture');
  return res.json();
}
try {
  const manifest = await readJSON('manifest.json');
  fixtures = await Promise.all(manifest.map(async f => {
    if (!/^[a-z0-9-]+$/.test(f.id) || f.source !== f.id + '.csv' || f.expected !== f.id + '.json') throw new Error('Invalid manifest');
    return {...f, cells: await readJSON(f.expected)};
  }));
  render();
} catch {
  $('error').textContent = 'The fixture catalog could not be loaded. Please reload the page.';
}
for (const id of ['encoding', 'case', 'search']) $(id).addEventListener(id === 'search' ? 'input' : 'change', render);

import { cacheGet, cacheSet } from './store.js';
import { SCENES } from './voxel.js';
import { openViewer } from './ar.js';

const $ = s => document.querySelector(s);
const uid = () => Math.random().toString(36).slice(2, 10);
const h = (tag, props = {}, ...kids) => {
  const el = Object.assign(document.createElement(tag), props);
  el.append(...kids.filter(Boolean));
  return el;
};
const TYPES = { text: 'Text', h1: 'Heading 1', h2: 'Heading 2', h3: 'Heading 3', bullet: 'Bulleted list', number: 'Numbered list', todo: 'To-do', quote: 'Quote', callout: 'Callout', code: 'Code', divider: 'Divider', table: 'Table', image: 'Image', file: 'File / audio / video', link: 'Web link', page: 'Sub-page', ar: 'AR voxel scene' };
const RICH = ['text', 'h1', 'h2', 'h3', 'bullet', 'number', 'todo', 'quote', 'callout'];
let state, timer;

// Only simple formatting and safe links survive (matters for imported files).
function clean(html) {
  const doc = new DOMParser().parseFromString(html || '', 'text/html');
  const walk = node => [...node.childNodes].map(n => {
    if (n.nodeType === 3) return document.createTextNode(n.textContent);
    if (n.nodeType !== 1 || ['SCRIPT', 'STYLE'].includes(n.tagName)) return '';
    const ok = ['B', 'I', 'U', 'S', 'EM', 'STRONG', 'CODE', 'BR', 'A', 'DIV'].includes(n.tagName);
    const el = document.createElement(ok ? n.tagName : 'span');
    if (n.tagName === 'A' && safe(n.getAttribute('href'))) Object.assign(el, { href: n.getAttribute('href'), target: '_blank', rel: 'noopener' });
    el.append(...walk(n));
    return el;
  });
  const out = document.createElement('div');
  out.append(...walk(doc.body));
  return out.innerHTML;
}
const safe = url => /^(https?:|mailto:|images\/)/i.test(url || '');
const safeData = url => safe(url) || /^data:/i.test(url || '');
const page = () => state.pages.find(p => p.id === location.hash.slice(1)) || state.pages[0];

function save() {
  state.dirty = true;
  clearTimeout(timer);
  $('#status').textContent = 'Saving…';
  timer = setTimeout(persist, 400);
}
async function persist() {
  clearTimeout(timer);
  try { await cacheSet('state', state); $('#status').textContent = 'Saved in this browser'; }
  catch { $('#status').textContent = '⚠ Could not save. Export a backup now.'; }
}
addEventListener('pagehide', () => state?.dirty && persist());

function newPage(parent = null) {
  const p = { id: uid(), parent, title: '', icon: '📄', blocks: [{ id: uid(), type: 'text', html: '' }] };
  state.pages.push(p);
  save();
  location.hash = p.id;
}
function removePage(p) {
  if (!confirm(`Delete "${p.title || 'Untitled'}" and its sub-pages?`)) return;
  const gone = new Set([p.id]);
  for (let n = 0; n !== gone.size;) { n = gone.size; state.pages.forEach(q => gone.has(q.parent) && gone.add(q.id)); }
  state.pages = state.pages.filter(q => !gone.has(q.id));
  if (!state.pages.length) newPage();
  save(); render();
}

function renderTree() {
  const q = $('#search').value.trim().toLowerCase();
  const tree = $('#tree');
  tree.replaceChildren();
  const row = (p, depth) => {
    const node = h('div', { className: 'node' + (p === page() ? ' active' : '') },
      h('a', { textContent: `${p.icon} ${p.title || 'Untitled'}`, href: '#' + p.id }),
      h('button', { textContent: '＋', title: 'Add sub-page', onclick: () => newPage(p.id) }),
      h('button', { textContent: '🗑', title: 'Delete page', onclick: () => removePage(p) }));
    node.style.paddingLeft = depth * 14 + 'px';
    tree.append(node);
    if (!q) state.pages.filter(c => c.parent === p.id).forEach(c => row(c, depth + 1));
  };
  const text = p => [p.title, ...p.blocks.map(b => [b.html, b.text, b.caption, b.url, b.name, b.rows?.flat().join(' ')].join(' '))].join(' ').toLowerCase();
  state.pages.filter(p => q ? text(p).includes(q) : !p.parent).forEach(p => row(p, 0));
}

function editable(tag, block, key, ph, props = {}) {
  const el = h(tag, { contentEditable: 'true', className: 'tx', ...props });
  el.dataset.ph = ph;
  const rich = key === 'html';
  if (rich) el.innerHTML = clean(block[key]); else el.textContent = block[key] || '';
  el.oninput = () => { block[key] = rich ? el.innerHTML : el.innerText; save(); };
  el.onpaste = e => { e.preventDefault(); document.execCommand('insertText', false, e.clipboardData.getData('text/plain')); };
  return el;
}

function insert(index, type = 'text') {
  const b = { id: uid(), type, html: '' };
  page().blocks.splice(index, 0, b);
  save(); render();
  document.querySelector(`[data-id="${b.id}"] .tx`)?.focus();
  return b;
}

function pickFile(accept, done) {
  const input = $('#fileInput');
  input.value = '';
  input.accept = accept;
  input.onchange = () => {
    const f = input.files[0];
    if (!f) return;
    if (f.size > 15e6) return alert('Please keep files under 15 MB. Link to larger ones instead.');
    const reader = new FileReader();
    reader.onload = () => done(reader.result, f);
    reader.readAsDataURL(f);
  };
  input.click();
}
function askUrl(label) {
  const url = prompt(label, 'https://');
  if (url && safe(url)) return url;
  if (url) alert('The address must start with https:// or http://');
}

function setType(b, type) {
  const done = () => { save(); render(); document.querySelector(`[data-id="${b.id}"] .tx`)?.focus(); };
  const change = extra => { Object.assign(b, { type }, extra); done(); };
  if (type === 'image') {
    const url = prompt('Image address (leave empty to upload a file)', '');
    if (url === null) return;
    if (url) safe(url) ? change({ src: url }) : alert('Use an https:// address.');
    else pickFile('image/*', src => change({ src }));
  } else if (type === 'file') pickFile('', (src, f) => change({ src, name: f.name, mime: f.type }));
  else if (type === 'link') { const url = askUrl('Web address'); if (url) change({ url }); }
  else if (type === 'ar') pickFile('image/*', src => change({ src, scene: 'study' }));
  else if (type === 'table') change({ rows: [['', ''], ['', '']] });
  else if (type === 'page') {
    const child = { id: uid(), parent: page().id, title: 'Untitled', icon: '📄', blocks: [{ id: uid(), type: 'text', html: '' }] };
    state.pages.push(child);
    change({ target: child.id });
  } else change({});
}

function slashMenu(el, block) {
  const menu = $('#slash');
  const q = el.textContent.slice(1).toLowerCase();
  const hits = Object.entries(TYPES).filter(([k, v]) => (k + ' ' + v).toLowerCase().includes(q));
  if (!el.textContent.startsWith('/') || !hits.length) return menu.hidden = true;
  menu.replaceChildren(...hits.map(([type, label]) => h('button', {
    textContent: label,
    onmousedown: e => e.preventDefault(),
    onclick: () => { menu.hidden = true; el.textContent = ''; block.html = ''; setType(block, type); },
  })));
  const r = el.getBoundingClientRect();
  Object.assign(menu.style, { left: r.left + scrollX + 'px', top: r.bottom + scrollY + 'px' });
  menu.hidden = false;
}

function body(b, p, i) {
  if (RICH.includes(b.type)) {
    const tag = /^h\d$/.test(b.type) ? b.type : 'div';
    const el = editable(tag, b, 'html', "Type, or '/' for blocks");
    el.addEventListener('input', () => slashMenu(el, b));
    el.onkeydown = e => {
      const menu = $('#slash');
      if (!menu.hidden && (e.key === 'Enter' || e.key === 'Escape')) {
        e.preventDefault();
        if (e.key === 'Enter') menu.firstChild.click(); else menu.hidden = true;
      } else if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
        e.preventDefault();
        insert(i + 1, ['bullet', 'number', 'todo'].includes(b.type) ? b.type : 'text');
      } else if (e.key === 'Backspace' && !el.textContent && p.blocks.length > 1) {
        e.preventDefault(); p.blocks.splice(i, 1); save(); render();
      } else if (e.key.toLowerCase() === 'k' && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        const sel = getSelection();
        if (!sel.rangeCount || sel.isCollapsed) return alert('Select some words first.');
        const range = sel.getRangeAt(0).cloneRange(), url = askUrl('Link address');
        if (url) { sel.removeAllRanges(); sel.addRange(range); document.execCommand('createLink', false, url); }
      }
    };
    el.onclick = e => { const a = e.target.closest('a'); if (a) open(a.href, '_blank', 'noopener'); };
    if (b.type === 'bullet') return h('div', { className: 'bullet' }, h('span', { textContent: '•' }), el);
    if (b.type === 'number') {
      let n = 1;
      while (p.blocks[i - n]?.type === 'number') n++;
      return h('div', { className: 'number' }, h('span', { textContent: n + '.' }), el);
    }
    if (b.type === 'todo') {
      el.classList.toggle('done', !!b.done);
      return h('div', { className: 'todo' }, h('input', { type: 'checkbox', checked: !!b.done, onchange: () => { b.done = !b.done; el.classList.toggle('done', b.done); save(); } }), el);
    }
    if (b.type === 'quote') { el.classList.add('quote'); return el; }
    if (b.type === 'callout') return h('div', { className: 'callout' }, h('span', { textContent: '💡' }), el);
    return el;
  }
  const caption = () => editable('figcaption', b, 'caption', 'Caption');
  const src = safeData(b.src) ? b.src : '';
  switch (b.type) {
    case 'code': return editable('pre', b, 'text', 'Code or any raw data (CSV, JSON…)');
    case 'divider': return h('hr');
    case 'image': return h('figure', {}, h('img', { src, alt: b.caption || '' }), caption());
    case 'file': {
      const kind = (b.mime || '').split('/')[0];
      const media = kind === 'audio' || kind === 'video' ? h(kind, { src, controls: true }) : null;
      return h('figure', {}, media, h('a', { className: 'card', href: src, download: b.name || 'file', textContent: '📎 ' + (b.name || 'file') }), caption());
    }
    case 'link': return h('div', {}, h('a', { className: 'card', href: safe(b.url) ? b.url : '#', target: '_blank', rel: 'noopener', textContent: '🔗 ' + b.url }), caption());
    case 'page': {
      const t = state.pages.find(q => q.id === b.target);
      return h('a', { className: 'card', href: '#' + b.target, textContent: t ? `${t.icon} ${t.title || 'Untitled'}` : '(deleted page)' });
    }
    case 'table': {
      const table = h('table', {}, ...b.rows.map(row => h('tr', {}, ...row.map((_, c) => h('td', {}, editable('div', row, c, ''))))));
      const change = fn => () => { fn(); save(); render(); };
      return h('div', {}, table,
        h('button', { textContent: '+ row', onclick: change(() => b.rows.push(b.rows[0].map(() => ''))) }),
        h('button', { textContent: '+ column', onclick: change(() => b.rows.forEach(r => r.push(''))) }));
    }
    case 'ar': {
      const select = h('select', { onchange: e => { b.scene = e.target.value; save(); } },
        ...Object.entries(SCENES).map(([k, s]) => h('option', { value: k, textContent: s.title, selected: k === b.scene })));
      return h('div', { className: 'ar' }, h('img', { src, alt: 'AR target picture' }), h('div', {},
        h('div', {}, h('b', { textContent: 'Voxel scene: ' }), select),
        h('button', { textContent: '🧊 View 3D / AR', onclick: () => openViewer(b) }), ' ',
        h('a', { textContent: 'Open picture', href: src, download: 'ar-target.jpg' })));
    }
    default: return h('div', { textContent: 'Unknown block' });
  }
}

function render() {
  const p = page();
  $('#slash').hidden = true;
  renderTree();
  const title = editable('div', p, 'title', 'Untitled', { className: 'title' });
  title.addEventListener('input', renderTree);
  title.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); insert(0); } };
  const blocks = p.blocks.map((b, i) => {
    const move = d => () => {
      if (!p.blocks[i + d]) return;
      [p.blocks[i], p.blocks[i + d]] = [p.blocks[i + d], p.blocks[i]];
      save(); render();
    };
    const ctrl = h('div', { className: 'ctrl' },
      h('button', { textContent: '↑', title: 'Move up', onclick: move(-1) }),
      h('button', { textContent: '↓', title: 'Move down', onclick: move(1) }),
      h('button', { textContent: '＋', title: 'Add block below', onclick: () => insert(i + 1) }),
      h('button', { textContent: '✕', title: 'Delete block', onclick: () => { if (confirm('Delete this block?')) { p.blocks.splice(i, 1); save(); render(); } } }));
    const el = h('div', { className: 'block' }, ctrl, body(b, p, i));
    el.dataset.id = b.id;
    return el;
  });
  $('#page').replaceChildren(
    h('button', { className: 'icon', textContent: p.icon, title: 'Change icon', onclick: () => { const v = prompt('Emoji for this page', p.icon); if (v) { p.icon = v; save(); render(); } } }),
    title, ...blocks,
    h('button', { textContent: '＋ Add block', onclick: () => { const b = insert(p.blocks.length); slashAll(b); } }));
}
function slashAll(b) {
  const el = document.querySelector(`[data-id="${b.id}"] .tx`);
  el.textContent = '/';
  slashMenu(el, b);
  getSelection().selectAllChildren(el);
  getSelection().collapseToEnd();
}

const fetchSeed = () => fetch('data/content.json', { cache: 'no-store' }).then(r => r.json());

async function start() {
  const [local, seed] = await Promise.all([cacheGet('state'), fetchSeed().catch(() => null)]);
  if (local && (local.dirty || !seed || seed.version === local.version)) state = local;
  else state = seed;
  if (!state) return $('#page').textContent = 'Could not load data/content.json. Serve this folder with a web server.';
  if (state !== local) await persist();
  if (local?.dirty && seed && seed.version > local.version) {
    $('#banner').hidden = false;
    $('#loadNew').onclick = async () => { state = seed; await persist(); $('#banner').hidden = true; render(); };
  }
  render();
}

$('#newPage').onclick = () => newPage();
$('#search').oninput = renderTree;
$('#menuBtn').onclick = () => document.body.classList.toggle('menu');
addEventListener('hashchange', () => { document.body.classList.remove('menu'); render(); scrollTo(0, 0); });
$('#exportBtn').onclick = () => {
  const data = { ...state, version: Date.now(), dirty: false };
  const a = h('a', { href: URL.createObjectURL(new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' })), download: 'content.json' });
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};
$('#importBtn').onclick = () => $('#importFile').click();
$('#importFile').onchange = async e => {
  try {
    const data = JSON.parse(await e.target.files[0].text());
    if (!data.pages?.length || !data.pages.every(p => p.id && Array.isArray(p.blocks))) throw 0;
    if (!confirm('Replace everything in this browser with this file?')) return;
    state = { ...data, dirty: true };
    await persist(); render();
  } catch { alert('That is not a notebook export.'); }
  e.target.value = '';
};
$('#resetBtn').onclick = async () => {
  if (!confirm('Discard your edits and reload the published content?')) return;
  state = await fetchSeed(); await persist(); render();
};
start();

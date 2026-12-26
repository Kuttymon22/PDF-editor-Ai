import { state } from './state.js';
const $ = id => document.getElementById(id);
const layer = $('overlay'), ctx = layer.getContext('2d');
let tool = 'view', selected = null, drag = null;
const undoStack = [], redoStack = [];
const page = () => state.pages[state.current];
const font = s => `${s}px Helvetica, Arial, sans-serif`;
const spin = (x, y, deg) => { const r = deg * Math.PI / 180, c = Math.cos(r), s = Math.sin(r); return [x * c - y * s, x * s + y * c]; };

export async function baseView(p) {
  if (!p.doc) return { width: 595, height: 842, convertToPdfPoint: (x, y) => [x, 842 - y] };
  return (await p.doc.getPage(p.index + 1)).getViewport({ scale: 1 });
}
function measure(it) {
  if (it.type !== 'text') return;
  ctx.font = font(it.size);
  it.w = ctx.measureText(it.text).width; it.h = it.size * 1.3;
}
function paint() {
  const p = page(); if (!p?.base) return;
  const { width: W, height: H } = p.base, k = state.zoom * (window.devicePixelRatio || 1);
  ctx.setTransform(k, 0, 0, k, 0, 0); ctx.clearRect(0, 0, 9999, 9999);
  if (p.rotate === 90) { ctx.translate(H, 0); ctx.rotate(Math.PI / 2); }
  if (p.rotate === 180) { ctx.translate(W, H); ctx.rotate(Math.PI); }
  if (p.rotate === 270) { ctx.translate(0, W); ctx.rotate(-Math.PI / 2); }
  for (const it of p.items || []) {
    ctx.save(); ctx.translate(it.x, it.y); ctx.rotate(-it.a * Math.PI / 180);
    ctx.fillStyle = it.color;
    if (it.type === 'erase') ctx.fillRect(0, 0, it.w, it.h);
    else { ctx.font = font(it.size); ctx.fillText(it.text, 0, it.size); }
    if (it === selected) { ctx.strokeStyle = '#1f8fff'; ctx.lineWidth = 1; ctx.strokeRect(0, 0, it.w, it.h); }
    ctx.restore();
  }
}
export async function drawOverlay() {
  const p = page(), c = $('page');
  if (!p) return;
  p.base ||= await baseView(p);
  if (p !== page()) return;
  layer.width = c.width; layer.height = c.height; layer.style.width = c.style.width;
  paint();
}
function point(e) {
  const r = layer.getBoundingClientRect(), p = page(), { width: W, height: H } = p.base;
  const u = (e.clientX - r.left) / state.zoom, v = (e.clientY - r.top) / state.zoom;
  return { 0: [u, v], 90: [v, H - u], 180: [W - u, H - v], 270: [W - v, u] }[p.rotate];
}
function remember() {
  undoStack.push({ p: page(), items: structuredClone(page().items || []) });
  redoStack.length = 0;
}
function restore(from, to) {
  const s = from.pop(); if (!s) return;
  to.push({ p: s.p, items: structuredClone(s.p.items || []) });
  s.p.items = s.items; selected = null;
  state.current = Math.max(0, state.pages.indexOf(s.p)); 
  document.dispatchEvent(new Event('pagechange'));
}
const hit = ([x, y]) => [...(page().items || [])].reverse().find(it => {
  const [lx, ly] = spin(x - it.x, y - it.y, it.a);
  return lx >= 0 && ly >= 0 && lx <= it.w && ly <= it.h;
});

layer.onpointerdown = e => {
  const p = page(); if (tool === 'view' || !p.base) return;
  const at = point(e); p.items ||= [];
  if (tool === 'text') {
    const text = $('text').value.trim();
    if (!text) { $('text').focus(); return; }
    remember();
    const [dx, dy] = spin(0, -+$('size').value, -p.rotate);
    selected = { type: 'text', x: at[0] + dx, y: at[1] + dy, a: p.rotate, text, size: +$('size').value, color: $('color').value };
    measure(selected); p.items.push(selected);
  } else if (tool === 'erase') {
    remember();
    const c = $('page'), r = layer.getBoundingClientRect(), k = c.width / r.width;
    const px = c.getContext('2d').getImageData((e.clientX - r.left) * k, (e.clientY - r.top) * k, 1, 1).data;
    const color = '#' + [...px.slice(0, 3)].map(n => n.toString(16).padStart(2, '0')).join('');
    selected = { type: 'erase', x: at[0], y: at[1], a: p.rotate, w: 0, h: 0, color };
    $('color2').value = color; p.items.push(selected);
    drag = { at };
  } else {
    selected = hit(at) || null;
    if (selected) {
      remember();
      drag = { at, x: selected.x, y: selected.y };
      if (selected.type === 'text') { $('text').value = selected.text; $('size').value = selected.size; $('color').value = selected.color; }
      else $('color2').value = selected.color;
    }
  }
  if (drag) layer.setPointerCapture(e.pointerId);
  paint();
};
layer.onpointermove = e => {
  if (!drag) return;
  const [x, y] = point(e), [sx, sy] = drag.at;
  if (tool === 'erase') {
    const a = selected.a, [lx, ly] = spin(x - sx, y - sy, a);
    const [ox, oy] = spin(Math.min(lx, 0), Math.min(ly, 0), -a);
    Object.assign(selected, { x: sx + ox, y: sy + oy, w: Math.abs(lx), h: Math.abs(ly) });
  } else Object.assign(selected, { x: drag.x + x - sx, y: drag.y + y - sy });
  paint();
};
layer.onpointerup = layer.onpointercancel = () => { drag = null; };

for (const b of document.querySelectorAll('[data-tool]')) b.onclick = () => {
  tool = b.dataset.tool; selected = null; paint();
  layer.style.touchAction = tool === 'erase' || tool === 'move' ? 'none' : 'auto';
  document.querySelectorAll('[data-tool]').forEach(x => x.setAttribute('aria-pressed', x === b));
};
for (const id of ['text', 'size', 'color', 'color2']) $(id).onchange = () => {
  if (!selected || (selected.type === 'erase') !== (id === 'color2')) return;
  remember();
  if (id === 'color2' || id === 'color') selected.color = $(id).value;
  else if (id === 'size') selected.size = +$(id).value || selected.size;
  else selected.text = $(id).value;
  measure(selected); paint();
};
$('del').onclick = () => {
  if (!selected) return;
  remember(); page().items = page().items.filter(i => i !== selected); selected = null; paint();
};
$('undo').onclick = () => restore(undoStack, redoStack);
$('redo').onclick = () => restore(redoStack, undoStack);

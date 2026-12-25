import { state } from './state.js';
import { renderPage } from './pdf.js';
import { showPage } from './viewer.js';
const list = document.getElementById('thumbs');
const cache = new Map();

function move(i, d) {
  const j = i + d, a = state.pages;
  if (j < 0 || j >= a.length) return;
  [a[i], a[j]] = [a[j], a[i]];
  state.current = j;
  refresh();
}
function remove(i) {
  state.pages.splice(i, 1);
  if (i < state.current) state.current--;
  state.current = Math.max(0, Math.min(state.current, state.pages.length - 1));
  refresh();
}

export function refresh() {
  list.replaceChildren(...state.pages.map((p, i) => {
    const li = document.createElement('li');
    li.className = i === state.current ? 'on' : '';
    const key = p.id + ':' + p.rotate;
    let c = cache.get(key);
    if (!c) {
      c = document.createElement('canvas');
      cache.set(key, c);
      renderPage(p, c, 0.2).catch(() => cache.delete(key));
    }
    c.onclick = () => { state.current = i; refresh(); };
    li.append(c, document.createElement('br'), `${i + 1} `);
    for (const [text, label, fn] of [
      ['↑', 'മുകളിലേക്ക്', () => move(i, -1)],
      ['↓', 'താഴേക്ക്', () => move(i, 1)],
      ['↻', 'തിരിക്കുക', () => { p.rotate = (p.rotate + 90) % 360; refresh(); }],
      ['✕', 'ഒഴിവാക്കുക', () => remove(i)]
    ]) {
      const b = document.createElement('button');
      b.textContent = text; b.title = label; b.ariaLabel = label; b.onclick = fn;
      li.append(b);
    }
    return li;
  }));
  document.getElementById('save').disabled = !state.pages.length;
  showPage();
}

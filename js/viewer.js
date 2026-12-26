import { state, say } from './state.js';
import { drawOverlay } from './editor.js';
import { renderPage } from './pdf.js';
const $ = id => document.getElementById(id);
let latest = 0;

export async function showPage() {
  const token = ++latest, p = state.pages[state.current];
  $('empty').hidden = !!p;
  $('page').hidden = $('overlay').hidden = !p;
  $('fit').textContent = Math.round(state.zoom * 100) + '%';
  if (!p) return;
  const buffer = document.createElement('canvas');
  try { await renderPage(p, buffer, state.zoom); }
  catch (e) { return say('Could not show the page: ' + e.message); }
  if (token !== latest) return; // ignore stale renders
  const c = $('page');
  c.width = buffer.width; c.height = buffer.height; c.style.width = buffer.style.width;
  c.getContext('2d').drawImage(buffer, 0, 0);
  await drawOverlay();
}

export function setZoom(z) {
  state.zoom = Math.min(4, Math.max(0.25, z));
  showPage();
}

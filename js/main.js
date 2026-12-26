import { state, say } from './state.js';
import { addPdf } from './pdf.js';
import { refresh } from './pages.js';
import { setZoom } from './viewer.js';
import { savePdf } from './export.js';
import { initTheme } from './theme.js';
const $ = id => document.getElementById(id);

async function open(files) {
  const failed = [];
  say('Opening…');
  for (const f of files) {
    try { await addPdf(f); } catch { failed.push(f.name); }
  }
  say(failed.length ? `Could not open: ${failed.join(', ')}. Check whether the file is damaged or password protected.` : '');
  refresh();
}

initTheme($('theme'));
document.addEventListener('pagechange', refresh);
$('file').onchange = async e => { await open([...e.target.files]); e.target.value = ''; };
$('viewer').ondragover = e => e.preventDefault();
$('viewer').ondrop = e => { e.preventDefault(); open([...e.dataTransfer.files]); };
$('blank').onclick = () => {
  const at = state.pages.length ? state.current + 1 : 0;
  state.pages.splice(at, 0, { id: state.nextId++, doc: null, rotate: 0 });
  state.current = at;
  refresh();
};
$('zoomIn').onclick = () => setZoom(state.zoom * 1.25);
$('zoomOut').onclick = () => setZoom(state.zoom / 1.25);
$('fit').onclick = () => setZoom(1);
$('save').onclick = () => savePdf().catch(e => say('Could not save (the PDF may be encrypted): ' + e.message));

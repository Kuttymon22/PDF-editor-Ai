import { state, say } from './state.js';
import { addPdf } from './pdf.js';
import { refresh } from './pages.js';
import { setZoom } from './viewer.js';
import { savePdf } from './export.js';
import { initTheme } from './theme.js';
const $ = id => document.getElementById(id);

async function open(files) {
  const failed = [];
  say('തുറക്കുന്നു…');
  for (const f of files) {
    try { await addPdf(f); } catch { failed.push(f.name); }
  }
  say(failed.length ? `തുറക്കാനായില്ല: ${failed.join(', ')}. ഫയൽ കേടാണോ password ഉണ്ടോ എന്ന് നോക്കുക.` : '');
  refresh();
}

initTheme($('theme'));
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
$('save').onclick = () => savePdf().catch(e => say('സേവ് ചെയ്യാനായില്ല (encrypted PDF ആകാം): ' + e.message));

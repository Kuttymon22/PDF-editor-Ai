import { state } from './state.js';

export async function savePdf() {
  const { PDFDocument, degrees } = window.PDFLib;
  const out = await PDFDocument.create(), loaded = new Map();
  for (const p of state.pages) {
    if (!p.doc) {
      out.addPage([595, 842]).setRotation(degrees(p.rotate));
      continue;
    }
    if (!loaded.has(p.bytes)) loaded.set(p.bytes, await PDFDocument.load(p.bytes));
    const [page] = await out.copyPages(loaded.get(p.bytes), [p.index]);
    page.setRotation(degrees((page.getRotation().angle + p.rotate) % 360));
    out.addPage(page);
  }
  const url = URL.createObjectURL(new Blob([await out.save()], { type: 'application/pdf' }));
  Object.assign(document.createElement('a'), { href: url, download: 'edited.pdf' }).click();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

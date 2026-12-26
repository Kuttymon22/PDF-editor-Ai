import { state } from './state.js';
import { baseView } from './editor.js';

async function drawItems(out, page, p) {
  const { rgb, degrees, StandardFonts } = window.PDFLib;
  const vp = await baseView(p), font = await out.embedFont(StandardFonts.Helvetica);
  for (const it of p.items || []) {
    const r = -it.a * Math.PI / 180, c = Math.cos(r), s = Math.sin(r);
    const at = (lx, ly) => vp.convertToPdfPoint(it.x + lx * c - ly * s, it.y + lx * s + ly * c);
    const o = at(0, 0), u = at(1, 0);
    const rotate = degrees(Math.atan2(u[1] - o[1], u[0] - o[0]) * 180 / Math.PI);
    const color = rgb(...[1, 3, 5].map(i => parseInt(it.color.slice(i, i + 2), 16) / 255));
    const [x, y] = at(0, it.h), box = { x, y, width: it.w, height: it.h, rotate };
    if (it.type === 'erase') { page.drawRectangle({ ...box, color }); continue; }
    try {
      font.encodeText(it.text);
      const [bx, by] = at(0, it.size);
      page.drawText(it.text, { x: bx, y: by, size: it.size, font, color, rotate });
    } catch { // characters outside Helvetica: draw as a sharp image
      const cv = document.createElement('canvas');
      cv.width = Math.ceil(it.w * 4); cv.height = Math.ceil(it.h * 4);
      const g = cv.getContext('2d');
      g.scale(4, 4); g.font = `${it.size}px Helvetica, Arial, sans-serif`; g.fillStyle = it.color;
      g.fillText(it.text, 0, it.size);
      page.drawImage(await out.embedPng(cv.toDataURL()), box);
    }
  }
}

export async function savePdf() {
  const { PDFDocument, degrees } = window.PDFLib;
  const out = await PDFDocument.create(), loaded = new Map();
  out.setTitle('PDF Editor AI Tools');
  for (const p of state.pages) {
    if (!p.doc) {
      const blank = out.addPage([595, 842]);
      blank.setRotation(degrees(p.rotate));
      await drawItems(out, blank, p);
      continue;
    }
    if (!loaded.has(p.bytes)) loaded.set(p.bytes, await PDFDocument.load(p.bytes));
    const [page] = await out.copyPages(loaded.get(p.bytes), [p.index]);
    page.setRotation(degrees((page.getRotation().angle + p.rotate) % 360));
    out.addPage(page);
    await drawItems(out, page, p);
  }
  const url = URL.createObjectURL(new Blob([await out.save()], { type: 'application/pdf' }));
  Object.assign(document.createElement('a'), { href: url, download: 'edited.pdf' }).click();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

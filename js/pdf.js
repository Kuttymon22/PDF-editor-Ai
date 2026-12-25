import * as pdfjs from 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.10.38/pdf.min.mjs';
import { state } from './state.js';
pdfjs.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.10.38/pdf.worker.min.mjs';

export async function addPdf(file) {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const doc = await pdfjs.getDocument({ data: bytes.slice() }).promise;
  for (let index = 0; index < doc.numPages; index++)
    state.pages.push({ id: state.nextId++, doc, bytes, index, rotate: 0 });
}

export async function renderPage(p, canvas, scale, dpr = window.devicePixelRatio || 1) {
  let page, vp;
  if (p.doc) {
    page = await p.doc.getPage(p.index + 1);
    vp = page.getViewport({ scale, rotation: (page.rotate + p.rotate) % 360 });
  } else {
    const side = p.rotate % 180 !== 0;
    vp = { width: (side ? 842 : 595) * scale, height: (side ? 595 : 842) * scale };
  }
  canvas.width = vp.width * dpr;
  canvas.height = vp.height * dpr;
  canvas.style.width = vp.width + 'px';
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  if (page) await page.render({ canvasContext: ctx, viewport: vp, transform: [dpr, 0, 0, dpr, 0, 0] }).promise;
}

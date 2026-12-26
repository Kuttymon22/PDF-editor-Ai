// pages: {id, doc (pdf.js), bytes, index, rotate}; doc=null means a blank page
export const state = { pages: [], current: 0, zoom: 1, nextId: 1 };
export const say = (msg = '') => { document.getElementById('status').textContent = msg; };

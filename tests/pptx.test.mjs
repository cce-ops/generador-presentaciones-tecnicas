import test from 'node:test';
import assert from 'node:assert/strict';
import { loadCore, DATA_URI_PNG, zipEntryNames } from './helpers.mjs';

test('exportPptx genera un ZIP con cabecera local y entrada de imagen', () => {
  const ctx = loadCore();
  ctx.initApp();
  ctx.appState.slides[0].images.push({ dataUrl: DATA_URI_PNG, name: 'prueba.png', x: 5, y: 1, w: 4, h: 2 });
  const bytes = ctx.exportPptx();
  assert.equal(bytes[0], 0x50);
  assert.equal(bytes[1], 0x4b);
  const names = zipEntryNames(bytes);
  assert.ok(names.includes('ppt/slides/slide1.xml'));
  assert.ok(names.some(n => n.startsWith('ppt/media/')));
});

test('SVG con caracteres especiales se codifica sin romper el ZIP', () => {
  const ctx = loadCore();
  ctx.initApp();
  const uri = ctx.svgToDataUri('<svg><text>A &amp; B</text></svg>');
  assert.match(uri, /^data:image\/svg\+xml/);
  assert.ok(decodeURIComponent(uri.split(',')[1]).includes('A &amp; B'));
  ctx.appState.slides[0].images.push({ dataUrl: uri, name: 'vector.svg', x: 5, y: 1, w: 4, h: 2 });
  const bytes = ctx.exportPptx();
  assert.doesNotThrow(() => zipEntryNames(bytes));
});

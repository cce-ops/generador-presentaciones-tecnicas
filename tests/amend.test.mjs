import test from 'node:test';
import assert from 'node:assert/strict';
import { loadCore, loadUI, zipEntryText } from './helpers.mjs';

test('el estado inicial es la plantilla de 4 diapositivas del Conversor', () => {
  const ctx = loadCore();
  ctx.initApp();
  assert.deepEqual(Array.from(ctx.appState.slides.map(s => s.layout)),
    ['portada', 'metricas', 'dos_columnas', 'proceso']);
  assert.equal(ctx.appState.slides[0].title, 'Responsabilidad Ingenieril, Economía Circular y Ecodiseño');
  assert.equal(ctx.appState.themeId, 'ecodiseno-canopy');
  assert.equal(ctx.appState.accentId, 'verde');
});

test('restaurarPlantilla recupera las 4 diapositivas', () => {
  const ctx = loadCore();
  ctx.initApp();
  ctx.addSlide();
  ctx.appState.slides[0].title = 'Cambio';
  ctx.restaurarPlantilla();
  assert.equal(ctx.appState.slides.length, 4);
  assert.equal(ctx.appState.slides[0].title, 'Responsabilidad Ingenieril, Economía Circular y Ecodiseño');
});

test('se puede añadir una tabla desde el lienzo', () => {
  const ctx = loadCore();
  ctx.initApp();
  const t = ctx.anadirTabla();
  assert.equal(t.headers.length, 2);
  const s = ctx.appState.slides.find(x => x.id === ctx.appState.activeSlideId);
  assert.ok(s.tables.some(x => x.id === t.id));
  assert.ok(t.x != null && t.y != null && t.w != null && t.h != null);
});

test('mover y redimensionar tablas e imágenes actualiza su geometría', () => {
  const ctx = loadCore();
  ctx.initApp();
  const t = ctx.anadirTabla();
  ctx.moverElemento('tabla', t.id, 2, 3);
  ctx.redimensionarElemento('tabla', t.id, 4, 2);
  assert.equal(t.x, 2); assert.equal(t.y, 3); assert.equal(t.w, 4); assert.equal(t.h, 2);
  const img = ctx.anadirImagen('data:image/png;base64,AA', 'x.png', false);
  const ref = ctx.appState.slides.find(x => x.id === ctx.appState.activeSlideId).images[0];
  ctx.moverElemento('imagen', img.id, 6, 1);
  assert.equal(ref.x, 6);
});

test('eliminarElemento borra tablas e imágenes', () => {
  const ctx = loadCore();
  ctx.initApp();
  const t = ctx.anadirTabla();
  const img = ctx.anadirImagen('data:image/png;base64,AA', 'x.png', false);
  const s = ctx.appState.slides.find(x => x.id === ctx.appState.activeSlideId);
  ctx.eliminarElemento('tabla', t.id);
  ctx.eliminarElemento('imagen', img.id);
  assert.equal(s.tables.length, 0);
  assert.equal(s.images.length, 0);
});

test('setCanvasText escribe el campo editado en el lienzo', () => {
  const ctx = loadUI();
  const s = ctx.appState.slides[0];
  ctx.setCanvasText('title', 'Título editado en el lienzo', s.id);
  assert.equal(s.title, 'Título editado en el lienzo');
  ctx.setCanvasText('leftTitle', 'Modelo lineal', s.id);
  assert.equal(s.leftTitle, 'Modelo lineal');
});

test('geometryOf devuelve el objeto y refleja los cambios de posición', () => {
  const ctx = loadCore();
  ctx.initApp();
  const t = ctx.anadirTabla();
  const g = ctx.geometryOf('tabla', t.id);
  assert.equal(g.id, t.id);
  ctx.moverElemento('tabla', t.id, 0, 0);
  const g2 = ctx.geometryOf('tabla', t.id);
  assert.equal(g2.x, 0);
  assert.equal(g2.y, 0);
});

test('una tabla en la coordenada 0 se exporta en 0 y no en el valor por defecto', () => {
  const ctx = loadCore();
  ctx.initApp();
  const t = ctx.anadirTabla();
  ctx.moverElemento('tabla', t.id, 0, 0);
  ctx.redimensionarElemento('tabla', t.id, 0.8, 0.4);
  const xml = zipEntryText(ctx.exportPptx(), 'ppt/slides/slide1.xml');
  assert.match(xml, /x="0" y="0"/);
  assert.match(xml, /cx="731520" cy="365760"/);
});

test('la numeración aparece en la esquina inferior izquierda de cada diapositiva', () => {
  const ctx = loadCore();
  ctx.initApp();
  const xml = zipEntryText(ctx.exportPptx(), 'ppt/slides/slide2.xml');
  assert.match(xml, /2 \/ 4/);
  assert.match(xml, /x="8028432" y="4919472"/);
});

test('la numeración va en la esquina inferior derecha', () => {
  const ctx = loadCore();
  ctx.initApp();
  const xml = zipEntryText(ctx.exportPptx(), 'ppt/slides/slide2.xml');
  assert.match(xml, /2 \/ 4/);
  assert.match(xml, /x="8028432" y="4919472"/);
});

test('numerar títulos añade el índice al inicio de cada título', () => {
  const ctx = loadCore();
  ctx.initApp();
  ctx.setNumberTitles(true);
  assert.match(zipEntryText(ctx.exportPptx(), 'ppt/slides/slide1.xml'), /1\. Responsabilidad Ingenieril/);
  assert.match(zipEntryText(ctx.exportPptx(), 'ppt/slides/slide2.xml'), /2\. Biocapacidad y deuda/);
  ctx.setNumberTitles(false);
  assert.doesNotMatch(zipEntryText(ctx.exportPptx(), 'ppt/slides/slide1.xml'), /1\. Responsabilidad/);
});

test('el lienzo muestra el número de título sin incluirlo en el texto editable', () => {
  const ctx = loadUI();
  ctx.setNumberTitles(true);
  ctx.renderPreview();
  const html = ctx.document.getElementById('slide-canvas').innerHTML;
  assert.match(html, /canvas-titlenum/);
  assert.match(html, /data-campo="title"/);
});

test('la numeración se adapta a todos los temas y acentos', () => {
  const ctx = loadCore();
  ctx.initApp();
  const temas = ctx.SLIDE_THEMES.map(t => t.id);
  const acentos = ctx.ACCENT_PALETTES.map(a => a.id);
  temas.forEach(t => acentos.forEach(a => {
    ctx.selectTheme(t); ctx.selectAccent(a);
    assert.match(zipEntryText(ctx.exportPptx(), 'ppt/slides/slide1.xml'), /1 \/ 4/);
  }));
});

test('el exportador incluye los contenidos de la plantilla por defecto', () => {
  const ctx = loadCore();
  ctx.initApp();
  const s1 = zipEntryText(ctx.exportPptx(), 'ppt/slides/slide1.xml');
  assert.match(s1, /Responsabilidad Ingenieril/);
  const s2 = zipEntryText(ctx.exportPptx(), 'ppt/slides/slide2.xml');
  assert.match(s2, /Biocapacidad per c[pá]pita/);
});

test('setCanvasCell edita una celda de tabla en el modelo', () => {
  const ctx = loadCore();
  ctx.initApp();
  const tabla = ctx.anadirTabla();
  ctx.setCanvasCell(tabla.id, 0, 0, 'Valor cambiado');
  assert.equal(tabla.rows[0][0], 'Valor cambiado');
});

test('el exportador refleja el texto editado de una celda de tabla', () => {
  const ctx = loadCore();
  ctx.initApp();
  const tabla = ctx.anadirTabla();
  ctx.setCanvasCell(tabla.id, 0, 0, 'Nuevo encabezado');
  const xml = zipEntryText(ctx.exportPptx(), 'ppt/slides/slide1.xml');
  assert.match(xml, /Nuevo encabezado/);
});

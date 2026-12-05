import test from 'node:test';
import assert from 'node:assert/strict';
import { loadUI, loadCore, DATA_URI_PNG, zipEntryNames, zipEntryText } from './helpers.mjs';

const SVG = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent('<svg><text>A &amp; B</text></svg>');

test('la pestaña Diapositiva ofrece edición de kicker, subtítulo e inclusión', () => {
  const ctx = loadUI();
  ctx.renderSlidePanel();
  const html = ctx.document.getElementById('panel-slide').innerHTML;
  assert.match(html, /kicker/i);
  assert.match(html, /subt[ií]tulo/i);
  assert.match(html, /incluida/i);
});

test('editar un campo del simulador no reconstruye los inputs', () => {
  const ctx = loadUI();
  ctx.SIM_ACTIVO = 'van';
  ctx.renderLabPanel();
  const antes = ctx.document.getElementById('sim-content').innerHTML;
  ctx.onSimInput('van', 'i0', '500');
  assert.equal(ctx.document.getElementById('sim-content').innerHTML, antes);
});

test('el exportador usa la versión PNG de una imagen vectorial cuando está disponible', () => {
  const ctx = loadCore();
  ctx.initApp();
  ctx.appState.slides[0].images.push({ dataUrl: SVG, pngDataUrl: DATA_URI_PNG, x: 5, y: 1, w: 4, h: 2 });
  const bytes = ctx.exportPptx();
  const media = zipEntryNames(bytes).filter(n => n.startsWith('ppt/media/'));
  assert.equal(media.length, 1);
  assert.match(media[0], /\.png$/);
});

test('setBodyScale cambia la escala de texto y se persiste', () => {
  const ctx = loadCore();
  ctx.initApp();
  assert.equal(ctx.appState.bodyScale, 1);
  ctx.setBodyScale(1.3);
  assert.equal(ctx.appState.bodyScale, 1.3);
  ctx.setBodyScale(9);
  assert.equal(ctx.appState.bodyScale, 1);
});

test('la escala de texto afecta al tamaño de letra exportado', () => {
  const ctx = loadCore();
  ctx.initApp();
  const base = zipEntryText(ctx.exportPptx(), 'ppt/slides/slide3.xml');
  ctx.setBodyScale(1.5);
  const grande = zipEntryText(ctx.exportPptx(), 'ppt/slides/slide3.xml');
  const bodySz = (x) => Math.max(...(x.match(/sz="(\d+)"/g) || ['sz="0"'])
    .map(v => Number(v.slice(4, -1))).filter(n => n > 1200 && n < 2400));
  assert.ok(bodySz(grande) > bodySz(base));
});

test('el exportador respeta la geometría guardada de la imagen', () => {
  const ctx = loadCore();
  ctx.initApp();
  ctx.appState.slides[0].images.push({ dataUrl: DATA_URI_PNG, x: 1, y: 2, w: 3, h: 4 });
  const xml = zipEntryText(ctx.exportPptx(), 'ppt/slides/slide1.xml');
  assert.match(xml, /x="548640" y="1828800"/);
  assert.match(xml, /cx="2743200" cy="3017520"/);
});

test('punto de equilibrio y VAN sin TIR devuelven avisos explícitos', () => {
  const ctx = loadCore();
  const pe = ctx.calcPuntoEquilibrio({ cf: 1000, p: 10, cv: 10, bo: 0 });
  assert.match(pe.aviso, /no alcanzable/i);
  const van = ctx.calcVanTirPr({ i0: 1000, tmar: 0, flujos: [] });
  assert.match(van.aviso, /TIR/i);
});

test('el título y el nombre de archivo de la presentación se pueden cambiar', () => {
  const ctx = loadCore();
  ctx.initApp();
  ctx.setDeckTitle('Mi proyecto técnico');
  assert.equal(ctx.appState.deckTitle, 'Mi proyecto técnico');
  assert.equal(ctx.appState.filename, 'Mi_proyecto_tecnico');
});

test('los diagramas SVG generados tienen rects equilibrados', () => {
  const ctx = loadCore();
  ['qfd', 'ishikawa', 'pert', 'lids', 'organigrama'].forEach(function (kind) {
    const svg = ctx.buildDiagramSvg(kind);
    const aperturas = (svg.match(/<rect\b[^>]*>/g) || []).filter(t => !/\/>$/.test(t)).length;
    const cierres = (svg.match(/<\/rect>/g) || []).length;
    assert.equal(aperturas, cierres, kind);
  });
});

test('el cuadro de amortización se puede mostrar como tabla', () => {
  const ctx = loadUI();
  const res = ctx.calcPrestamo({ c0: 20000, tin: 6, m: 12, anos: 2 });
  const html = ctx.tablaAmortizacionHtml(res);
  assert.match(html, /Periodo/i);
  assert.match(html, /Cuota/i);
  assert.match(html, /<tr>/);
});

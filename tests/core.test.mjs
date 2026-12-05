import test from 'node:test';
import assert from 'node:assert/strict';
import { loadCore, storageStub } from './helpers.mjs';

test('createBlankSlide devuelve el modelo completo', () => {
  const s = loadCore().createBlankSlide();
  assert.equal(s.layout, 'titulo');
  assert.deepEqual(Array.from(s.bullets), []);
  assert.deepEqual(Array.from(s.images), []);
  assert.equal(s.included, true);
  assert.match(s.id, /^slide-/);
});

test('saveState guarda bajo la clave versionada', () => {
  const store = new Map();
  const ctx = loadCore(storageStub(store));
  ctx.initApp();
  ctx.appState.deckTitle = 'Prueba';
  ctx.saveState();
  assert.equal(JSON.parse(store.get(ctx.STORE_KEY)).deckTitle, 'Prueba');
  ctx.appState.deckTitle = 'Otro';
  ctx.initApp();
  assert.equal(ctx.appState.deckTitle, 'Prueba');
});

test('initApp tolera JSON corrupto y versión antigua', () => {
  const store = new Map([['generador-presentaciones-tecnicas-v1', '{no es json']]);
  const ctx = loadCore(storageStub(store));
  assert.doesNotThrow(() => ctx.initApp());
  assert.ok(ctx.appState.slides.length > 0);
});

test('parseNotesToSlides convierte títulos y viñetas', () => {
  const ctx = loadCore();
  const slides = ctx.parseNotesToSlides('# Tema A\n- Punto 1\n- Punto 2\n# Tema B\n- Punto 3', 5);
  assert.equal(slides.length, 2);
  assert.equal(slides[0].title, 'Tema A');
  assert.deepEqual(Array.from(slides[0].bullets), ['Punto 1', 'Punto 2']);
  assert.equal(slides[1].title, 'Tema B');
});

test('pptxColors aplica acento claro sobre tema claro y oscuro sobre tema oscuro', () => {
  const ctx = loadCore();
  ctx.initApp();
  ctx.selectTheme('tecnico-claro');
  ctx.selectAccent('azul');
  assert.deepEqual({ ...ctx.pptxColors() }, {
    bg: 'FFFFFF', card: 'F4F4F4', ink: '161616', muted: '525252',
    border: 'D8D8D8', accent: '0F62FE', accentInk: 'FFFFFF'
  });
  ctx.selectTheme('pizarra-ejecutiva');
  assert.equal(ctx.pptxColors().accent, '6EA6FF');
  assert.equal(ctx.pptxColors().accentInk, '0F1722');
});

test('duplicateSlide inserta copia después de la activa', () => {
  const ctx = loadCore();
  ctx.initApp();
  const id = ctx.appState.activeSlideId;
  const n = ctx.appState.slides.length;
  const original = ctx.appState.slides.find(s => s.id === id);
  ctx.duplicateSlide();
  assert.equal(ctx.appState.slides.length, n + 1);
  const copia = ctx.appState.slides[ctx.appState.slides.indexOf(original) + 1];
  assert.equal(copia.title, original.title);
  assert.notEqual(copia.id, id);
});

test('moveSlide(-1) respeta el extremo superior', () => {
  const ctx = loadCore();
  ctx.initApp();
  const first = ctx.appState.slides[0].id;
  ctx.setActiveSlide(first);
  ctx.moveSlide(-1);
  assert.equal(ctx.appState.slides[0].id, first);
});

test('deleteSlide elimina la activa y selecciona otra', () => {
  const ctx = loadCore();
  ctx.initApp();
  ctx.addSlide();
  const n = ctx.appState.slides.length;
  ctx.deleteSlide();
  assert.equal(ctx.appState.slides.length, n - 1);
  assert.ok(ctx.appState.slides.some(s => s.id === ctx.appState.activeSlideId));
});
